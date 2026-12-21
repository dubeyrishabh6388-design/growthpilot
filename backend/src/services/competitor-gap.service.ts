import * as cheerio from 'cheerio';
import { secureCrawlerFetch, SecureCrawlerResult } from '../utils/secure-crawler.js';
import { AiGatewayService } from './ai-gateway.service.js';

export type GapCategory =
  | 'MISSING_KEYWORD'
  | 'COMPETITOR_ADVANTAGE'
  | 'RANKING_OPPORTUNITY'
  | 'SHARED_KEYWORD'
  | 'USER_ADVANTAGE';

export interface OpportunityScoreResult {
  opportunityScore: number;
  confidence: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  formulaVersion: string;
  scoringInputs: {
    sGap: number;
    sVolume: number;
    sKd: number;
    weights: {
      gap: number;
      volume: number;
      kd: number;
    };
    rawValues: {
      userRank: number | null;
      competitorRank: number | null;
      searchVolume: number | null;
      keywordDifficulty: number | null;
    };
    completeness: {
      hasVolume: boolean;
      hasKd: boolean;
      hasRanks: boolean;
    };
  };
}

export interface ContentAuditResult {
  url: string;
  crawlStatus: 'SUCCESS' | 'BLOCKED' | 'TIMEOUT' | 'FAILED';
  failureReason?: string;
  title: string | null;
  metaDesc: string | null;
  wordCount: number;
  h1Count: number;
  h2Count: number;
  schemaTypes: string[];
  internalLinks: number;
  externalLinks: number;
}

export class CompetitorGapService {
  /**
   * Classifies ranking relationship into deterministic SEO gap categories.
   * Compares compatible search intent / device / country contexts.
   */
  public static categorizeKeywordGap(
    userRank: number | null,
    competitorRank: number | null
  ): GapCategory {
    // 1. Missing Keyword: Competitor ranks in top 20, User is completely unranked
    if (userRank === null && competitorRank !== null && competitorRank <= 20) {
      return 'MISSING_KEYWORD';
    }

    // 2. Ranking Opportunity (Striking Distance): User is on Page 2 (11-20), competitor is on Page 1 (1-10)
    if (
      userRank !== null &&
      userRank >= 11 &&
      userRank <= 20 &&
      competitorRank !== null &&
      competitorRank <= 10
    ) {
      return 'RANKING_OPPORTUNITY';
    }

    // 3. Competitor Advantage: Competitor ranks significantly higher than user (gap >= 5)
    if (
      userRank !== null &&
      competitorRank !== null &&
      userRank > competitorRank &&
      userRank - competitorRank >= 5
    ) {
      return 'COMPETITOR_ADVANTAGE';
    }

    // 4. User Advantage: User outranks competitor by at least 5 positions or competitor is unranked
    if (
      userRank !== null &&
      (competitorRank === null || (competitorRank !== null && competitorRank - userRank >= 5))
    ) {
      return 'USER_ADVANTAGE';
    }

    // 5. Shared Keyword: Both rank in SERP closely (within 5 positions of each other)
    if (
      userRank !== null &&
      competitorRank !== null &&
      userRank <= 20 &&
      competitorRank <= 20
    ) {
      return 'SHARED_KEYWORD';
    }

    // 6. User Advantage fallback when user ranks higher than competitor
    if (
      userRank !== null &&
      (competitorRank === null || userRank < competitorRank)
    ) {
      return 'USER_ADVANTAGE';
    }

    // Fallback default for edge positions (e.g. both rank > 20)
    if (userRank === null && competitorRank !== null) {
      return 'MISSING_KEYWORD';
    }

    return 'SHARED_KEYWORD';
  }

