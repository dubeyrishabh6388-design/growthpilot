import { fetchWithProtection } from './fetcher.js';
import { RobotsService } from './robots.service.js';
import { SitemapService } from './sitemap.service.js';
import { parseHtml } from './parser.js';
import { CrawlFrontier, normalizeUrl } from './frontier.js';
import { SeoRuleEngine, CrawledPageRecord, EvaluatedSeoIssue } from './rules.engine.js';

export * from './ssrf.guard.js';
export * from './fetcher.js';
export * from './robots.service.js';
export * from './sitemap.service.js';
export * from './parser.js';
export * from './frontier.js';
export * from './rules.engine.js';

export interface CrawlEngineOptions {
  crawlRunId: string;
  websiteId: string;
  url: string;
  domain: string;
  maxDepth?: number;
  pageCap?: number;
  allowedPaths?: string[];
  excludedPaths?: string[];
  allowLocalTest?: boolean;
  onProgress?: (percent: number, message: string) => Promise<void>;
  checkCancelled?: () => Promise<boolean>;
}

export interface CrawlEngineResult {
  pages: CrawledPageRecord[];
  issues: EvaluatedSeoIssue[];
  healthScore: number;
  pagesCrawled: number;
  pagesWithIssues: number;
  sitemapsFound: string[];
  robotsFound: boolean;
}

