# GrowthPilot — Development Roadmap (Phases 1 - 7)

**Audit Date:** 2026-11-12  
**Status:** Post-Audit Execution Plan  
**Target Completion:** Enterprise Production Readiness

---

## Roadmap Overview

```
Phase 0: Architecture, Initial Scaffolding & Complete Audit [COMPLETED]
   │
   ▼
Phase 1: Database Migration & Persistence Layer (Prisma + PostgreSQL) [NEXT]
   │
   ▼
Phase 2: Asynchronous Worker Engine & BullMQ Redis Queue
   │
   ▼
Phase 3: Deep Crawler Engine & Real SEO Scoring Subsystem
   │
   ▼
Phase 4: Provider Integrations & OAuth (GSC, GA4, Google Ads, Meta)
   │
   ▼
Phase 5: Real AI Marketing Intelligence & Content Studio
   │
   ▼
Phase 6: Reporting Engine, PDF/Excel Exports & Real-Time Alerts
   │
   ▼
Phase 7: End-to-End Testing, Hardening & Production Containerization
```

---

## Detailed Phase Breakdown

### Phase 0: Foundations & Audit [STATUS: COMPLETED]
- [x] Read and decompose 24-page PDF specification (`GrowthPilot_Business_BRDFRD_DRD.pdf`).
- [x] Create comprehensive specification docs in `docs/`.
- [x] Define multi-agent team roles, boundaries, and system prompts.
- [x] Implement initial REST API (`/api/v1`) with 12 modular route groups.
- [x] Implement initial React 18 SPA with 11 distinct navigation views.
- [x] Author comprehensive 27-entity relational schema in `prisma/schema.prisma`.
- [x] Author and execute 19 native unit and HTTP tests (100% passing).
- [x] Author 7-part comprehensive audit suite in `docs/audit/`.

### Phase 1: Database Migration & Persistence [ESTIMATE: 2-3 DAYS]
*Goal: Move from in-memory ephemeral store to live PostgreSQL 16 with Prisma ORM.*
- Setup PostgreSQL 16 container and migration pipeline.
- Apply `prisma/schema.prisma` migrations; generate Prisma client.
- Seed database with realistic multi-tenant data (organizations, workspaces, users, brands, websites, campaigns).
- Refactor all 12 backend controllers to use Prisma transactions and repositories.
- Re-run test suite against live PostgreSQL instance.

### Phase 2: Asynchronous Workers & BullMQ [ESTIMATE: 2-3 DAYS]
*Goal: Decouple compute-heavy jobs from synchronous HTTP request threads.*
- Setup Redis 7 container and BullMQ client connection.
- Implement queue workers:
  - `crawler-queue`: Multi-page web crawling with concurrency control.
  - `sync-queue`: Periodic OAuth provider data harvesting.
  - `export-queue`: Heavy PDF and Excel generation.
  - `social-publish-queue`: Time-triggered social media broadcasts.
- Expose job status endpoints (`GET /api/v1/jobs/:id`) with real progress percentages.

### Phase 3: Deep Crawler Engine & Real SEO Scoring [ESTIMATE: 3-4 DAYS]
*Goal: Replace mock crawler with actual Cheerio/Puppeteer scraping engine.*
- Scraper pipeline: robots.txt compliance, sitemap parsing, HTTP response code capture, SSL certificate check.
- On-page technical analysis: Title/Meta length, H1-H6 hierarchy, canonical tag checks, open graph tags, image alt attributes, broken link detection.
- Core Web Vitals estimator & PageSpeed Insights API integration.
- Dynamic health score calculation algorithm (0-100) and categorized issue generation.

### Phase 4: Provider Integrations & OAuth [ESTIMATE: 4-5 DAYS]
*Goal: Connect to real external marketing and search data APIs.*
- Secure OAuth 2.0 PKCE flow for Google (GSC, GA4, Google Ads) and Meta (Facebook, Instagram).
- AES-256 encrypted credential storage in database for client secrets and refresh tokens.
- Hourly and daily cron sync routines with backoff and rate-limit handling.
- Real SERP tracking integration (e.g. DataForSEO or ValueSERP adapter).

### Phase 5: Real AI Marketing Intelligence & Content Studio [ESTIMATE: 3-4 DAYS]
*Goal: Connect AI Marketing Assistant to production LLM with brand memory.*
- OpenAI / Anthropic / Gemini API client integration with streaming SSE (`text/event-stream`).
- RAG pipeline: Inject workspace-specific brand guidelines, top-performing keywords, and target audience personas into LLM system prompts.
- Interactive Content Editor: Rich text / Markdown editor with inline SEO suggestions and readability scoring.

### Phase 6: Reporting Engine & Real-Time Alerts [ESTIMATE: 2-3 DAYS]
*Goal: Scheduled client-ready reporting and instant event notifications.*
- Headless Chromium PDF report generator using branded CSS print stylesheets.
- Streaming CSV and Excel (.xlsx) export generator for keyword lists, backlinks, and audit logs.
- WebSocket / SSE notification stream for live crawler progress and budget alerts.

### Phase 7: End-to-End Testing & Production Deployment [ESTIMATE: 3-4 DAYS]
*Goal: Production hardening, security scanning, and multi-stage Docker packaging.*
- Comprehensive Playwright E2E test suite covering critical marketing user journeys.
- OWASP Top 10 security audit, CORS lockdown, rate limiting, and input sanitization check.
- Multi-stage Dockerfile for backend and frontend (Nginx reverse proxy).
- Complete CI/CD GitHub Actions workflow with automated test and build verification.
