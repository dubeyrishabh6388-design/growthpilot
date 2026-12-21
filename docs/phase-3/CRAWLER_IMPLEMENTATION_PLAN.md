# GrowthPilot — Phase 3 Implementation Plan: Real SEO Crawler & Audit Engine

## 1. Objectives & Scope
Replace the simulated fixture-based crawler with an asynchronous, multi-threaded, BFS-based web crawler and 18-rule technical SEO audit engine while preserving 100% of the existing infrastructure:
- PostgreSQL 18.6 on port 5432 with Prisma ORM.
- Redis 7 (Memurai v4.1.2) on port 6379 with BullMQ v5.
- BullMQ `crawler-queue` and worker architecture.
- Windows 11 Smart App Control (SAC) compliance using pure JavaScript dependencies only.

---

## 2. Architecture & Modules
The Crawler Engine is structured under `backend/src/modules/crawler/engine/`:

```
backend/src/modules/crawler/engine/
├── ssrf.guard.ts       # DNS resolution and private/loopback/metadata IP blocking
├── fetcher.ts          # Safe HTTP client with 5-hop redirect tracking & timeouts
├── robots.service.ts   # Robots.txt parser and rule evaluation (robots-parser)
├── sitemap.service.ts  # XML sitemap discovery and indexing (fast-xml-parser)
├── parser.ts           # HTML DOM parser and link classifier (cheerio)
├── frontier.ts         # BFS queue with URL normalization and deduplication
├── rules.engine.ts     # 18 technical SEO audit rules and weighted health scoring
└── index.ts            # CrawlerEngine coordinator orchestrating crawl lifecycles
```

---

## 3. Worker Refactoring & DB Persistence
`backend/src/workers/crawler.worker.ts` executes `CrawlerEngine` inside the BullMQ worker loop:
1. Updates `crawl_runs` record to `RUNNING` with `startedAt`.
2. Emits real-time percentage progress (5% -> 100%) to BullMQ.
3. Persists crawled pages in `crawl_pages` table with status codes, titles, headings, and load times.
4. Persists or re-opens findings in `seo_issues` table with severities, recommendations, and evidence.
5. Updates `crawl_runs` record to `COMPLETED` with final health score (0–100) and page counts.
6. Records an immutable audit log entry via `AuditRepository.log`.

---

## 4. Pure JavaScript Dependencies
To avoid Windows 11 Smart App Control execution blocks, no native C++ binaries were installed. The following pure JavaScript libraries were verified:
- `cheerio` (^1.0.0): Fast, flexible HTML parsing and DOM manipulation.
- `robots-parser` (^3.0.1): Compliant RFC 9309 robots.txt parser.
- `fast-xml-parser` (^5.3.6): Fast XML parser for standard and nested XML sitemaps.

---

## 5. Verification & Testing Strategy
- **Unit Testing:** SSRF guard IP ranges, HTML DOM parsing, BFS frontier deduplication, 18-rule SEO engine.
- **Local Fixture Server Integration:** Complete end-to-end crawl on an in-memory HTTP server testing robots exclusions, sitemaps, 404 broken links, and redirect chains.
- **SSRF Attack Interception:** Verifying metadata IP redirect blocks (`169.254.169.254`).
- **Live Public Crawl:** Real outbound HTTP crawl on `https://example.com`.
- **End-to-End Worker & Persistence:** Submitting a real job to BullMQ, worker processing, and verifying PostgreSQL rows.
- **Full Regression:** Zero regressions on Phase 1 and Phase 2 test suites.