  /**
   * Deterministic Opportunity Scoring Formula:
   * Score = 0.45 * S_gap + 0.35 * S_volume + 0.20 * (1 - KD / 100)
   *
   * Missing values are NEVER treated as zero.
   * Confidence reflects data completeness.
   */
  public static calculateOpportunityScore(params: {
    gapCategory: GapCategory;
    userRank: number | null;
    competitorRank: number | null;
    searchVolume: number | null;
    keywordDifficulty: number | null;
  }): OpportunityScoreResult {
    const { gapCategory, userRank, competitorRank, searchVolume, keywordDifficulty } = params;

    // 1. Calculate S_gap (Ranking Disparity Component)
    let sGap = 0.20;
    if (gapCategory === 'MISSING_KEYWORD') {
      if (competitorRank !== null && competitorRank <= 5) {
        sGap = 1.00;
      } else if (competitorRank !== null && competitorRank <= 20) {
        sGap = 0.85;
      } else {
        sGap = 0.70;
      }
    } else if (gapCategory === 'RANKING_OPPORTUNITY') {
      sGap = 0.90; // High striking distance value
    } else if (gapCategory === 'COMPETITOR_ADVANTAGE') {
      sGap = 0.75;
    } else if (gapCategory === 'SHARED_KEYWORD') {
      sGap = 0.40;
    } else if (gapCategory === 'USER_ADVANTAGE') {
      sGap = 0.15;
    }

    // 2. Calculate S_volume (Logarithmic search volume scale up to 50,000)
    const hasVolume = typeof searchVolume === 'number' && searchVolume >= 0;
    let sVolume = 0.50; // Neutral fallback when missing
    if (hasVolume) {
      const vol = Math.max(0, searchVolume!);
      sVolume = Math.min(1.0, Math.log10(vol + 1) / Math.log10(50000));
    }

    // 3. Calculate S_kd (Ease of capture, inversely proportional to KD)
    const hasKd = typeof keywordDifficulty === 'number' && keywordDifficulty >= 0 && keywordDifficulty <= 100;
    let sKd = 0.50; // Neutral fallback when missing
    if (hasKd) {
      const kd = Math.min(100, Math.max(0, keywordDifficulty!));
      sKd = 1.0 - (kd / 100);
    }

    // 4. Weights
    const wGap = 0.45;
    const wVol = 0.35;
    const wKd = 0.20;

    const rawScore = (wGap * sGap) + (wVol * sVolume) + (wKd * sKd);
    const clampedScore = Math.min(1.00, Math.max(0.00, rawScore));
    const opportunityScore = Math.round(clampedScore * 100) / 100;

    // 5. Data Completeness & Confidence Scoring
    let confidence = 1.00;
    if (!hasVolume) confidence -= 0.20;
    if (!hasKd) confidence -= 0.15;
    if (userRank === null && competitorRank === null) confidence -= 0.25;
    confidence = Math.round(Math.max(0.40, confidence) * 100) / 100;

    // 6. Priority Assignment
    let priority: 'HIGH' | 'MEDIUM' | 'LOW' = 'LOW';
    if (opportunityScore >= 0.70) {
      priority = 'HIGH';
    } else if (opportunityScore >= 0.45) {
      priority = 'MEDIUM';
    }

    return {
      opportunityScore,
      confidence,
      priority,
      formulaVersion: 'v1.0',
      scoringInputs: {
        sGap: Math.round(sGap * 100) / 100,
        sVolume: Math.round(sVolume * 100) / 100,
        sKd: Math.round(sKd * 100) / 100,
        weights: {
          gap: wGap,
          volume: wVol,
          kd: wKd,
        },
        rawValues: {
          userRank,
          competitorRank,
          searchVolume,
          keywordDifficulty,
        },
        completeness: {
          hasVolume,
          hasKd,
          hasRanks: Boolean(userRank !== null || competitorRank !== null),
        },
      },
    };
  }

