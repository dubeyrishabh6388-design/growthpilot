import { ParsedPageData } from './parser.js';
import { FetchResult } from './fetcher.js';

export type IssueSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';

export interface EvaluatedSeoIssue {
  ruleKey: string;
  url: string;
  severity: IssueSeverity;
  recommendation: string;
  evidence: Record<string, any>;
}

export interface CrawledPageRecord {
  url: string;
  finalUrl: string;
  statusCode: number;
  loadTimeMs: number;
  title: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  h1Headings: string[];
  h2Headings: string[];
  metaRobots: string | null;
  wordCount: number;
  totalImages: number;
  imagesMissingAlt: number;
  imagesMissingAltDetails: Array<{ src?: string; reason: string }>;
  internalLinks: string[];
  externalLinks: string[];
  redirectChain: Array<{ fromUrl: string; toUrl: string; statusCode: number }>;
  error?: string;
  isRobotsBlocked?: boolean;
  inSitemap?: boolean;
}

export class SeoRuleEngine {
  evaluate(pages: CrawledPageRecord[]): { issues: EvaluatedSeoIssue[]; healthScore: number } {
    const issues: EvaluatedSeoIssue[] = [];

    // Map for duplicate detection
    const titleMap = new Map<string, string[]>();
    const descMap = new Map<string, string[]>();

    // Set of all 4xx/5xx URLs for broken link lookup
    const brokenUrlsMap = new Map<string, number>();
    for (const page of pages) {
      if (page.statusCode >= 400 && !page.isRobotsBlocked) {
        brokenUrlsMap.set(page.url, page.statusCode);
      }
    }

    for (const page of pages) {
      // 1. HTTP 4xx / 5xx Status Code Errors (only for non-robots blocked requests)
      if (!page.isRobotsBlocked) {
        if (page.statusCode >= 500) {
          issues.push({
            ruleKey: 'HTTP_5XX_SERVER_ERROR',
            url: page.url,
            severity: 'CRITICAL',
            recommendation: 'Inspect backend web server logs and repair internal server error.',
            evidence: { statusCode: page.statusCode, error: page.error },
          });
        } else if (page.statusCode >= 400) {
          issues.push({
            ruleKey: 'HTTP_4XX_CLIENT_ERROR',
            url: page.url,
            severity: 'HIGH',
            recommendation: 'Fix or remove broken URL, or configure a permanent 301 redirect to an active page.',
            evidence: { statusCode: page.statusCode, error: page.error },
          });
        }
      }

      // 2. Redirect Chains and Loops
      if (page.redirectChain.length > 2) {
        issues.push({
          ruleKey: 'REDIRECT_CHAIN_EXCESSIVE',
          url: page.url,
          severity: 'MEDIUM',
          recommendation: 'Consolidate multiple redirect hops into a single direct 301 redirect.',
          evidence: { hopsCount: page.redirectChain.length, chain: page.redirectChain },
        });
      }

      if (page.error?.includes('loop') || page.statusCode === 310) {
        issues.push({
          ruleKey: 'REDIRECT_LOOP',
          url: page.url,
          severity: 'CRITICAL',
          recommendation: 'Resolve circular redirect destination immediately.',
          evidence: { chain: page.redirectChain },
        });
      }

      // Only evaluate on-page HTML rules if response was 200 and not blocked
      if (!page.isRobotsBlocked && page.statusCode >= 200 && page.statusCode < 300) {
        // 3. Title Rules
        if (!page.title || page.title.trim() === '') {
          issues.push({
            ruleKey: 'MISSING_TITLE',
            url: page.url,
            severity: 'HIGH',
            recommendation: 'Add a descriptive and unique <title> tag between 30 and 60 characters.',
            evidence: { title: null },
          });
        } else {
          if (page.title.length > 60) {
            issues.push({
              ruleKey: 'TITLE_TOO_LONG',
              url: page.url,
              severity: 'LOW',
              recommendation: 'Shorten title tag to under 60 characters to avoid search snippet truncation.',
              evidence: { title: page.title, length: page.title.length },
            });
          }
          const existing = titleMap.get(page.title) || [];
          existing.push(page.url);
          titleMap.set(page.title, existing);
        }

        // 4. Meta Description Rules
        if (!page.metaDescription || page.metaDescription.trim() === '') {
          issues.push({
            ruleKey: 'MISSING_META_DESCRIPTION',
            url: page.url,
            severity: 'MEDIUM',
            recommendation: 'Add an informative meta description between 70 and 160 characters.',
            evidence: { metaDescription: null },
          });
        } else {
          if (page.metaDescription.length > 160) {
            issues.push({
              ruleKey: 'META_DESCRIPTION_TOO_LONG',
              url: page.url,
              severity: 'LOW',
              recommendation: 'Reduce meta description to 160 characters or less.',
              evidence: { length: page.metaDescription.length },
            });
          }
          const existingDesc = descMap.get(page.metaDescription) || [];
          existingDesc.push(page.url);
          descMap.set(page.metaDescription, existingDesc);
        }

        // 5. Heading Rules (H1)
        if (page.h1Headings.length === 0) {
          issues.push({
            ruleKey: 'MISSING_H1',
            url: page.url,
            severity: 'HIGH',
            recommendation: 'Include exactly one primary <h1> heading summarizing the main subject.',
            evidence: { h1Count: 0 },
          });
        } else if (page.h1Headings.length > 1) {
          issues.push({
            ruleKey: 'MULTIPLE_H1',
            url: page.url,
            severity: 'LOW',
            recommendation: 'Use only one <h1> per page; convert auxiliary headings to <h2> or <h3>.',
            evidence: { h1Count: page.h1Headings.length, headings: page.h1Headings },
          });
        }

        // 6. Canonical URL Rules
        if (!page.canonicalUrl) {
          issues.push({
            ruleKey: 'MISSING_CANONICAL',
            url: page.url,
            severity: 'LOW',
            recommendation: 'Add a self-referential <link rel="canonical"> tag to prevent duplicate content.',
            evidence: { canonicalUrl: null },
          });
        } else if (page.canonicalUrl !== page.url && page.canonicalUrl !== page.finalUrl) {
          issues.push({
            ruleKey: 'CANONICAL_MISMATCH',
            url: page.url,
            severity: 'MEDIUM',
            recommendation: 'Verify canonical URL destination; ensures search engines index the authoritative version.',
            evidence: { pageUrl: page.url, canonicalUrl: page.canonicalUrl },
          });
        }

        // 7. Noindex Directives
        if (page.metaRobots && /noindex/i.test(page.metaRobots)) {
          issues.push({
            ruleKey: 'NOINDEX_PAGE',
            url: page.url,
            severity: 'LOW',
            recommendation: 'Confirm whether this page was intentionally excluded from search indexes.',
            evidence: { metaRobots: page.metaRobots },
          });
        }

        // 8. Image Alt Tag Rules
        if (page.imagesMissingAlt > 0) {
          issues.push({
            ruleKey: 'IMAGE_MISSING_ALT',
            url: page.url,
            severity: 'LOW',
            recommendation: 'Add meaningful alt attributes to all content images for accessibility and image search.',
            evidence: {
              imagesMissingAltCount: page.imagesMissingAlt,
              samples: page.imagesMissingAltDetails,
            },
          });
        }

        // 9. Page Response Time
        if (page.loadTimeMs > 2000) {
          issues.push({
            ruleKey: 'SLOW_PAGE_RESPONSE',
            url: page.url,
            severity: 'MEDIUM',
            recommendation: 'Optimize page resources and backend latency. Total response time exceeded 2.0s.',
            evidence: { loadTimeMs: page.loadTimeMs },
          });
        }

        // 10. Broken Internal Links Discovery
        for (const outlink of page.internalLinks) {
          const brokenStatus = brokenUrlsMap.get(outlink);
          if (brokenStatus) {
            issues.push({
              ruleKey: 'BROKEN_INTERNAL_LINK',
              url: page.url,
              severity: 'HIGH',
              recommendation: `Update or remove broken internal hyperlink pointing to ${outlink} (HTTP ${brokenStatus}).`,
              evidence: { targetUrl: outlink, targetStatus: brokenStatus },
            });
          }
        }
      }

      // Robots Disallowed Checks
      if (page.isRobotsBlocked) {
        if (page.inSitemap) {
          // Warning: Sitemap / Robots conflict
          issues.push({
            ruleKey: 'ROBOTS_BLOCKED_SITEMAP_CONFLICT',
            url: page.url,
            severity: 'MEDIUM',
            recommendation: 'URL is listed in the XML sitemap but blocked from crawling by robots.txt. Search engines receive conflicting signals: either remove the URL from the sitemap or allow it in robots.txt.',
            evidence: { url: page.url, inSitemap: true, isRobotsBlocked: true },
          });
        } else {
          // Informational finding for intentional robots.txt disallows - 0 penalty
          issues.push({
            ruleKey: 'ROBOTS_BLOCKED_PAGE',
            url: page.url,
            severity: 'INFO',
            recommendation: 'URL is intentionally disallowed by robots.txt directives. Kept as an informational finding; no health score penalty is deducted.',
            evidence: { url: page.url, inSitemap: false, isRobotsBlocked: true },
          });
        }
      }
    }

    // 11. Duplicate Titles Cross-Check
    for (const [title, urlList] of titleMap.entries()) {
      if (urlList.length > 1) {
        for (const url of urlList) {
          issues.push({
            ruleKey: 'DUPLICATE_TITLE',
            url,
            severity: 'MEDIUM',
            recommendation: 'Create unique title tags for every indexable URL to prevent keyword cannibalization.',
            evidence: { title, sharedWith: urlList.filter((u) => u !== url) },
          });
        }
      }
    }

    // 12. Duplicate Meta Descriptions Cross-Check
    for (const [desc, urlList] of descMap.entries()) {
      if (urlList.length > 1) {
        for (const url of urlList) {
          issues.push({
            ruleKey: 'DUPLICATE_META_DESCRIPTION',
            url,
            severity: 'LOW',
            recommendation: 'Write distinct meta descriptions tailored to each specific landing page.',
            evidence: { duplicateDescription: desc.slice(0, 80), count: urlList.length },
          });
        }
      }
    }

    // Compute Health Score: 100 base minus weighted penalties
    // Note: 'INFO' severity issues have 0 penalty
    let penalty = 0;
    for (const issue of issues) {
      if (issue.severity === 'CRITICAL') penalty += 10;
      else if (issue.severity === 'HIGH') penalty += 4;
      else if (issue.severity === 'MEDIUM') penalty += 2;
      else if (issue.severity === 'LOW') penalty += 0.5;
      // INFO has 0 penalty
    }

    const healthScore = Math.max(0, Math.min(100, Math.round(100 - penalty)));

    return { issues, healthScore };
  }
}
