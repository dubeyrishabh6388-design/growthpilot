# GrowthPilot Phase 3: Crawler Implementation Plan

## 1. Objective
Replace the simulated crawler implementation with a production-grade, asynchronous website crawler and technical SEO audit engine, while preserving existing BullMQ queues, PostgreSQL database schemas, Redis infrastructure, and API contracts.

---

## 2. Architectural Blueprint & Modules
We will create a modular, decoupled crawler engine under `backend/src/modules/crawler/engine/`:

```
backend/src/modules/crawler/engine/
├── index.ts                  # Main CrawlerEngine orchestrator called by crawler.worker.ts
├── fetcher.ts                # Real HTTP fetcher with AbortController, timeouts, redirect tracking, size limits
├── ssrf.guard.ts             # Strict SSRF validator for every initial & redirect URL (DNS revalidation)
├── robots.service.ts         # Robots.txt fetcher, parser (robots-parser), and rule evaluator
├── sitemap.service.ts        # Sitemap.xml & sitemap index extractor (fast-xml-parser)
├── parser.ts                 # HTML parser using Cheerio (title, meta, canonical, H1/H2, images, links)
├── frontier.ts               # BFS crawl frontier (queue, depth tracking, domain scoping, deduplication)
└── rules.engine.ts           # Technical SEO rule evaluation & health score calculator
```

---

## 3. Detailed Component Implementation Plan

### 3.1. `ssrf.guard.ts` (Mandatory Outbound Protection)
- Revalidates every target URL, redirect target, sitemap URL, and robots.txt URL.
- Blocks `127.0.0.0/8`, `10.0.0.0/8`, `192.168.0.0/16`, `172.16.0.0/12`, `169.254.169.254`, `::1`, carrier NAT.
- Verifies protocol is strictly `http:` or `https:`.
- Enforces domain boundaries against the authorized website domain.

### 3.2. `fetcher.ts` (Actual HTTP Fetching)
- Uses Node.js native `fetch` with `redirect: 'manual'` to track redirect chains hop by hop.
- Maximum 5 redirect hops (detects redirect loops and chains).
- At each hop, re-runs SSRF validation before making the next hop.
- `AbortController` timeout (default 10,000ms).
- Max response size guard: 2MB cap per HTML page (stops streaming if exceeded).
- Inspects `content-type`: Only parses `text/html` or `application/xhtml+xml`. Non-HTML resources (images, PDFs) record status without parsing DOM.
- Rate-limiting delay per host (default 250ms).

### 3.3. `robots.service.ts` & `sitemap.service.ts`
- Discovers `https://<domain>/robots.txt` before crawling begins.
- Extracts `Sitemap:` directives.
- Respects `Disallow`, `Allow`, and `Crawl-delay`.
- Discovers and parses `/sitemap.xml` and sitemap index files. Adds valid sitemap URLs to the BFS frontier at depth 1.

### 3.4. `parser.ts` & `frontier.ts`
- Uses `cheerio.load(html)` to extract:
  - `<title>`, `<meta name="description">`, `<link rel="canonical">`, `<meta name="robots">`.
  - `<h1>`, `<h2>` tags.
  - Image URLs and images missing `alt`.
  - Internal links matching the website domain (normalized, stripped of fragments, query params cleaned).
- Controlled BFS traversal tracking `depth` and `pageCap`.

### 3.5. `rules.engine.ts` (SEO Rules Evaluation)
- Detects the documented 18 rules:
  1. `MISSING_TITLE` / `EMPTY_TITLE` / `TITLE_TOO_LONG` (>60 chars)
  2. `DUPLICATE_TITLE` (duplicate across crawled pages)
  3. `MISSING_META_DESCRIPTION` / `META_DESCRIPTION_TOO_LONG` (>160 chars)
  4. `DUPLICATE_META_DESCRIPTION`
  5. `MISSING_H1` / `MULTIPLE_H1`
  6. `BROKEN_INTERNAL_LINK` (HTTP 4xx/5xx)
  7. `REDIRECT_CHAIN` (>2 hops) / `REDIRECT_LOOP`
  8. `HTTP_4XX_ERROR` / `HTTP_5XX_ERROR`
  9. `MISSING_CANONICAL` / `CANONICAL_MISMATCH`
  10. `NOINDEX_PAGE`
  11. `ROBOTS_BLOCKED_PAGE`
  12. `IMAGE_MISSING_ALT`
  13. `SLOW_PAGE_RESPONSE` (response time > 2000ms)
- Assigns severity: `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`.
- Calculates composite health score (0–100 scale).

### 3.6. `crawler.worker.ts` Integration
- Replaces simulated fixture math with `CrawlerEngine.run(...)`.
- Updates job progress via `job.updateProgress(percent)`.
- Persists crawl runs, pages, and SEO issues in PostgreSQL via Prisma.
- Emits immutable audit log upon completion or failure.

---

## 4. Testing & Verification Strategy
1. **Local Test Mock Server:**
   - Fixture site containing index, about, redirect hop, redirect chain, 404 broken link, robots.txt, sitemap.xml, missing title, missing H1, images without alt, and SSRF loopback redirect attempt.
2. **SSRF Security Test:**
   - Explicit attempt to crawl `http://169.254.169.254`, `http://127.0.0.1:5432`, and a redirect from test site to `http://127.0.0.1:80`.
3. **Authorized Public Target Test:**
   - Live crawl against `https://example.com` validating real network request, real HTML parse, real status 200, and persistence in PostgreSQL.
4. **BullMQ Lifecycle & Cancellation Test:**
   - Real job submission, worker processing, and cancellation via API.
5. **Phase 1 & Phase 2 Regression:**
   - Ensure all 35 existing tests pass without regressions.