  /**
   * Performs an on-page content audit using the SSRF-guarded socket crawler.
   */
  public static async auditPageContent(
    targetUrl: string,
    options: { timeoutMs?: number; allowLocalTest?: boolean } = {}
  ): Promise<ContentAuditResult> {
    try {
      const crawlRes: SecureCrawlerResult = await secureCrawlerFetch(targetUrl, {
        timeoutMs: options.timeoutMs || 15000,
        allowLocalTest: options.allowLocalTest || false,
      });

      if (!crawlRes.ok) {
        let crawlStatus: 'BLOCKED' | 'TIMEOUT' | 'FAILED' = 'FAILED';
        if (crawlRes.status === 403 || crawlRes.status === 401) {
          crawlStatus = 'BLOCKED';
        } else if (crawlRes.error?.includes('timed out')) {
          crawlStatus = 'TIMEOUT';
        }

        return {
          url: targetUrl,
          crawlStatus,
          failureReason: crawlRes.error || `HTTP ${crawlRes.status}: ${crawlRes.statusText}`,
          title: null,
          metaDesc: null,
          wordCount: 0,
          h1Count: 0,
          h2Count: 0,
          schemaTypes: [],
          internalLinks: 0,
          externalLinks: 0,
        };
      }

      const $ = cheerio.load(crawlRes.body);
      const title = $('title').first().text().trim() || null;
      const metaDesc = $('meta[name="description"]').attr('content')?.trim() || null;
      const h1Count = $('h1').length;
      const h2Count = $('h2').length;

      // Extract text content and calculate word count (excluding scripts, styles, nav, footer)
      $('script, style, noscript, nav, footer, header').remove();
      const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
      const wordCount = bodyText.length > 0 ? bodyText.split(/\s+/).length : 0;

      // Extract Schema.org types from JSON-LD
      const schemaTypes: string[] = [];
      $('script[type="application/ld+json"]').each((_, el) => {
        try {
          const jsonText = $(el).html();
          if (jsonText) {
            const parsed = JSON.parse(jsonText);
            if (parsed['@type']) {
              if (Array.isArray(parsed['@type'])) {
                schemaTypes.push(...parsed['@type']);
              } else {
                schemaTypes.push(String(parsed['@type']));
              }
            }
          }
        } catch {
          // ignore malformed JSON-LD in third-party markup
        }
      });

      // Count internal and external anchor links
      let internalLinks = 0;
      let externalLinks = 0;
      try {
        const pageHost = new URL(crawlRes.finalUrl).hostname.toLowerCase();
        $('a[href]').each((_, el) => {
          const href = $(el).attr('href');
          if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;
          try {
            const linkUrl = new URL(href, crawlRes.finalUrl);
            if (linkUrl.hostname.toLowerCase() === pageHost || linkUrl.hostname.toLowerCase().endsWith(`.${pageHost}`)) {
              internalLinks++;
            } else {
              externalLinks++;
            }
          } catch {
            // invalid href format
          }
        });
      } catch {
        // url error
      }

      return {
        url: crawlRes.finalUrl,
        crawlStatus: 'SUCCESS',
        title,
        metaDesc,
        wordCount,
        h1Count,
        h2Count,
        schemaTypes: Array.from(new Set(schemaTypes)),
        internalLinks,
        externalLinks,
      };
    } catch (err: any) {
      return {
        url: targetUrl,
        crawlStatus: 'FAILED',
        failureReason: err.message || 'Unknown crawl error',
        title: null,
        metaDesc: null,
        wordCount: 0,
        h1Count: 0,
        h2Count: 0,
        schemaTypes: [],
        internalLinks: 0,
        externalLinks: 0,
      };
    }
  }