export class CrawlerEngine {
  async execute(options: CrawlEngineOptions): Promise<CrawlEngineResult> {
    const {
      url,
      domain,
      maxDepth = 3,
      pageCap = 50,
      allowedPaths = [],
      excludedPaths = [],
      allowLocalTest = false,
      onProgress,
      checkCancelled,
    } = options;

    const reportProgress = async (percent: number, msg: string) => {
      if (onProgress) {
        await onProgress(percent, msg).catch(() => {});
      }
    };

    await reportProgress(5, 'Initializing crawler and validating domain...');

    // 1. Fetch & parse robots.txt
    const robotsService = new RobotsService(url, 'GrowthPilotBot', allowLocalTest);
    await robotsService.init();
    await reportProgress(10, 'Robots.txt evaluated.');

    // 2. Discover & extract XML sitemaps
    const sitemapService = new SitemapService(url, allowLocalTest);
    const sitemapResult = await sitemapService.extractUrls(robotsService.getSitemaps());
    const sitemapUrlsSet = new Set<string>();
    for (const sUrl of sitemapResult.urls) {
      try {
        sitemapUrlsSet.add(normalizeUrl(sUrl));
      } catch {
        sitemapUrlsSet.add(sUrl);
      }
    }
    await reportProgress(15, `Sitemaps discovered: ${sitemapResult.sitemapsFound.length}`);

    // 3. Initialize Crawl Frontier
    const frontier = new CrawlFrontier(maxDepth, pageCap, allowedPaths, excludedPaths);

    // Enqueue initial start URL at depth 0
    frontier.add(url, 0);

    // Enqueue sitemap URLs at depth 1
    for (const sUrl of sitemapResult.urls) {
      frontier.add(sUrl, 1);
    }

    const crawledPages: CrawledPageRecord[] = [];

    // 4. BFS Crawl Loop
    while (frontier.hasMore()) {
      if (checkCancelled && (await checkCancelled())) {
        console.log('[CrawlerEngine] Crawl cancellation requested.');
        break;
      }

      const item = frontier.next();
      if (!item) break;

      const currentUrl = item.url;
      const currentDepth = item.depth;
      const normalizedCurrent = normalizeUrl(currentUrl);
      const inSitemap = sitemapUrlsSet.has(normalizedCurrent);

      // Check robots.txt permission
      if (!robotsService.isAllowed(currentUrl)) {
        // Disallowed by robots.txt: record the status and conflict if declared in sitemap.
        // STRICTLY avoid fetching the disallowed page merely to inspect its HTML.
        crawledPages.push({
          url: currentUrl,
          finalUrl: currentUrl,
          statusCode: 403,
          loadTimeMs: 0,
          title: null,
          metaDescription: null,
          canonicalUrl: null,
          h1Headings: [],
          h2Headings: [],
          metaRobots: 'noindex, nofollow',
          wordCount: 0,
          totalImages: 0,
          imagesMissingAlt: 0,
          imagesMissingAltDetails: [],
          internalLinks: [],
          externalLinks: [],
          redirectChain: [],
          isRobotsBlocked: true,
          inSitemap,
          error: inSitemap
            ? 'Disallowed by robots.txt but declared in XML sitemap'
            : 'Disallowed by robots.txt',
        });
        continue;
      }

      // Execute actual HTTP request with socket-level IP enforcement
      const fetchResult = await fetchWithProtection(currentUrl, {
        timeoutMs: 8000,
        targetDomain: domain,
        allowLocalTest,
      });

      let pageRecord: CrawledPageRecord;

      if (fetchResult.isHtml && fetchResult.statusCode >= 200 && fetchResult.statusCode < 300) {
        // Parse HTML DOM
        const parsedData = parseHtml(fetchResult.body, fetchResult.finalUrl, domain);

        pageRecord = {
          url: currentUrl,
          finalUrl: fetchResult.finalUrl,
          statusCode: fetchResult.statusCode,
          loadTimeMs: fetchResult.responseTimeMs,
          title: parsedData.title,
          metaDescription: parsedData.metaDescription,
          canonicalUrl: parsedData.canonicalUrl,
          h1Headings: parsedData.h1Headings,
          h2Headings: parsedData.h2Headings,
          metaRobots: parsedData.metaRobots,
          wordCount: parsedData.wordCount,
          totalImages: parsedData.totalImages,
          imagesMissingAlt: parsedData.imagesMissingAlt,
          imagesMissingAltDetails: parsedData.imagesMissingAltDetails,
          internalLinks: parsedData.internalLinks,
          externalLinks: parsedData.externalLinks,
          redirectChain: fetchResult.redirectChain,
          error: fetchResult.error,
          inSitemap,
        };

        // Enqueue discovered internal links if within maxDepth
        if (currentDepth < maxDepth) {
          for (const link of parsedData.internalLinks) {
            frontier.add(link, currentDepth + 1, currentUrl);
          }
        }
      } else {
        // Non-HTML, error, or redirect response
        pageRecord = {
          url: currentUrl,
          finalUrl: fetchResult.finalUrl,
          statusCode: fetchResult.statusCode,
          loadTimeMs: fetchResult.responseTimeMs,
          title: null,
          metaDescription: null,
          canonicalUrl: null,
          h1Headings: [],
          h2Headings: [],
          metaRobots: null,
          wordCount: 0,
          totalImages: 0,
          imagesMissingAlt: 0,
          imagesMissingAltDetails: [],
          internalLinks: [],
          externalLinks: [],
          redirectChain: fetchResult.redirectChain,
          error: fetchResult.error,
          inSitemap,
        };
      }

      crawledPages.push(pageRecord);

      // Report dynamic progress
      const progressPercent = Math.min(
        85,
        Math.round(20 + (crawledPages.length / Math.min(pageCap, frontier.getVisitedCount() + frontier.getQueueLength())) * 65)
      );
      await reportProgress(progressPercent, `Crawled ${crawledPages.length} pages (depth ${currentDepth})...`);
    }

    await reportProgress(90, 'Running technical SEO rules audit engine...');

    // 5. Evaluate SEO Rules Engine
    const ruleEngine = new SeoRuleEngine();
    const { issues, healthScore } = ruleEngine.evaluate(crawledPages);

    // Identify unique pages that have at least one issue (excluding pure INFO findings from penalty count)
    const pagesWithIssuesSet = new Set<string>();
    for (const issue of issues) {
      if (issue.severity !== 'INFO') {
        pagesWithIssuesSet.add(issue.url);
      }
    }

    await reportProgress(98, 'Persisting audit findings...');

    return {
      pages: crawledPages,
      issues,
      healthScore,
      pagesCrawled: crawledPages.length,
      pagesWithIssues: pagesWithIssuesSet.size,
      sitemapsFound: sitemapResult.sitemapsFound,
      robotsFound: robotsService.isRobotsFound(),
    };
  }
}
