# GrowthPilot — Real SEO Crawler Architecture

## System Overview
The GrowthPilot SEO Crawler Engine is an asynchronous, event-driven web scraper and technical audit pipeline designed for bounded recursive crawling, strict network safety, and granular SEO auditing.

```
+-------------------------------------------------------------------------------+
|                             GrowthPilot Web Client                            |
+-------------------------------------------------------------------------------+
                                      |
                            POST /api/v1/crawl
                                      v
+-------------------------------------------------------------------------------+
|                           Express Jobs / Crawl API                            |
|       - Validates Target URL & Tenant Authorization                           |
|       - Creates initial CrawlRun in PostgreSQL (Status: QUEUED)               |
|       - Dispatches Job to BullMQ 'crawler-queue'                              |
+-------------------------------------------------------------------------------+
                                      |
                           BullMQ Job Enqueued
                                      v
+-------------------------------------------------------------------------------+
|                       Redis 7 (Memurai Windows Engine)                        |
|                               crawler-queue                                   |
+-------------------------------------------------------------------------------+
                                      |
                           Worker Dequeues Job
                                      v
+-------------------------------------------------------------------------------+
|                            BullMQ Crawler Worker                              |
|                          (backend/src/workers)                                |
+-------------------------------------------------------------------------------+
                                      |
                             CrawlerEngine.execute()
                                      v
+-------------------------------------------------------------------------------+
|                                CrawlerEngine                                  |
|   1. RobotsService -> Fetch & parse /robots.txt                               |
|   2. SitemapService -> Discover & parse /sitemap.xml                          |
|   3. CrawlFrontier -> Seed BFS queue (start URL @ 0, sitemap @ 1)             |
|   4. Fetcher Loop:                                                            |
|      * SSRF Guard -> Pre-flight DNS & IP range validation                     |
|      * Native fetch() with AbortController (8s timeout, 2MB body cap)         |
|      * Manual 3xx Redirect Chain Tracking (up to 5 hops, SSRF re-validated)    |
|      * Cheerio Parser -> Extract DOM metadata, headings, images, links        |
|      * Frontier Enqueue -> Normalized internal links within maxDepth          |
|   5. SeoRuleEngine -> Evaluate 18 SEO rules & compute weighted Health Score   |
+-------------------------------------------------------------------------------+
                                      |
                           Persist Results
                                      v
+-------------------------------------------------------------------------------+
|                                PostgreSQL 18                                  |
|   - crawl_runs: Update status = COMPLETED, health_score, pages_crawled        |
|   - crawl_pages: Insert crawled page records, titles, status codes, headings   |
|   - seo_issues: Upsert detected issues with severity, evidence, recommendation|
|   - audit_logs: Record immutable CRAWL_JOB_COMPLETED audit event              |
+-------------------------------------------------------------------------------+
```

---

## Component Details

### 1. `ssrf.guard.ts` (SSRF Defense Layer)
- Pre-flight DNS resolution before opening any socket.
- Blocks IPv4 loopback (`127.0.0.0/8`), private networks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local/carrier-grade NAT (`169.254.0.0/16`, `100.64.0.0/10`), IPv6 loopback (`::1`), and dangerous schemes (`file:`, `ftp:`, `javascript:`).
- Supports an explicit `allowLocalTest` boolean for local automated unit/integration test suites.

### 2. `fetcher.ts` (HTTP Transport & Redirect Tracker)
- Uses Node.js 22 native `fetch` with `redirect: 'manual'` to track every hop.
- Re-validates the SSRF guard before following each `Location` header (up to 5 hops maximum).
- Enforces an 8-second request timeout via `AbortController`.
- Limits response body reading to 2MB to prevent memory exhaustion attacks.
- Enforces per-host rate limiting (min 200ms delay between consecutive requests to the same host).

### 3. `robots.service.ts` (Robots.txt Engine)
- Fetches `http(s)://domain/robots.txt`.
- Uses pure JavaScript `robots-parser` to evaluate directives for `User-agent: GrowthPilotBot` and fallback `*`.
- Extracts `Sitemap:` declarations from robots.txt.
- Identifies disallowed URLs and marks them in crawl records with HTTP 403 and `isRobotsBlocked: true`.

### 4. `sitemap.service.ts` (XML Sitemap Ingestion)
- Fetches `sitemap.xml` and discovers sitemap indexes (`<sitemapindex>`).
- Recursively parses child sitemaps using pure JavaScript `fast-xml-parser`.
- Seeds discovered URLs into the crawl frontier at depth 1.

### 5. `frontier.ts` (BFS Crawl Queue & Normalizer)
- `normalizeUrl()` lowercases hostnames, sorts query parameters, discards marketing trackers (`utm_*`, `gclid`, `fbclid`), strips fragments, and collapses redundant slashes.
- Tracks `enqueued` and `visited` sets to guarantee zero duplicate fetches.
- Enforces user-configured `maxDepth` (1–5) and `pageCap` (10–1000).

### 6. `parser.ts` (HTML DOM Extraction)
- Employs pure JavaScript `cheerio` for rapid DOM traversal.
- Extracts `<title>`, meta description, canonical URL, meta robots directives (`noindex`, `nofollow`).
- Captures all `<h1>` and `<h2>` headings.
- Computes text word count (excluding scripts, styles, and tags).
- Audits `<img>` elements for missing or empty `alt` attributes, capturing the source and parent context.
- Resolves relative URLs to absolute links and classifies internal vs external hyperlinks.

### 7. `rules.engine.ts` (Technical SEO Rule Evaluator)
- Evaluates 18 specialized technical SEO rules.
- Aggregates duplicate titles and meta descriptions across the entire crawl run.
- Calculates an objective weighted Health Score (0–100) penalized by severity.
