# GrowthPilot — Remaining Work Backlog

**Audit Date:** 2026-11-12  
**Status:** Approved Prioritized Backlog for Post-Audit Sprints  
**Traceability Reference:** `GrowthPilot_Business_BRDFRD_DRD.pdf`

---

## Priority Scale
- **P0 (Critical / Blocker):** Foundational integrity, real database persistence, and security hardening required before any production staging.
- **P1 (High):** Core differentiator modules, crawler engine, OAuth integrations, and BullMQ worker queue.
- **P2 (Medium):** Advanced analytics (GA4, Google Ads, GSC sync), AI model integration, export generators.
- **P3 (Low / Polish):** White-label theming, webhook customization, advanced filtering, and micro-interactions.

---

## 1. Backlog Items by Module

| Task ID | Module | Title | Priority | Assignee | Dependencies | Deliverables & Acceptance Criteria |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| **DB-01** | Database | PostgreSQL Docker & Prisma Migration | **P0** | Database Engineer | None | Spin up PostgreSQL 16 container, execute `prisma migrate dev --name init`, seed production mock baseline with 10k keywords. |
| **DB-02** | Database | Replace In-Memory Store with Prisma Repositories | **P0** | Backend Developer | DB-01 | Refactor all 12 controllers to use Prisma client instead of `store.ts`. Ensure 100% test pass on native tests. |
| **SEC-01** | Security | Refresh Token Rotation & Redis Session Store | **P0** | Security Engineer | DB-01 | Issue httpOnly refresh tokens in cookies; maintain revoked token blacklist in Redis; add sliding session expiration. |
| **SEC-02** | Security | Fine-Grained RBAC / ABAC Permissions Engine | **P0** | Backend Developer | DB-02 | Add middleware checking granular permission bits (`campaigns:create`, `content:publish`, etc.) across all CRUD endpoints. |
| **WRK-01** | Queue | BullMQ + Redis Job Queue Subsystem | **P1** | Backend Developer | DB-01 | Initialize Redis connection, configure BullMQ queues (`crawler-queue`, `sync-queue`, `export-queue`, `social-publish-queue`). |
| **SEO-01** | SEO Crawler | Real Asynchronous Web Scraper Engine | **P1** | Backend Developer | WRK-01 | Implement Cheerio / Puppeteer crawler worker supporting robots.txt parsing, canonical resolution, response code tracking, and depth limits. |
| **SEO-02** | SEO Engine | Algorithmic Health Score & Issue Categorizer | **P1** | Backend Developer | SEO-01 | Calculate real technical, mobile, and content scores based on crawl results; categorize issues by Severity (High/Med/Low). |
| **INT-01** | Integrations | Google OAuth 2.0 Flow (GSC & GA4) | **P1** | Integration Engineer | SEC-01 | Secure OAuth dance with encrypted token storage (`access_token`, `refresh_token`), scopes for GSC and GA4 APIs. |
| **INT-02** | Integrations | Google Search Console Real Data Pull Worker | **P1** | Integration Engineer | INT-01, WRK-01 | Background cron worker syncing daily impressions, clicks, CTR, and SERP positions for verified domain properties. |
| **INT-03** | Integrations | Meta & LinkedIn Graph API Connectors | **P2** | Integration Engineer | INT-01 | OAuth token exchange, page permission verification, and automated post publisher worker for Facebook/LinkedIn. |
| **AI-01** | AI Assistant | Real LLM Provider Integration (Gemini / Anthropic) | **P2** | Backend Developer | DB-02 | Streamed SSE endpoint (`POST /ai/chat/stream`), context injection for current brand/campaign, SEO prompt templates. |
| **CONT-01**| Content | Markdown & Rich Text Collaborative Editor | **P2** | Frontend Developer | DB-02 | Tiptap / ProseMirror rich text editor with real-time SEO scoring panel, read time estimate, and revision history. |
| **REP-01** | Reporting | Headless PDF/Excel Report Generation | **P2** | Backend Developer | WRK-01 | Puppeteer-based PDF executive summary generator and Excel/CSV multi-tab export worker. |
| **UI-01**  | Frontend | Live WebSocket Alerts & Toast Notification Feed | **P2** | Frontend Developer | WRK-01 | Socket.io or SSE client connection for real-time crawler progress bars and instant mention notifications. |
| **TEST-01**| QA | Playwright End-to-End Test Suite | **P2** | QA Engineer | UI-01, DB-02 | 10 end-to-end user journeys automated in headless Chromium with CI reporting. |
| **OPS-01** | DevOps | Production Multi-Stage Dockerfile & Compose | **P2** | DevOps Engineer | DB-01 | Multi-stage Docker build for frontend (Nginx) and backend (Node alpine), Docker Compose for full local stack. |

---

## 2. Definition of Done (DoD) for Backlog Execution

A backlog task is marked **DONE** only when:
1. All written code passes TypeScript strict checks (`tsc --noEmit`) with 0 errors.
2. Unit tests and integration tests covering the new functionality pass with >= 85% branch coverage.
3. Database changes are versioned via reproducible Prisma migration files.
4. OpenAPI 3.0 / Swagger documentation is updated for all new or modified endpoints.
5. Frontend components have dedicated loading, empty, and error fallback states.
6. QA audit and security scan confirm zero high/critical vulnerabilities.
