# GrowthPilot — Phase 6.3 Architecture Review & Implementation Plan
## Competitor Intelligence & Competitive SEO Analysis

**Document Status:** READ-ONLY ARCHITECTURE REVIEW & IMPLEMENTATION BLUEPRINT  
**Audit Timestamp:** 2026-11-13  
**Review Target:** Phase 6.3 — Competitor Intelligence & Competitive SEO Analysis  
**Codebase Base:** GrowthPilot v1.0 (Phase 1–6.2 Complete & Verified)  
**Security Mode:** STRICT READ-ONLY (No code, schema, migration, or database modifications)

---

## 1. Executive Summary

Phase 6.3 establishes the **Competitor Intelligence & Competitive SEO Analysis** engine within GrowthPilot. This subsystem enables growth teams, agencies, and marketing leaders to track rival domains, uncover keyword and content gaps, analyze competitor backlink acquisitions, identify market share shifts, and automatically convert high-impact competitive disparities into actionable, evidence-based recommendations.

### Key Architectural Findings:
1. **Foundation Maturity (Phases 1–6.2 Verified):** GrowthPilot possess a robust multi-tenant foundation: 112 organizations, 34 websites, an internal Cheerio-based technical SEO crawler (20 rules), a verified backlink intelligence engine (Phase 6.1), and an evidence-based recommendation pipeline (Phase 6.2) backed by PostgreSQL 18, Redis BullMQ, and Google Gemini.
2. **Current Competitor Intelligence State (`NOT IMPLEMENTED`):** There are currently **0 competitor-related Prisma models, 0 database tables, 0 backend controllers/services, and 0 frontend UI routes** for competitive analysis. 
3. **Keyword Baseline (`PARTIALLY VERIFIED`):** A `Keyword` model exists in [`backend/prisma/schema.prisma:411`](file:///C:/Users/rishabh/.gemini/antigravity/scratch/growthpilot/backend/prisma/schema.prisma#L411) alongside `KeywordObservation`, but the database contains only 2 target keywords (`kw-01`, `kw-02`) and 0 ranking observations. No competitor association exists on keywords.
4. **External Provider Feasibility & Critical Constraints:**
   - **Google Search Console (GSC):** GSC API explicitly limits query data to the authenticated, verified domain property. **It is technically impossible to obtain competitor rankings or search queries from GSC.**
   - **Google Analytics 4 (GA4):** GA4 Data API provides only first-party telemetry; it contains **zero competitor traffic or behavior data.**
   - **DataForSEO Labs API:** Provides live endpoints for Domain Intersection, Competitor Domain Discovery, Ranked Keywords, and Backlinks Domain Intersection (~$0.01–$0.03/query). An offline deterministic fallback adapter is mandatory when credentials are not configured.
   - **Internal Crawler:** Capable of on-demand competitor page audits (DOM structure, H1-H6, word count, metadata, outlinks, schema markup) using the existing SSRF-guarded crawler.
5. **Deterministic Opportunity Scoring:** Competitive disparities must never be hallucinated or calculated arbitrarily by an LLM. All opportunity prioritization is computed deterministically via a normalized mathematical formula combining ranking distance, search volume, and keyword difficulty, with LLMs reserved strictly for narrative strategy synthesis.

---

## 2. Audit Classification Matrix

| Subsystem / Feature | Current Codebase State | Exact File / Location | Classification |
| :--- | :--- | :--- | :---: |
| **Competitor Database Models** | No models for competitors, competitor keywords, or competitor rankings | `backend/prisma/schema.prisma` | **NOT IMPLEMENTED** |
| **Target Keyword Model** | `Keyword` and `KeywordObservation` exist; only 2 records in DB; 0 observations | `backend/prisma/schema.prisma:411` | **PARTIALLY VERIFIED** |
| **Competitor Tracking API** | No endpoints for adding, listing, or archiving competitor domains | Missing | **NOT IMPLEMENTED** |
| **Keyword Gap Engine** | No service compares user keyword rankings against competitors | Missing | **NOT IMPLEMENTED** |
| **Content Gap Engine** | No service analyzes URL-level content differences | Missing | **NOT IMPLEMENTED** |
| **Backlink Gap Engine** | Phase 6.1 exists for first-party backlinks; no intersection analysis for competitors | Missing | **NOT IMPLEMENTED** |
| **DataForSEO Adapter** | Phase 6.1 has `DataForSeoBacklinkAdapter` for backlinks; Labs/Competitor API missing | `backend/src/services/dataforseo-backlink.adapter.ts` | **PARTIALLY VERIFIED** |
| **Internal Crawler for Competitors**| Crawler exists (`CrawlerService`) with 20 rules and SSRF guard | `backend/src/modules/crawler/` | **VERIFIED (Reusable)** |
| **Recommendation Engine Integration**| Phase 6.2 `recommendation-queue` & `evidence-collector` ready for competitor source | `backend/src/modules/ai/` | **VERIFIED (Reusable)** |
| **Task Creation Pipeline** | Phase 6.2 idempotent task creation via recommendation acceptance | `backend/src/modules/ai/ai.controller.ts:40` | **VERIFIED (Reusable)** |
| **Frontend Competitors Page** | No `/competitors` route; not listed in Sidebar or App router | `frontend/src/App.tsx`, `Sidebar.tsx` | **NOT IMPLEMENTED** |
| **SSRF Guard & Redirects** | Multi-hop redirect check in place; lacks socket-level IP pinning | `backend/src/utils/ssrf.guard.ts` | **VERIFIED (Requires Hardening)** |

---

## 3. Actual Existing Architecture Findings

### 3.1 Backend Architecture
- **Directory Structure:** Modular architecture under `backend/src/modules/` (`ai`, `analytics`, `auth`, `backlinks`, `content`, `crawler`, `keywords`, `organizations`, `paid-media`, `social`, `tasks`, `websites`).
- **Repositories:** Data access layer centralized in `backend/src/repositories/` (`seo.repository.ts`, `backlink.repository.ts`, `recommendation.repository.ts`, `audit.repository.ts`).
- **Security & RBAC:** Express middleware `authenticateToken`, `requireRoles('ADMIN', 'EDITOR', 'VIEWER')`, and tenant-scoping enforced via `req.user.organizationId`.
- **Validation:** Clean Zod schema validation (`validateBody`, `validateQuery`) used across all Phase 6.1 and 6.2 endpoints.

### 3.2 Database Schema (PostgreSQL 18)
- Live database query confirms active tables:
  - `organizations` (112), `websites` (34), `users` (77), `brands` (30).
  - `crawl_runs` (95), `crawl_pages` (174), `seo_issues` (22).
  - `backlinks` (18), `backlink_history` (18).
  - `recommendations` (6), `tasks` (3), `audit_logs` (663).
  - `keywords` (2: "enterprise cloud orchestration", "kubernetes multi-cloud cost"), `keyword_observations` (0).
  - `competitor_*`: 0 tables exist.

### 3.3 Queues and Workers (BullMQ + Redis)
- Existing queues:
  - `crawler-queue`: Crawls websites with depth and concurrency limits.
  - `backlink-queue`: Handles backlink verification and DataForSEO sync.
  - `recommendation-queue`: Generates evidence-based recommendations (Phase 6.2).
- Pattern: Workers instantiate dedicated Redis connections, parse payload, validate tenant ownership, execute business logic, record history/audit logs, and update status.

### 3.4 Frontend Architecture
- React 18 + Vite + TailwindCSS.
- `Sidebar.tsx` organizes navigation into three sections:
  1. `INTELLIGENCE`: SEO, Backlinks, AI Assistant, Paid Media.
  2. `PORTFOLIO & ASSETS`: Websites, Content, Social.
  3. `COLLABORATION & GOVERNANCE`: Tasks, Reports, Audit Logs, Settings.
- Route `/competitors` will naturally fit inside the `INTELLIGENCE` group directly below Backlinks.

---

## 4. Reusable Components & Services

Phase 6.3 can directly leverage several hardened assets from Phases 1–6.2:

1. **`RecommendationRepository` & Recommendation Engine (Phase 6.2):**
   - Competitor opportunities (`COMPETITIVE_GAP`, `KEYWORD_OPPORTUNITY`, `LINK_BUILDING`) can feed directly into `RecommendationRepository.create()` with type `COMPETITOR_GAP` or `KEYWORD_OPPORTUNITY`, structured `evidence`, and atomic deduplication.
2. **`TaskRepository` Workflow:**
   - Any accepted competitor opportunity automatically creates a trackable team `Task` with title, priority, impact hypothesis, and relational linking.
3. **`CrawlerService` & `validateCrawlerUrl` (Phase 2 & Phase 6.1):**
   - The Cheerio-based crawler can fetch competitor HTML pages on demand to extract meta titles, headings, word count, schema markup, and internal outlinks for Content Gap analysis without adding new third-party dependencies.
4. **`DataForSeoBacklinkAdapter` Foundation:**
   - The basic authentication structure, rate limiter, and error-handling pattern in `backend/src/services/dataforseo-backlink.adapter.ts` can be extended into a generalized `DataForSeoClient` supporting both Backlinks and Labs (SERP/Competitor) endpoints.
5. **`AuditRepository.log()`:**
   - Comprehensive audit trails for competitor domain registration, archiving, and analysis execution.

---

## 5. Missing Functionality & Gap Analysis

To deliver a production-ready Phase 6.3, the following capabilities must be designed and constructed:

1. **Competitor Domain Management:**
   - Multi-tenant CRUD to associate up to 5 competitor domains per target website.
   - Validation against self-tracking (a website cannot be its own competitor).
2. **Keyword Gap Analysis Engine:**
   - Intersection logic comparing target website keyword rankings against competitors.
   - Classification into deterministic categories:
     - `MISSING_KEYWORD`: Competitor ranks $\le 20$, user unranked.
     - `COMPETITOR_ADVANTAGE`: Competitor ranks significantly higher (gap $\ge 5$).
     - `RANKING_OPPORTUNITY`: Both rank on Page 2 (positions 11–20), user can easily enter Page 1.
     - `SHARED_KEYWORD`: Both rank on Page 1 (positions 1–10).
     - `USER_ADVANTAGE`: User outranks competitor.
3. **Content Gap & On-Page Comparison Engine:**
   - Side-by-side comparison of user target landing pages vs competitor ranking pages.
   - Compares: Title tag, meta description, H1/H2 distribution, word count, read time, schema types, and internal linking.
4. **Competitor Backlink Intersection:**
   - Identifies domains linking to $\ge 1$ competitor but **not** to the user website ("Link Intersect").
5. **Opportunity Prioritization Formula:**
   - Purely deterministic opportunity scoring algorithm ($0.00$ to $1.00$).
6. **Dedicated Background Queue:**
   - `competitor-analysis-queue` with BullMQ to avoid blocking HTTP threads during multi-domain SERP processing.
7. **Frontend Competitor Dashboard:**
   - Tabbed view (`Overview`, `Keyword Gap`, `Content Gap`, `Backlink Gap`, `Opportunities`) with interactive filters, domain selector, and "Convert to Recommendation" / "Create Task" actions.

---

## 6. Competitor Intelligence Product Design

### 6.1 Domain Tracking Limits & Governance
- **Limits:** Max 5 active competitors per website to manage API costs and crawl load.
- **Normalization:** Enforce lowercase, strip scheme (`https://`), trailing slashes, and `www.` prefixes upon ingestion.
- **Tenant Security:** A competitor domain record is strictly bound to `websiteId` and `organizationId`.

### 6.2 Core Analytical Modules
```
+-----------------------------------------------------------------------------------+
|                            COMPETITOR INTELLIGENCE                                |
+-----------------------------------------------------------------------------------+
|  1. Domain Overview      | Market share, visibility score, ranking distribution    |
|  2. Keyword Gap          | Missing, Shared, Competitor Advantage, User Advantage    |
|  3. Content Gap          | On-page DOM comparison, word count, heading structures  |
|  4. Backlink Gap         | Referring domain intersection (links to rival, not us)  |
|  5. Opportunity Engine   | Deterministic scoring -> Feed into Phase 6.2 Rec Engine |
+-----------------------------------------------------------------------------------+
```

---

## 7. Database Architecture (Proposed Prisma Schema)

The following schema extensions are designed to be strictly non-destructive, using safe relations, foreign keys, cascade rules, and compound indexes:

```prisma
// ==========================================
// PHASE 6.3: COMPETITOR INTELLIGENCE MODELS
// ==========================================

model CompetitorDomain {
  id             String      @id @default(uuid())
  organizationId String      @map("organization_id")
  websiteId      String      @map("website_id")
  domain         String      // Normalized e.g. "competitor.com"
  name           String      // Display label e.g. "Acme Rival"
  status         String      @default("ACTIVE") // ACTIVE, ARCHIVED
  firstTrackedAt DateTime    @default(now()) @map("first_tracked_at")
  lastAnalyzedAt DateTime?   @map("last_analyzed_at")
  metadata       Json        @default("{}")

  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  website        Website      @relation(fields: [websiteId], references: [id], onDelete: Cascade)

  keywords       CompetitorKeywordRanking[]
  contentAudits  CompetitorContentAudit[]
  backlinkGaps   CompetitorBacklinkGap[]
  opportunities  CompetitorOpportunity[]

  @@unique([websiteId, domain])
  @@index([organizationId, websiteId])
  @@index([websiteId, status])
  @@map("competitor_domains")
}

model CompetitorKeywordRanking {
  id                 String           @id @default(uuid())
  competitorDomainId String           @map("competitor_domain_id")
  keyword            String
  searchIntent       String?          @map("search_intent") // INFORMATIONAL, COMMERCIAL, TRANSACTIONAL, NAVIGATIONAL
  searchVolume       Int              @default(0) @map("search_volume")
  keywordDifficulty  Int              @default(0) @map("keyword_difficulty") // 0 - 100
  cpc                Decimal?         @db.Decimal(10, 2)
  competitorRank     Int?             @map("competitor_rank") // 1 - 100 or null if unranked
  competitorUrl      String?          @map("competitor_url")
  userRank           Int?             @map("user_rank") // user's current rank on same keyword
  userUrl            String?          @map("user_url")
  gapCategory        String           @map("gap_category") // MISSING_KEYWORD, COMPETITOR_ADVANTAGE, RANKING_OPPORTUNITY, SHARED_KEYWORD, USER_ADVANTAGE
  observedAt         DateTime         @default(now()) @map("observed_at")

  competitorDomain   CompetitorDomain @relation(fields: [competitorDomainId], references: [id], onDelete: Cascade)

  @@index([competitorDomainId, gapCategory])
  @@index([competitorDomainId, keyword])
  @@map("competitor_keyword_rankings")
}

model CompetitorContentAudit {
  id                 String           @id @default(uuid())
  competitorDomainId String           @map("competitor_domain_id")
  keyword            String
  competitorUrl      String           @map("competitor_url")
  userUrl            String?          @map("user_url")
  competitorTitle    String?          @map("competitor_title")
  competitorMetaDesc String?          @map("competitor_meta_desc")
  competitorWordCount Int             @default(0) @map("competitor_word_count")
  competitorH1Count  Int              @default(0) @map("competitor_h1_count")
  competitorH2Count  Int              @default(0) @map("competitor_h2_count")
  userWordCount      Int?             @map("user_word_count")
  userTitle          String?          @map("user_title")
  comparisonSummary  Json             @default("{}") // Structured breakdown of on-page gaps
  auditedAt          DateTime         @default(now()) @map("audited_at")

  competitorDomain   CompetitorDomain @relation(fields: [competitorDomainId], references: [id], onDelete: Cascade)

  @@index([competitorDomainId, keyword])
  @@map("competitor_content_audits")
}

model CompetitorBacklinkGap {
  id                 String           @id @default(uuid())
  competitorDomainId String           @map("competitor_domain_id")
  referringDomain    String           @map("referring_domain")
  domainAuthority    Int?             @map("domain_authority")
  competitorLinksCount Int            @default(1) @map("competitor_links_count")
  userLinksCount     Int              @default(0) @map("user_links_count")
  targetCompetitorUrl String?         @map("target_competitor_url")
  discoveredAt       DateTime         @default(now()) @map("discovered_at")

  competitorDomain   CompetitorDomain @relation(fields: [competitorDomainId], references: [id], onDelete: Cascade)

  @@unique([competitorDomainId, referringDomain])
  @@index([competitorDomainId, domainAuthority])
  @@map("competitor_backlink_gaps")
}

model CompetitorOpportunity {
  id                 String           @id @default(uuid())
  organizationId     String           @map("organization_id")
  websiteId          String           @map("website_id")
  competitorDomainId String           @map("competitor_domain_id")
  type               String           // KEYWORD_GAP, CONTENT_DEFICIT, BACKLINK_INTERSECT
  title              String
  description        String
  priority           String           // HIGH, MEDIUM, LOW
  opportunityScore   Decimal          @db.Decimal(3, 2) @map("opportunity_score") // 0.00 to 1.00
  evidence           Json             @default("{}")
  suggestedAction    String           @map("suggested_action")
  status             String           @default("OPEN") // OPEN, CONVERTED_TO_RECOMMENDATION, DISMISSED
  recommendationId   String?          @map("recommendation_id")
  createdAt          DateTime         @default(now()) @map("created_at")

  competitorDomain   CompetitorDomain @relation(fields: [competitorDomainId], references: [id], onDelete: Cascade)

  @@index([organizationId, websiteId, status])
  @@index([websiteId, opportunityScore])
  @@map("competitor_opportunities")
}
```

---

## 8. API Architecture

All endpoints are strictly nested under `/api/v1/websites/:websiteId/competitors` and enforce multi-tenant authorization (`req.user.organizationId == website.organizationId`).

### 8.1 Competitor Domain Management Endpoints
- `GET /api/v1/websites/:websiteId/competitors`
  - *Summary:* List all competitor domains tracked for the website.
  - *RBAC:* `ADMIN`, `EDITOR`, `VIEWER`.
- `POST /api/v1/websites/:websiteId/competitors`
  - *Summary:* Add a new competitor domain (max 5 active per website).
  - *Body Schema:* `{ domain: string (valid fqdn), name: string }`
  - *RBAC:* `ADMIN`, `EDITOR`.
- `PATCH /api/v1/websites/:websiteId/competitors/:competitorId`
  - *Summary:* Update name or archive/reactivate competitor (`status: 'ACTIVE' | 'ARCHIVED'`).
  - *RBAC:* `ADMIN`, `EDITOR`.
- `DELETE /api/v1/websites/:websiteId/competitors/:competitorId`
  - *Summary:* Permanently remove competitor domain and cascade delete its ranking data.
  - *RBAC:* `ADMIN`.

### 8.2 Analysis & Gap Endpoints
- `POST /api/v1/websites/:websiteId/competitors/:competitorId/analyze`
  - *Summary:* Enqueue a background analysis job in `competitor-analysis-queue`.
  - *Body Schema:* `{ analysisType: 'FULL' | 'KEYWORD_GAP' | 'BACKLINK_GAP' | 'CONTENT_GAP' }`
  - *Response:* `202 Accepted { jobId: string, status: 'QUEUED' }`
- `GET /api/v1/websites/:websiteId/competitors/:competitorId/keyword-gap`
  - *Summary:* Query keyword rankings with filter by `gapCategory` (`MISSING_KEYWORD`, etc.), pagination, search, and sorting.
- `GET /api/v1/websites/:websiteId/competitors/:competitorId/content-gap`
  - *Summary:* Retrieve on-page content comparison audits for overlapping or target keywords.
- `GET /api/v1/websites/:websiteId/competitors/:competitorId/backlink-gap`
  - *Summary:* Retrieve referring domains linking to the competitor domain but having 0 links to the target website.
- `GET /api/v1/websites/:websiteId/competitors/opportunities`
  - *Summary:* List unified prioritized competitive opportunities across all tracked competitors for the website.
- `POST /api/v1/websites/:websiteId/competitors/opportunities/:opportunityId/convert`
  - *Summary:* Convert a competitive opportunity into a formal Phase 6.2 `Recommendation` in `recommendations` table.

---

## 9. External Provider Feasibility & Pricing Dependencies

### 9.1 Google Search Console (GSC) Limitation
- **Finding:** GSC's `searchanalytics.query` method strictly limits reporting to site properties verified via DNS or HTML tag ownership by the Google Cloud Project OAuth client.
- **Architectural Conclusion:** GSC cannot be used to obtain competitor keyword ranks or SERP positions. Any proposal to use GSC for competitor intelligence is invalid.

### 9.2 Google Analytics 4 (GA4) Limitation
- **Finding:** GA4 collects first-party event streams. It has no external or rival web traffic visibility.
- **Architectural Conclusion:** GA4 cannot provide competitor metrics.

### 9.3 DataForSEO Labs API Feasibility
- **Endpoints Available:**
  1. `POST /v3/dataforseo_labs/google/domain_intersection/live`:
     - Compares up to 20 domains. Returns shared keywords, ranking positions, search volumes, and estimated traffic. Cost: ~$0.02/call.
  2. `POST /v3/dataforseo_labs/google/competitors_domain/live`:
     - Discovers automatic competitors based on SERP overlap. Cost: ~$0.01/call.
  3. `POST /v3/dataforseo_labs/google/ranked_keywords/live`:
     - Returns top 100 ranking keywords for any competitor domain. Cost: ~$0.01/call.
  4. `POST /v3/backlinks/domain_intersection/live`:
     - Returns domains linking to target competitor but not user target. Cost: ~$0.02/call.
- **Offline / Sandbox Strategy:**
  - When `DATAFORSEO_LOGIN` or `DATAFORSEO_PASSWORD` is absent or in test environments, the system must utilize a deterministic adapter (`MockDataForSeoLabsAdapter`) that returns consistent, repeatable keyword sets derived from the target domain's registered industry/keywords.
  - Zero arbitrary numbers: Offline data must be stable and deterministic.

### 9.4 Internal SEO Crawler Feasibility
- **Role:** For on-page Content Gap analysis, the internal Cheerio crawler can inspect the competitor's ranking URL:
  - Fetches page via `fetchWithTimeout`.
  - Parses `<title>`, `<meta name="description">`, `<h1>`, `<h2>`, word count (body text tokenization), and internal/external `<a>` tag counts.
  - Compares these metrics against the user's corresponding page to compute concrete content deficit metrics.

---

## 10. Queue & Worker Architecture (`competitor-analysis-queue`)

To prevent blocking API requests and manage external rate limits, all intensive analysis runs asynchronously:

### 10.1 Queue Definition
- **Queue Name:** `competitor-analysis-queue`
- **Concurrency:** Bounded to 1 per worker instance to respect external rate limits and CPU limits.
- **Redis Connection:** Reuses existing ioredis shared connection factory.
- **Deduplication:** BullMQ `jobId` formatted as:
  `comp_analysis_${websiteId}_${competitorId}_${analysisType}_${YYYYMMDD}`
  Prevents duplicate paid API calls if clicked multiple times on the same calendar day.
- **TTL Caching:** Analysis results are cached in Redis for 48 hours.

### 10.2 Job Lifecycle
```mermaid
sequenceDiagram
    participant UI as Frontend Dashboard
    participant API as Competitor Controller
    participant Q as competitor-analysis-queue
    participant W as Competitor Worker
    participant Ext as DataForSEO / Crawler
    participant DB as PostgreSQL 18
    participant RecQ as recommendation-queue

    UI->>API: POST /websites/:id/competitors/:id/analyze
    API->>API: Validate Tenant & Quota
    API->>Q: addJob(comp_analysis_...)
    API-->>UI: 202 Accepted { jobId }
    Q->>W: Process Job
    W->>Ext: Fetch Domain Intersection & Crawl Content
    W->>W: Classify Gap Categories & Run Scoring Formula
    W->>DB: Upsert CompetitorKeywordRanking & Gaps
    W->>DB: Insert High-Scoring Opportunities
    alt Score >= 0.70
        W->>RecQ: Enqueue Recommendation Generation
    end
    W->>DB: Update lastAnalyzedAt & AuditLog
```

---

## 11. AI and Opportunity Scoring Design

### 11.1 Purely Deterministic Opportunity Formula
Every competitive opportunity must be scored using an immutable mathematical formula before any LLM interaction:

$$\text{OpportunityScore} = w_{\text{gap}} \cdot S_{\text{gap}} + w_{\text{vol}} \cdot S_{\text{vol}} + w_{\text{kd}} \cdot (1 - \frac{\text{KD}}{100})$$

Where:
- $w_{\text{gap}} = 0.45$: Weight of ranking disparity.
  - If user is unranked and competitor is position 1–5: $S_{\text{gap}} = 1.0$
  - If user is unranked and competitor is position 6–20: $S_{\text{gap}} = 0.8$
  - If user is position 11–20 and competitor is position 1–10: $S_{\text{gap}} = 0.9$ (High-value striking distance)
  - If user position $\le$ competitor position: $S_{\text{gap}} = 0.0$
- $w_{\text{vol}} = 0.35$: Weight of monthly search volume.
  - $S_{\text{vol}} = \min(1.0, \frac{\log_{10}(\text{Volume} + 1)}{\log_{10}(50000)})$
- $w_{\text{kd}} = 0.20$: Weight of ease of capture (inversely proportional to Keyword Difficulty $0–100$).
- **Normalized Output:** Clamped strictly to $[0.00, 1.00]$.

### 11.2 LLM Reasoning Role (Gemini 2.5)
The LLM is invoked **only after** deterministic calculations are completed to generate actionable strategic recommendations:
- **Input to LLM:** Exact deterministic evidence payload:
  ```json
  {
    "keyword": "multi-cloud cost management",
    "searchVolume": 4800,
    "difficulty": 42,
    "userRank": null,
    "competitorRank": 3,
    "competitorUrl": "https://rival.io/blog/multi-cloud-cost",
    "competitorWordCount": 2450,
    "userWordCount": 0,
    "calculatedScore": 0.84
  }
  ```
- **LLM Task:** Generate a succinct 2-sentence `impactHypothesis` and a concrete 3-step `suggestedAction` (e.g. create comparison landing page, target specific missing semantic subheadings).
- **Integrity Guarantee:** The LLM cannot modify the score, ranks, difficulty, or volume.

---

## 12. Frontend UX Plan

### 12.1 Navigation & Placement
- Added to `frontend/src/components/Sidebar.tsx` under `INTELLIGENCE`:
  - Route: `/competitors` (Icon: `Target` or `Swords`).
  - Route registered in `frontend/src/App.tsx` within the authenticated layout.

### 12.2 Competitor Dashboard Layout (`CompetitorPage.tsx`)
1. **Header & Context Selector:**
   - Active website switcher.
   - Competitor domain selector tabs / dropdown with "+ Add Competitor" modal (showing $N/5$ limit badge).
   - "Run Full Analysis" button with loading spinner and last analyzed timestamp.
2. **Top Metric Cards:**
   - Total Shared Keywords.
   - Missing Keywords Count.
   - Backlink Gap Count (Referring domains).
   - High-Value Opportunities Count ($\text{Score} \ge 0.70$).
3. **Tabbed Deep Dives:**
   - **Tab 1: Keyword Gap:**
     - Matrix filter: All, Missing Keywords, Striking Distance (11–20), Competitor Advantage, User Advantage.
     - Interactive table: Keyword, Search Intent, Volume, KD, User Rank vs Competitor Rank, Gap Distance, Action ("Convert to Rec").
   - **Tab 2: Content Gap:**
     - Side-by-side URL comparison table: User Page vs Competitor Page (Title, Meta, Word Count diff with red/green delta badges, H1/H2 counts).
   - **Tab 3: Backlink Gap:**
     - Referring domain, Domain Authority badge, Competitor Link Count, User Link Count ($0$), "Find Outreach Target".
   - **Tab 4: Opportunities & Tasks:**
     - Prioritized cards ordered by `opportunityScore`.
     - 1-Click "Convert to Recommendation" (Phase 6.2) or "Create Task" (Phase 1.0).

---

## 13. Security, Tenant Isolation, and Data Protection

1. **Strict Tenant Scoping:**
   - Every read, write, update, and delete query must verify that the target `websiteId` belongs to `req.user.organizationId`:
     ```typescript
     const website = await prisma.website.findFirst({
       where: { id: websiteId, organizationId: req.user.organizationId }
     });
     if (!website) throw new AppError('Website not found', 404);
     ```
2. **Cascading Tenant Constraint in Queries:**
   - When retrieving competitor rankings or opportunities, queries join `competitorDomain.website` and constrain `organizationId`.
3. **RBAC Guardrails:**
   - `VIEWER`: Read-only access to gap data and opportunities.
   - `EDITOR`: Add/archive competitors, trigger analysis, convert opportunities.
   - `ADMIN`: Delete competitor domains and purge historical data.
4. **Input Sanitization & Self-Comparison Prevention:**
   - Domain input validated via regex: `^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$`.
   - Rejection if `competitorDomain === website.domain` (prevents self-tracking loop).

---

## 14. SSRF Security Backlog & Remediation Analysis

### 14.1 Phase 6.1 State & Existing Defenses
In Phase 6.1, `validateCrawlerUrl` in `backend/src/utils/ssrf.guard.ts` was deployed to validate outbound HTTP requests:
- Enforces HTTP/HTTPS protocol.
- Resolves hostname to IP via `dns.lookup()`.
- Verifies IP against comprehensive private/reserved/internal IPv4/IPv6 blocks (RFC 1918, RFC 3927, loopback, link-local, AWS/GCP metadata `169.254.169.254`).
- Redirect loop in `backlink.worker.ts` handles max 5 hops with SSRF checks on each `Location` header.

### 14.2 The Remaining DNS Rebinding Gap
- **Vulnerability Mechanism:** Node.js native `fetch` uses the system resolver. If an attacker controls a DNS server that returns a public IP during the preflight `validateCrawlerUrl(url)` check and immediately returns `127.0.0.1` or `169.254.169.254` during the subsequent `fetch(url)` execution (Time-of-Check to Time-of-Use / TOCTOU), the request reaches internal infrastructure.
- **Phase 6.3 Remediation Recommendation:**
  - Introduce **Socket-Level IP Pinning** for all outbound crawler requests.
  - Implement a custom Undici `Dispatcher` (or `http.Agent.createConnection`) that pins the TCP connection directly to the preflight-resolved safe IP address, eliminating DNS re-resolution entirely.

---

## 15. Testing Strategy

A comprehensive test suite must accompany the Phase 6.3 implementation:

1. **Multi-Tenant Isolation Tests (`phase6_3_tenant.test.ts`):**
   - Org B attempts to read Org A's competitor list $\to$ 404 Not Found.
   - Org B attempts to trigger analysis on Org A's competitor $\to$ 404 Not Found.
   - Org B attempts to convert Org A's opportunity $\to$ 404 Not Found.
2. **Deterministic Opportunity Scoring Tests (`phase6_3_scoring.test.ts`):**
   - Verify mathematical output across all edge cases (Volume = 0, KD = 100, unranked vs top 3, striking distance 12 vs 4).
   - Ensure output is strictly bounded to $[0.00, 1.00]$ without float drift.
3. **Queue & Job Idempotency Tests (`phase6_3_queue.test.ts`):**
   - Verify duplicate job submissions for the same website/competitor on the same day are deduplicated.
4. **DataForSEO Adapter Fallback Tests (`phase6_3_adapter.test.ts`):**
   - Verify clean offline fallback when API credentials are unset.
   - Verify graceful handling of API rate limits (429) and upstream server errors (500).
5. **SSRF Hardening Tests:**
   - Attempt competitor crawl against `http://169.254.169.254`, `http://localhost:4000`, `http://[::1]`, and redirecting URLs $\to$ blocked.

---

## 16. Subphase Implementation Roadmap

To maintain engineering discipline and prevent regression, Phase 6.3 is structured into 6 sequential subphases:

```
[6.3.1 Database & Migrations]
            |
            v
[6.3.2 Competitor Domain Management & Multi-Tenant APIs]
            |
            v
[6.3.3 External Adapter & Deterministic Gap Engines]
            |
            v
[6.3.4 Queue, Worker & Opportunity Pipeline]
            |
            v
[6.3.5 Frontend Competitor Intelligence UI]
            |
            v
[6.3.6 End-to-End Integration, SSRF Hardening & Verification]
```

### Subphase Details:
- **Phase 6.3.1: Database Schema & Migration:**
  - Create non-destructive Prisma schema additions: `CompetitorDomain`, `CompetitorKeywordRanking`, `CompetitorContentAudit`, `CompetitorBacklinkGap`, `CompetitorOpportunity`.
  - Apply PostgreSQL migration with compound indexes.
- **Phase 6.3.2: Domain Management API & Repositories:**
  - Build `CompetitorRepository` with strict tenant scoping.
  - Implement `/api/v1/websites/:websiteId/competitors` CRUD endpoints with Zod validation.
- **Phase 6.3.3: Gap Analysis Engines & Adapters:**
  - Develop `CompetitorGapService` implementing Keyword Gap, Content Gap (via Cheerio crawler), and Backlink Gap intersection algorithms.
  - Implement `DataForSeoLabsAdapter` with live API and deterministic fallback.
- **Phase 6.3.4: Background Worker & Recommendation Integration:**
  - Register `competitor-analysis-queue` in BullMQ.
  - Connect high-scoring opportunities to Phase 6.2 `recommendation-queue` and Phase 1.0 `Task` engine.
- **Phase 6.3.5: Frontend Competitor Dashboard:**
  - Implement `/competitors` page with Overview, Keyword Gap, Content Gap, Backlink Gap, and Opportunities tabs.
  - Update `Sidebar.tsx` and register route in `App.tsx`.
- **Phase 6.3.6: Test Suite, SSRF Hardening & Audit Verification:**
  - Execute full regression test suite (134 existing + 20 new Phase 6.3 tests).
  - Deploy socket-level IP pinning in crawler dispatcher.

---

## 17. Dependencies, Risks, and Mitigations

| Risk / Dependency | Impact | Mitigation Strategy |
| :--- | :---: | :--- |
| **DataForSEO API Costs & Quota** | High API costs if users trigger repeated manual crawls | Enforce 48-hour Redis caching, daily job deduplication IDs, and max 5 competitors per site. |
| **GSC / GA4 Misconceptions** | User expects competitor data from Google Search Console | Clearly communicate architectural boundaries: GSC/GA4 are first-party only; third-party SERP data requires DataForSEO or SERP scraping. |
| **Competitor Anti-Bot / Cloudflare Blocking** | Crawler fails to scrape competitor landing pages | Treat on-page crawl failure gracefully: report fallback metadata from SERP snippet; do not fail the entire keyword gap job. |
| **Cross-Tenant Data Leakage** | Severe security violation | Enforce `organizationId` directly in database joins and repository query filters. |
| **DNS Rebinding SSRF on Competitor Crawl** | Unauthorized access to cloud metadata | Implement Undici custom dispatcher with socket-level IP pinning to the preflight-verified IP. |

---

## 18. Final Recommended Implementation Sequence

When authorized to begin Phase 6.3 implementation, the developer should execute the work in this exact sequence:

1. **Step 1:** Author and apply Prisma migration for the 5 competitor models with compound indexes and foreign keys.
2. **Step 2:** Create `backend/src/repositories/competitor.repository.ts` ensuring all queries enforce `website.organizationId === req.user.organizationId`.
3. **Step 3:** Implement `backend/src/modules/competitors/competitor.controller.ts` and wire routes in `backend/src/index.ts`.
4. **Step 4:** Construct `backend/src/services/dataforseo-labs.adapter.ts` with live API calls and deterministic offline fallback.
5. **Step 5:** Create `backend/src/services/competitor-gap.service.ts` containing the deterministic opportunity scoring formula.
6. **Step 6:** Register `competitor-analysis-queue` and build `backend/src/workers/competitor.worker.ts`.
7. **Step 7:** Connect high-priority opportunities to Phase 6.2 `RecommendationRepository`.
8. **Step 8:** Build frontend components (`CompetitorPage.tsx`, `KeywordGapTable.tsx`, `ContentGapTable.tsx`, `BacklinkGapTable.tsx`) and add route to `Sidebar.tsx` and `App.tsx`.
9. **Step 9:** Harden SSRF guard with socket-level IP pinning.
10. **Step 10:** Run complete test suite and deliver independent verification report.