  /**
   * Generates strategic narrative using Gemini or deterministic structured reasoning.
   * Input is strictly structured evidence; raw competitor HTML is never passed to LLM.
   */
  public static async generateStrategicNarrative(evidence: {
    keyword: string;
    gapCategory: GapCategory;
    userRank: number | null;
    competitorRank: number | null;
    competitorDomain: string;
    searchVolume: number | null;
    keywordDifficulty: number | null;
    opportunityScore: number;
    userWordCount?: number | null;
    competitorWordCount?: number | null;
  }): Promise<{ impactHypothesis: string; suggestedAction: string }> {
    const geminiKey = process.env.GEMINI_API_KEY;

    // Deterministic fallback templates
    const fallbackTemplates = () => {
      const volStr = evidence.searchVolume ? `${evidence.searchVolume.toLocaleString()} monthly searches` : 'relevant commercial queries';
      const kdStr = evidence.keywordDifficulty ? `KD ${evidence.keywordDifficulty}%` : 'moderate difficulty';

      if (evidence.gapCategory === 'MISSING_KEYWORD') {
        return {
          impactHypothesis: `Competitor ${evidence.competitorDomain} ranks position ${evidence.competitorRank ?? 'top 10'} for "${evidence.keyword}" (${volStr}) while your domain is unranked. Publishing targeted coverage can capture untapped organic demand at ${kdStr}.`,
          suggestedAction: `1. Publish a dedicated landing page or comprehensive guide targeting "${evidence.keyword}". 2. Structure content with H2 subheadings addressing user intent. 3. Build 2-3 internal contextual links from related existing pages.`,
        };
      }

      if (evidence.gapCategory === 'RANKING_OPPORTUNITY') {
        return {
          impactHypothesis: `Your page ranks on Page 2 (position ${evidence.userRank}) within striking distance of Page 1 where ${evidence.competitorDomain} ranks ${evidence.competitorRank}. Content optimization and on-page depth can propel this URL into the top 5.`,
          suggestedAction: `1. Update the existing ranking URL with deeper semantic coverage (matching competitor depth of ~${evidence.competitorWordCount || 1500} words). 2. Add FAQ schema markup. 3. Acquire 1-2 high-authority contextual backlinks.`,
        };
      }

      if (evidence.gapCategory === 'COMPETITOR_ADVANTAGE') {
        return {
          impactHypothesis: `${evidence.competitorDomain} holds a ${((evidence.userRank ?? 20) - (evidence.competitorRank ?? 5))}-position ranking advantage on "${evidence.keyword}". Closing structural and depth gaps will reclaim SERP real estate.`,
          suggestedAction: `1. Conduct a heading-by-heading review against ${evidence.competitorDomain}'s ranking URL. 2. Refine meta title and H1 to tightly align with search intent. 3. Re-index URL via Search Console.`,
        };
      }

      return {
        impactHypothesis: `Strategic competitive overlap on "${evidence.keyword}". Maintaining topical freshness and authoritative outlinks prevents rank degradation against ${evidence.competitorDomain}.`,
        suggestedAction: `1. Monitor SERP volatility weekly. 2. Ensure internal linking signals remain strong. 3. Refresh statistics and case study references.`,
      };
    };

    if (!AiGatewayService.isConfigured()) {
      return fallbackTemplates();
    }

    try {
      const prompt = `You are a Senior SEO Strategist analyzing a verified competitive gap.
Evidence Data:
- Target Keyword: "${evidence.keyword}"
- Gap Category: ${evidence.gapCategory}
- User Rank: ${evidence.userRank !== null ? evidence.userRank : 'Unranked'}
- Competitor Rank: ${evidence.competitorRank !== null ? evidence.competitorRank : 'Unranked'} (Domain: ${evidence.competitorDomain})
- Monthly Search Volume: ${evidence.searchVolume ?? 'Unknown'}
- Keyword Difficulty: ${evidence.keywordDifficulty ?? 'Unknown'}%
- Opportunity Score: ${evidence.opportunityScore.toFixed(2)}
- Word Count: User=${evidence.userWordCount ?? 'N/A'}, Competitor=${evidence.competitorWordCount ?? 'N/A'}

Rules:
1. Provide a concise 2-sentence impact hypothesis detailing why closing this gap benefits organic traffic.
2. Provide a 3-step actionable execution plan numbered 1, 2, 3.
3. Output strictly valid JSON matching this format without markdown code fences:
{"impactHypothesis": "...", "suggestedAction": "1. ... 2. ... 3. ..."}`;

      const res = await AiGatewayService.generateText({
        prompt,
        temperature: 0.2,
        maxTokens: 500,
        jsonMode: true,
      });

      const cleanJson = res.text.replace(/^```json\s*/, '').replace(/\s*```$/, '').trim();
      const parsed = JSON.parse(cleanJson);

      if (parsed.impactHypothesis && parsed.suggestedAction) {
        return {
          impactHypothesis: String(parsed.impactHypothesis),
          suggestedAction: String(parsed.suggestedAction),
        };
      }
      return fallbackTemplates();
    } catch {
      return fallbackTemplates();
    }
  }
}
