import { z } from 'zod';
import { EvidenceContext } from './evidence-collector.service.js';
import { RecommendationRepository, RecommendationCreateInput } from '../repositories/recommendation.repository.js';
import { AiGatewayService } from './ai-gateway.service.js';

// Zod Schema for LLM Candidate Recommendations
export const CandidateRecommendationSchema = z.object({
  title: z.string().min(5).max(120),
  category: z.enum(['TECHNICAL_SEO', 'BACKLINK_RECOVERY', 'CONTENT_GAP', 'PAGE_SPEED']),
  type: z.enum(['SEO_IMPROVEMENT', 'AD_PACING', 'CONTENT_GAP', 'KEYWORD_OPPORTUNITY']),
  impactHypothesis: z.string().min(20).max(350),
  effort: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  suggestedAction: z.string().min(15).max(500),
  citedEntityIds: z.array(z.string()).default([]),
  citedUrls: z.array(z.string()).default([]),
  diagnosticSummary: z.string().max(200).optional(),
});

export const CandidateListSchema = z.object({
  recommendations: z.array(CandidateRecommendationSchema),
});

export class RecommendationEngineService {
  /**
   * Sanitizes strings against prompt injection delimiters.
   */
  static sanitizePromptInput(text: string): string {
    if (!text || typeof text !== 'string') return '';
    return text
      .replace(/```/g, '')
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/[\r\n]+/g, ' ')
      .trim()
      .slice(0, 300);
  }

  /**
   * Constructs the structured AI reasoning prompt.
   */
  static buildPrompt(evidence: EvidenceContext): string {
    const criticalList = evidence.technicalSeo.criticalIssues
      .map((i) => `[ID: ${i.id}] Rule: ${this.sanitizePromptInput(i.ruleKey)} | URL: ${this.sanitizePromptInput(i.url)}`)
      .join('\n');

    const highList = evidence.technicalSeo.highIssues
      .map((i) => `[ID: ${i.id}] Rule: ${this.sanitizePromptInput(i.ruleKey)} | URL: ${this.sanitizePromptInput(i.url)}`)
      .join('\n');

    const lostLinksList = evidence.backlinks.recentlyLost
      .map((b) => `[ID: ${b.id}] Source: ${this.sanitizePromptInput(b.sourceDomain)} -> Target: ${this.sanitizePromptInput(b.targetUrl)} | Rel: ${b.relAttribute}`)
      .join('\n');

    const slowPagesList = evidence.technicalSeo.slowPages
      .map((p) => `URL: ${this.sanitizePromptInput(p.url)} | LoadTime: ${p.loadTimeMs}ms`)
      .join('\n');

    const keywordsList = evidence.keywords.unassignedOrHighPriority
      .map((k) => `[ID: ${k.id}] Keyword: "${this.sanitizePromptInput(k.keyword)}" | Priority: ${k.priority} | Intent: ${k.searchIntent || 'General'}`)
      .join('\n');

    return `
You are GrowthPilot's Senior Enterprise SEO & Conversion Optimization Strategist.
Analyze the following VERIFIED marketing diagnostic data for website: "${this.sanitizePromptInput(evidence.domain)}".

VERIFIED EMPIRICAL DIAGNOSTICS (PostgreSQL Ground Truth):
1. TECHNICAL SEO ISSUES:
${criticalList ? '--- CRITICAL ISSUES ---\n' + criticalList : 'No open critical issues detected.'}
${highList ? '--- HIGH PRIORITY ISSUES ---\n' + highList : 'No open high priority issues detected.'}
${slowPagesList ? '--- SLOW RESPONDING PAGES (>2.5s) ---\n' + slowPagesList : ''}

2. BACKLINK PROFILE:
- Total Tracked Backlinks: ${evidence.backlinks.totalBacklinks}
- Referring Root Domains: ${evidence.backlinks.referringDomainsCount}
- Dofollow Ratio: ${evidence.backlinks.dofollowRatio}%
${lostLinksList ? '--- CONFIRMED LOST BACKLINKS ---\n' + lostLinksList : 'No backlink losses recorded in the last verification run.'}

3. TARGET KEYWORDS:
${keywordsList ? keywordsList : 'No untargeted priority keywords.'}

STRICT ARCHITECTURAL RULES:
1. Every recommendation MUST cite real entity IDs and URLs from the verified data above in 'citedEntityIds' and 'citedUrls'.
2. DO NOT hallucinate URLs or issues that are not explicitly present in the data above.
3. Formulate a specific impact hypothesis with a concrete timeline (e.g., 14-30 days).
4. Do NOT calculate confidence score; confidence will be deterministically calculated by backend scoring logic.
5. Respond ONLY with a valid JSON object matching the following structure:
{
  "recommendations": [
    {
      "title": "Action-oriented title (max 80 chars)",
      "category": "TECHNICAL_SEO" | "BACKLINK_RECOVERY" | "CONTENT_GAP" | "PAGE_SPEED",
      "type": "SEO_IMPROVEMENT" | "CONTENT_GAP" | "KEYWORD_OPPORTUNITY",
      "impactHypothesis": "Measurable hypothesis specifying projected organic lift or recovery timeline",
      "effort": "LOW" | "MEDIUM" | "HIGH",
      "suggestedAction": "Step-by-step engineering or editorial remediation instructions",
      "citedEntityIds": ["id1", "id2"],
      "citedUrls": ["https://..."],
      "diagnosticSummary": "Brief summary of root cause"
    }
  ]
}
`.trim();
  }

  /**
   * Calls AI Gateway (Groq openai/gpt-oss-120b primary with fallback) to generate recommendations.
   */
  static async callGemini(promptText: string): Promise<string> {
    const res = await AiGatewayService.generateText({
      prompt: promptText,
      temperature: 0.2,
      maxTokens: 2500,
      jsonMode: true,
    });
    return res.text;
  }

  /**
   * Safely parses Gemini response text:
   * - Strips markdown code blocks
   * - Handles leading/trailing commentary
   * - Extracts JSON object { ... }
   * - Detects truncated or malformed responses
   */
  static parseGeminiResponse(rawJsonText: string): {
    success: boolean;
    data?: any;
    error?: string;
    isTruncated?: boolean;
  } {
    if (!rawJsonText || typeof rawJsonText !== 'string') {
      return { success: false, error: 'Empty or non-string response received from AI model' };
    }

    let text = rawJsonText.trim();

    // 1. Strip markdown code fence (```json ... ``` or ``` ... ```)
    const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (codeBlockMatch) {
      text = codeBlockMatch[1].trim();
    }

    // 2. Direct JSON parse attempt
    try {
      const parsed = JSON.parse(text);
      return { success: true, data: parsed };
    } catch (e1) {
      // 3. Extract outermost balanced JSON object { ... }
      const firstBrace = text.indexOf('{');
      const lastBrace = text.lastIndexOf('}');

      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        const candidate = text.slice(firstBrace, lastBrace + 1);
        try {
          const parsed = JSON.parse(candidate);
          return { success: true, data: parsed };
        } catch (e2) {
          // Fall through to truncation check
        }
      }

      // 4. Truncation detection heuristic
      const openBraces = (text.match(/\{/g) || []).length;
      const closeBraces = (text.match(/\}/g) || []).length;
      const openBrackets = (text.match(/\[/g) || []).length;
      const closeBrackets = (text.match(/\]/g) || []).length;
      const isTruncated = openBraces > closeBraces || openBrackets > closeBrackets;

      return {
        success: false,
        isTruncated,
        error: isTruncated
          ? 'Gemini response was truncated before completing valid JSON syntax'
          : 'Malformed JSON returned from Gemini model',
      };
    }
  }

  /**
   * Generates deterministic recommendations directly from verified EvidenceContext ground truth.
   * Activated when LLM synthesis is unavailable, rate-limited, timed out, or returns malformed/truncated output.
   * Completely preserves evidence provenance and never hallucinates metrics.
   */
  static generateDeterministicRecommendations(evidence: EvidenceContext): RecommendationCreateInput[] {
    const results: RecommendationCreateInput[] = [];

    // 1. Critical Technical SEO Issues
    if (evidence.technicalSeo.criticalIssues.length > 0) {
      const topIssues = evidence.technicalSeo.criticalIssues.slice(0, 3);
      const citedIds = topIssues.map((i) => i.id);
      const citedUrls = Array.from(new Set(topIssues.map((i) => i.url)));
      const ruleKey = topIssues[0].ruleKey || 'CRITICAL_SEO_ERROR';

      const confidence = RecommendationRepository.calculateDeterministicConfidence({
        source: 'TECHNICAL_SEO',
        severity: 'CRITICAL',
        detectedCount: topIssues.length,
        hasVerifiedUrl: citedUrls.length > 0,
        healthScore: evidence.technicalSeo.healthScore || undefined,
      });

      const deduplicationKey = RecommendationRepository.generateDeduplicationKey(
        evidence.websiteId,
        'TECHNICAL_SEO',
        `deterministic-crit-${citedIds[0]}`
      );

      results.push({
        organizationId: evidence.organizationId,
        websiteId: evidence.websiteId,
        title: `Remediate ${topIssues.length} Critical Technical SEO Issue(s) [${ruleKey}]`,
        category: 'TECHNICAL_SEO',
        type: 'SEO_IMPROVEMENT',
        impactHypothesis: `Resolving critical crawl and indexation errors on verified URLs prevents search visibility loss and restores organic rankings within 14-21 days.`,
        effort: topIssues.length > 1 ? 'HIGH' : 'MEDIUM',
        confidence,
        suggestedAction: `Audit web server response headers and markup for cited URLs (${citedUrls.slice(0, 2).join(', ')}). Resolve the ${ruleKey} violation and request search engine re-crawl.`,
        evidence: {
          source: 'TECHNICAL_SEO',
          severity: 'CRITICAL',
          generationMethod: 'DETERMINISTIC_FALLBACK',
          citedEntityIds: citedIds,
          citedUrls,
          seoIssueIds: citedIds,
          backlinkIds: [],
          sampleUrls: citedUrls,
          diagnosticSummary: `Empirical finding: ${topIssues.length} critical SEO issues identified during site audit.`,
          metrics: {
            healthScore: evidence.technicalSeo.healthScore,
            totalIssues: evidence.technicalSeo.totalIssues,
            lostBacklinksCount: evidence.backlinks.recentlyLost.length,
            dofollowRatio: evidence.backlinks.dofollowRatio,
          },
          generatedAt: new Date().toISOString(),
        },
        deduplicationKey,
      });
    }

    // 2. High Severity Technical SEO Issues (if no critical or alongside)
    if (evidence.technicalSeo.highIssues.length > 0 && results.length < 3) {
      const topHigh = evidence.technicalSeo.highIssues.slice(0, 2);
      const citedIds = topHigh.map((i) => i.id);
      const citedUrls = Array.from(new Set(topHigh.map((i) => i.url)));
      const ruleKey = topHigh[0].ruleKey || 'HIGH_SEO_ISSUE';

      const confidence = RecommendationRepository.calculateDeterministicConfidence({
        source: 'TECHNICAL_SEO',
        severity: 'HIGH',
        detectedCount: topHigh.length,
        hasVerifiedUrl: citedUrls.length > 0,
        healthScore: evidence.technicalSeo.healthScore || undefined,
      });

      const deduplicationKey = RecommendationRepository.generateDeduplicationKey(
        evidence.websiteId,
        'TECHNICAL_SEO',
        `deterministic-high-${citedIds[0]}`
      );

      results.push({
        organizationId: evidence.organizationId,
        websiteId: evidence.websiteId,
        title: `Resolve High Priority SEO Issue: ${ruleKey}`,
        category: 'TECHNICAL_SEO',
        type: 'SEO_IMPROVEMENT',
        impactHypothesis: `Fixing high-priority structural SEO issues ensures search engine crawlers can efficiently parse and index landing pages.`,
        effort: 'MEDIUM',
        confidence,
        suggestedAction: `Review markup and directives on cited URLs (${citedUrls.slice(0, 2).join(', ')}). Correct identified issues to improve on-page technical score.`,
        evidence: {
          source: 'TECHNICAL_SEO',
          severity: 'HIGH',
          generationMethod: 'DETERMINISTIC_FALLBACK',
          citedEntityIds: citedIds,
          citedUrls,
          seoIssueIds: citedIds,
          backlinkIds: [],
          sampleUrls: citedUrls,
          diagnosticSummary: `Empirical finding: ${topHigh.length} high priority SEO issues detected.`,
          metrics: {
            healthScore: evidence.technicalSeo.healthScore,
            totalIssues: evidence.technicalSeo.totalIssues,
            lostBacklinksCount: evidence.backlinks.recentlyLost.length,
            dofollowRatio: evidence.backlinks.dofollowRatio,
          },
          generatedAt: new Date().toISOString(),
        },
        deduplicationKey,
      });
    }

    // 3. Confirmed Lost Backlinks Recovery
    if (evidence.backlinks.recentlyLost.length > 0) {
      const topLost = evidence.backlinks.recentlyLost.slice(0, 3);
      const citedIds = topLost.map((b) => b.id);
      const citedUrls = Array.from(new Set(topLost.map((b) => b.targetUrl)));
      const sourceDomains = Array.from(new Set(topLost.map((b) => b.sourceDomain)));

      const confidence = RecommendationRepository.calculateDeterministicConfidence({
        source: 'BACKLINK_RECOVERY',
        severity: 'HIGH',
        detectedCount: topLost.length,
        hasVerifiedUrl: citedUrls.length > 0,
        lostBacklinksCount: evidence.backlinks.recentlyLost.length,
      });

      const deduplicationKey = RecommendationRepository.generateDeduplicationKey(
        evidence.websiteId,
        'BACKLINK_RECOVERY',
        `deterministic-bl-${citedIds[0]}`
      );

      results.push({
        organizationId: evidence.organizationId,
        websiteId: evidence.websiteId,
        title: `Recover ${topLost.length} Confirmed Lost Backlink(s) [${sourceDomains.slice(0, 2).join(', ')}]`,
        category: 'BACKLINK_RECOVERY',
        type: 'SEO_IMPROVEMENT',
        impactHypothesis: `Re-establishing or redirecting recently lost inbound links preserves domain authority, protects referral traffic, and recovers link equity over 30 days.`,
        effort: 'MEDIUM',
        confidence,
        suggestedAction: `Inspect target URLs (${citedUrls.slice(0, 2).join(', ')}). Confirm if target pages return 404 or were moved; configure 301 redirects or perform outreach to ${sourceDomains.slice(0, 2).join(', ')}.`,
        evidence: {
          source: 'BACKLINK_RECOVERY',
          severity: 'HIGH',
          generationMethod: 'DETERMINISTIC_FALLBACK',
          citedEntityIds: citedIds,
          citedUrls,
          seoIssueIds: [],
          backlinkIds: citedIds,
          sampleUrls: citedUrls,
          diagnosticSummary: `Empirical finding: ${topLost.length} verified inbound backlinks were lost in recent crawl cycles.`,
          metrics: {
            lostBacklinksCount: evidence.backlinks.recentlyLost.length,
            totalBacklinks: evidence.backlinks.totalBacklinks,
            dofollowRatio: evidence.backlinks.dofollowRatio,
          },
          generatedAt: new Date().toISOString(),
        },
        deduplicationKey,
      });
    }

    // 4. Page Speed Optimization
    if (evidence.technicalSeo.slowPages.length > 0) {
      const slowPages = evidence.technicalSeo.slowPages.slice(0, 2);
      const citedUrls = slowPages.map((p) => p.url);
      const avgLoadTime = Math.round(
        slowPages.reduce((sum, p) => sum + p.loadTimeMs, 0) / slowPages.length
      );

      const confidence = RecommendationRepository.calculateDeterministicConfidence({
        source: 'PAGE_SPEED',
        severity: 'MEDIUM',
        detectedCount: slowPages.length,
        hasVerifiedUrl: true,
      });

      const deduplicationKey = RecommendationRepository.generateDeduplicationKey(
        evidence.websiteId,
        'PAGE_SPEED',
        `deterministic-speed-${evidence.websiteId}`
      );

      results.push({
        organizationId: evidence.organizationId,
        websiteId: evidence.websiteId,
        title: `Optimize Page Speed for Slow Pages (Avg ${avgLoadTime}ms)`,
        category: 'PAGE_SPEED',
        type: 'SEO_IMPROVEMENT',
        impactHypothesis: `Reducing page load times below 2.5s improves Core Web Vitals (LCP/INP) and boosts conversion rates within 14-21 days.`,
        effort: 'HIGH',
        confidence,
        suggestedAction: `Audit server response time (TTFB), asset compression, and client rendering on cited pages (${citedUrls.join(', ')}).`,
        evidence: {
          source: 'PAGE_SPEED',
          severity: 'MEDIUM',
          generationMethod: 'DETERMINISTIC_FALLBACK',
          citedEntityIds: [],
          citedUrls,
          seoIssueIds: [],
          backlinkIds: [],
          sampleUrls: citedUrls,
          diagnosticSummary: `Empirical finding: ${slowPages.length} core pages exceed 2500ms response latency.`,
          metrics: {
            healthScore: evidence.technicalSeo.healthScore,
            totalIssues: evidence.technicalSeo.totalIssues,
          },
          generatedAt: new Date().toISOString(),
        },
        deduplicationKey,
      });
    }

    // 5. Unassigned / High Priority Keyword Opportunity
    if (evidence.keywords.unassignedOrHighPriority.length > 0 && results.length < 3) {
      const kw = evidence.keywords.unassignedOrHighPriority[0];
      const citedIds = [kw.id];

      const confidence = RecommendationRepository.calculateDeterministicConfidence({
        source: 'CONTENT_GAP',
        severity: 'MEDIUM',
        detectedCount: 1,
        hasVerifiedUrl: false,
      });

      const deduplicationKey = RecommendationRepository.generateDeduplicationKey(
        evidence.websiteId,
        'CONTENT_GAP',
        `deterministic-kw-${kw.id}`
      );

      results.push({
        organizationId: evidence.organizationId,
        websiteId: evidence.websiteId,
        title: `Target High-Opportunity Search Term: "${kw.keyword}"`,
        category: 'CONTENT_GAP',
        type: 'KEYWORD_OPPORTUNITY',
        impactHypothesis: `Publishing targeted content or aligning landing pages with keyword intent captures qualified organic search demand.`,
        effort: 'MEDIUM',
        confidence,
        suggestedAction: `Create an editorial content brief optimized for "${kw.keyword}" (${kw.searchIntent || 'Informational'} intent, Priority: ${kw.priority}).`,
        evidence: {
          source: 'CONTENT_GAP',
          severity: 'MEDIUM',
          generationMethod: 'DETERMINISTIC_FALLBACK',
          citedEntityIds: citedIds,
          citedUrls: [evidence.primaryUrl],
          seoIssueIds: [],
          backlinkIds: [],
          sampleUrls: [evidence.primaryUrl],
          diagnosticSummary: `Empirical finding: Priority keyword "${kw.keyword}" has no targeted content asset.`,
          metrics: {
            totalKeywords: evidence.keywords.unassignedOrHighPriority.length,
          },
          generatedAt: new Date().toISOString(),
        },
        deduplicationKey,
      });
    }

    return results;
  }

  /**
   * Validates and transforms LLM output into verified RecommendationCreateInput entities.
   * Discards hallucinations, enforces citation constraints, and computes backend confidence.
   * Seamlessly falls back to deterministic evidence-grounded recommendations on parsing/validation failure.
   */
  static processCandidates(
    rawJsonText: string,
    evidence: EvidenceContext
  ): RecommendationCreateInput[] {
    const parseResult = this.parseGeminiResponse(rawJsonText);
    if (!parseResult.success || !parseResult.data) {
      console.warn(
        `[RecommendationEngineService] LLM JSON parsing failed (${parseResult.error}). Engaging deterministic fallback grounded in empirical evidence.`
      );
      return this.generateDeterministicRecommendations(evidence);
    }

    const validated = CandidateListSchema.safeParse(parseResult.data);
    if (!validated.success) {
      console.warn(
        `[RecommendationEngineService] Invalid recommendation schema from LLM: ${validated.error.message}. Engaging deterministic fallback.`
      );
      return this.generateDeterministicRecommendations(evidence);
    }

    // Index of all verified entity IDs and URLs in the evidence context
    const validEntityIds = new Set<string>([
      ...evidence.technicalSeo.criticalIssues.map((i) => i.id),
      ...evidence.technicalSeo.highIssues.map((i) => i.id),
      ...evidence.backlinks.recentlyLost.map((b) => b.id),
      ...evidence.keywords.unassignedOrHighPriority.map((k) => k.id),
    ]);

    const validUrls = new Set<string>([
      evidence.primaryUrl.toLowerCase(),
      ...evidence.technicalSeo.criticalIssues.map((i) => i.url.toLowerCase()),
      ...evidence.technicalSeo.highIssues.map((i) => i.url.toLowerCase()),
      ...evidence.technicalSeo.slowPages.map((p) => p.url.toLowerCase()),
      ...evidence.backlinks.recentlyLost.map((b) => b.targetUrl.toLowerCase()),
    ]);

    const results: RecommendationCreateInput[] = [];

    for (const cand of validated.data.recommendations) {
      // 1. Citation verification guard: filter out cited IDs that don't belong to the tenant's evidence
      const verifiedEntityIds = cand.citedEntityIds.filter((id) => validEntityIds.has(id));
      const verifiedUrls = cand.citedUrls.filter((u) => validUrls.has(u.toLowerCase()));

      // 2. Determine highest severity among cited issues
      let highestSeverity: string = 'MEDIUM';
      for (const id of verifiedEntityIds) {
        const issue =
          evidence.technicalSeo.criticalIssues.find((i) => i.id === id) ||
          evidence.technicalSeo.highIssues.find((i) => i.id === id);
        if (issue) {
          if (issue.severity === 'CRITICAL') {
            highestSeverity = 'CRITICAL';
            break;
          } else if (issue.severity === 'HIGH') {
            highestSeverity = 'HIGH';
          }
        }
      }

      // If category is BACKLINK_RECOVERY and lost backlinks exist, treat as HIGH
      if (cand.category === 'BACKLINK_RECOVERY' && evidence.backlinks.recentlyLost.length > 0) {
        highestSeverity = 'HIGH';
      }

      // 3. Compute deterministic backend confidence score
      const confidence = RecommendationRepository.calculateDeterministicConfidence({
        source: cand.category,
        severity: highestSeverity,
        detectedCount: verifiedEntityIds.length || verifiedUrls.length || 1,
        hasVerifiedUrl: verifiedUrls.length > 0,
        lostBacklinksCount: cand.category === 'BACKLINK_RECOVERY' ? evidence.backlinks.recentlyLost.length : 0,
        healthScore: evidence.technicalSeo.healthScore || undefined,
      });

      // 4. Generate deduplication key
      const subject = verifiedEntityIds[0] || cand.title;
      const deduplicationKey = RecommendationRepository.generateDeduplicationKey(
        evidence.websiteId,
        cand.category,
        subject
      );

      // 5. Build immutable evidence snapshot
      const evidenceSnapshot = {
        source: cand.category,
        severity: highestSeverity,
        generationMethod: 'AI_GENERATED',
        citedEntityIds: verifiedEntityIds,
        citedUrls: verifiedUrls,
        seoIssueIds: verifiedEntityIds.filter((id) => !id.startsWith('bl-')),
        backlinkIds: verifiedEntityIds.filter((id) => id.startsWith('bl-')),
        sampleUrls: verifiedUrls,
        diagnosticSummary: cand.diagnosticSummary || cand.impactHypothesis,
        metrics: {
          healthScore: evidence.technicalSeo.healthScore,
          totalIssues: evidence.technicalSeo.totalIssues,
          lostBacklinksCount: evidence.backlinks.recentlyLost.length,
          dofollowRatio: evidence.backlinks.dofollowRatio,
        },
        generatedAt: new Date().toISOString(),
      };

      results.push({
        organizationId: evidence.organizationId,
        websiteId: evidence.websiteId,
        title: cand.title,
        category: cand.category,
        type: cand.type,
        impactHypothesis: cand.impactHypothesis,
        effort: cand.effort,
        confidence,
        evidence: evidenceSnapshot,
        suggestedAction: cand.suggestedAction,
        deduplicationKey,
      });
    }

    // If zero valid candidates survived citation filtering, engage deterministic fallback
    if (results.length === 0) {
      console.warn(
        `[RecommendationEngineService] Zero LLM recommendations survived citation verification guard. Engaging deterministic fallback.`
      );
      return this.generateDeterministicRecommendations(evidence);
    }

    return results;
  }
}
