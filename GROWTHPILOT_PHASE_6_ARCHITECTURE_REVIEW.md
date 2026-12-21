# GrowthPilot — Phase 6 Comprehensive Architecture Review & Implementation Planning
**Backlink Intelligence, AI Recommendation Engine & Competitor Intelligence**

**Document Version:** 1.0.0  
**Verification Date:** November 13, 2026  
**Auditor / Architect:** Antigravity Principal Systems Architect & Senior Security Auditor  
**Status:** STRICT READ-ONLY ARCHITECTURE REVIEW & PLANNING (No Code Modified)

---

## Executive Summary

Phase 6 of GrowthPilot represents the intelligence expansion phase, evolving the platform from content production and social distribution into a closed-loop digital marketing intelligence engine. This document provides a rigorous, read-only architectural inspection of the existing codebase (Phases 1–5), maps all reusable foundations, identifies structural deficiencies and security risks, and presents an end-to-end implementation blueprint for Phase 6.

### Key Audit Findings

1. **Backlink Foundation (`PARTIALLY VERIFIED / UI-ONLY`):**
   - The PostgreSQL database has a basic `Backlink` and `OutreachProspect` schema (`prisma/schema.prisma:316-352`).
   - `backlinks.controller.ts` supports basic CSV ingestion (`POST /api/v1/backlinks/import`) and retrieval (`GET /api/v1/websites/:id/backlinks`).
   - **Critical Gap:** The existing GET endpoint completely lacks tenant boundary validation (`SeoRepository.getBacklinks` queries by `websiteId` only, bypassing `organizationId`).
   - **Data Origin Gap:** There is **no automated backlink crawler or discovery mechanism**. All existing backlink records depend on manual CSV imports. Claiming that an internal web crawler can replace a global backlink index (such as Ahrefs, Semrush, or DataForSEO) is technically impossible due to the petabyte-scale web graph required.
   - **Feature Gaps:** Lost vs. gained backlink tracking, anchor text distribution calculations, domain authority scoring, and automated HTTP link presence verification are currently missing.

2. **AI Recommendation System (`UI-ONLY / STATIC SEED`):**
   - `model Recommendation` exists in Prisma (`schema.prisma:808-827`) and `ai.controller.ts` exposes `GET /api/v1/ai/recommendations` and `POST /api/v1/ai/recommendations/:id/decision`.
   - **Critical Gap:** There is **no recommendation generation engine**. Recommendations are static seed records or manually inserted database rows.
   - `AiContentService` has live Google Gemini integration for content drafting (`gemini-3.5-flash-lite`), but it has not been wired into any multi-source analytics aggregation pipeline.
   - The UI (`AiAssistantPage.tsx`) has decision buttons (`ACCEPT` -> creates a `Task`, `DISMISS`), but does not display rich supporting source evidence, confidence bounds, or data provenance.

3. **Competitor Intelligence (`NOT IMPLEMENTED`):**
   - No models exist in `schema.prisma`.
   - No endpoints exist in `backend/src/`.
   - No views exist in `frontend/src/`.
   - Competitor keyword gap, content overlap, and backlink comparisons require dedicated data models, public crawler boundary enforcement, and integration with third-party SERP/backlink APIs.

---

## 1. Inventory & Traceability of Existing Architecture

| Subsystem / Feature | Source File Path & Key Functions | Status | Verification Evidence & Runtime State |
| :--- | :--- | :--- | :--- |
| **Authentication & RBAC** | `backend/src/modules/auth/auth.controller.ts`<br>`backend/src/common/middleware/auth.ts`<br>`backend/src/common/middleware/rbac.ts` | **VERIFIED** | JWT access tokens in memory, HttpOnly cookies for rotation (`POST /auth/refresh`). Strict RBAC (`requireRoles`). Multi-tenant isolation guarded by `req.user.organizationId`. |
| **Database & Multi-Tenancy** | `backend/prisma/schema.prisma`<br>`backend/src/config/database.ts` | **VERIFIED** | PostgreSQL 18 with 28 models. All core entities (`Website`, `ContentItem`, `SocialAccount`, `Campaign`, `Task`, `Recommendation`) scoped by `organizationId`. |
| **Redis & BullMQ Queues** | `backend/src/queues/index.ts`<br>`backend/src/workers/index.ts` | **VERIFIED** | 5 active queues: `crawler-queue`, `sync-queue`, `export-queue`, `social-publish-queue`, `content-publish-queue`. 6 background workers running concurrently under Memurai Redis 7.2.5. |
| **SEO Crawler Engine** | `backend/src/modules/crawler/engine/index.ts`<br>`backend/src/modules/crawler/engine/rules.engine.ts`<br>`backend/src/modules/crawler/engine/ssrf.guard.ts` | **VERIFIED** | BFS crawl frontier with `maxDepth` and `pageCap`. Strict DNS pre-resolution SSRF guard. 20 technical SEO rules evaluating status codes, titles, canonicals, H1s, robots conflicts, and link health. |
| **Google Search Console & GA4** | `backend/src/modules/analytics/analytics.controller.ts` | **PARTIALLY VERIFIED** | Aggregates `prisma.analyticsDaily` where `source IN ('GSC', 'GA4')`. Fallback realistic mock time series generated if database facts are absent. OAuth auto-sync scheduled for background workers. |
| **Google Ads Analytics** | `backend/src/modules/analytics/analytics.controller.ts`<br>`frontend/src/pages/PaidMediaPage.tsx` | **VERIFIED** | Strict **Reporting-Only Mode** (Rule-06). Read-only aggregation of `AdDailyMetric`. Zero write/bid routes implemented. |
| **Content Studio & Workflows** | `backend/src/modules/content/content.controller.ts`<br>`backend/src/modules/content/workflow.engine.ts`<br>`backend/src/repositories/content.repository.ts` | **VERIFIED** | Atomic OCC versioning (`ContentRepository.update`). Strict FSM workflow (`DRAFT` -> `IN_REVIEW` -> `APPROVED` -> `SCHEDULED` -> `PUBLISHED`). Anti-self-approval rule enforced. |
| **Social Media Suite (Phase 5)** | `backend/src/modules/social/social.controller.ts`<br>`backend/src/services/crypto-vault.service.ts`<br>`backend/src/services/social-oauth.service.ts`<br>`backend/src/services/social-media.service.ts` | **VERIFIED** | AES-256-GCM `CryptoVault`. OAuth PKCE state verification via Redis TTL. Platform payload validation (Twitter 280-char limit, Instagram media rules). Multi-target publishing queue. |
| **AI Content Service** | `backend/src/modules/content/ai-content.service.ts`<br>`backend/src/modules/ai/ai.controller.ts` | **VERIFIED** | Live Google Gemini integration (`gemini-3.5-flash-lite` with fallback to `gemini-3.5-flash`). API keys stored in `backend/.env` with strict error redaction. Draft-only outputs. |
| **Backlink Management** | `backend/src/modules/backlinks/backlinks.controller.ts`<br>`frontend/src/pages/BacklinksPage.tsx` | **PARTIALLY VERIFIED / UI-ONLY** | CSV parser creates records in `Backlink` table. `GET /websites/:id/backlinks` returns data. **Tenant boundary check missing on GET**. No live discovery or crawler verification. |
| **AI Recommendations** | `backend/src/modules/ai/ai.controller.ts`<br>`frontend/src/pages/AiAssistantPage.tsx` | **UI-ONLY** | `GET /api/v1/ai/recommendations` reads static table. `POST /decision` updates status to `ACCEPTED`/`DISMISSED` and creates task. **No background generation or synthesis engine exists**. |
| **Competitor Intelligence** | N/A | **NOT IMPLEMENTED** | Zero models, zero API routes, zero UI components. |

---

## 2. Backlink Intelligence Architecture & Design

### 2.1 Reality Check: Discovery & Ingestion Constraints
A fundamental architectural truth of digital marketing systems is that **an internal website crawler cannot discover external incoming backlinks**.
- An internal crawler only crawls URLs *outward* from a known seed domain.
- To know that `https://techcrunch.com/article` links to `https://acmecloud.io/pricing`, a system must either:
  1. Crawl the entire public World Wide Web (billions of pages daily), which requires petabyte infrastructure costing millions annually; OR
  2. Integrate with a licensed commercial backlink graph provider (e.g., DataForSEO, Ahrefs, Semrush, Moz); OR
  3. Ingest backlink exports via user CSV upload; OR
  4. Query the Google Search Console Links report via BigQuery bulk exports (GSC Webmasters API does not expose incoming backlinks via standard REST endpoints).

**Architecture Decision (AD-BL-01):**
GrowthPilot Phase 6 must establish a **Hybrid Backlink Ingestion Pipeline**:
1. **Primary Enterprise Provider Adapter:** DataForSEO Backlinks API (or mock adapter when unconfigured).
2. **Deterministic CSV Ingestion Engine:** Multi-column mapper supporting exports from Ahrefs, Semrush, Moz, and Google Search Console.
3. **Internal Verification Worker (Lightweight Crawler):** Given a list of known backlink source URLs, GrowthPilot's internal HTTP crawler visits the source page to verify whether the link is currently present, check its anchor text, extract link attributes (`rel="nofollow"`, `sponsored`, `ugc`), detect HTTP status (200, 301, 404), and flag lost links.

### 2.2 Referring Domain & Anchor Text Analysis
The Backlink service will aggregate inbound links into two distinct analytical projections:
1. **Referring Domain Aggregation (`ReferringDomainSummary`):**
   - Distinct root domains linking to the target website.
   - Total active links per domain.
   - Follow vs. Nofollow ratio per domain.
   - First seen date and last seen date.
   - Domain Quality Score estimate (heuristic based on domain TLD, age, SSL, and linking diversity).
2. **Anchor Text Clustering:**
   - Categorization into: `Branded` (matches website brand name/domain), `Exact Match` (matches targeted primary keywords), `Partial Match`, `Generic` ("click here", "website", "read more"), and `Image/Empty`.
   - Over-optimization warning: Alerts if exact match anchor text exceeds 20% of total inbound profile (classic Google Penguin penalty trigger).

### 2.3 New vs. Lost Backlink Monitoring
- **Snapshot Differencing:** When backlink sync or verification runs, records are compared against the previous crawl run.
- **State Transition Machine:**
  - `ACTIVE`: Link confirmed present on source HTML with 200 OK.
  - `LOST`: Source page returns 404, or link href is removed from source DOM.
  - `REDIRECTED`: Source page or target link returns 301/302.
  - `REL_CHANGED`: Link transitioned from `dofollow` to `nofollow`/`sponsored`.
- **Event Audit Log:** Every transition records a `BacklinkHistory` event for historical trend charts.

### 2.4 Ethical & Safe Backlink Governance (FR-BL-08 Compliance)
In strict compliance with **FR-BL-08**, GrowthPilot **must never generate programmatic disavow files or automatically mark links as toxic without human review**.
- Heuristic spam signals will be flagged as **Informational Risk Factors** only:
  1. High-velocity link spikes (>500 links from a single domain in 24h).
  2. Foreign language TLDs with zero semantic overlap with website locale.
  3. Sitewide footer links (>1,000 links with identical anchor text from one host).
  4. Known spam TLDs (.xyz, .top, .buzz, .click, .loan).
- The UI will present these as `Review Recommendations`, requiring an SEO Specialist to inspect and manually mark them for outreach or manual disavowal.

---

## 3. Evidence-Based AI Recommendation Engine

### 3.1 Multi-Source Evidence Synthesis Pipeline

The recommendation engine must never act as an ungrounded LLM. It must follow an **Evidence -> Evaluation -> Synthesis -> Human Approval** pipeline:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       GROWTHPILOT DATA GROUNDING REPOSITORY                  │
├─────────────────┬──────────────────┬─────────────────┬──────────────────────┤
│ Technical SEO   │ Google Search    │ Google          │ Backlink Profile     │
│ Crawler Issues  │ Console Trends   │ Analytics 4     │ & Referring Domains  │
│ (20 Rules)      │ (Clicks, Pos)    │ (Bounce, Conv)  │ (Lost links, 404s)   │
└────────┬────────┴────────┬─────────┴────────┬────────┴──────────┬───────────┘
         │                 │                  │                   │
         └─────────────────┼──────────────────┼───────────────────┘
                           ▼                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                 DETERMINISTIC RULE-BASED HEURISTIC AUDITOR                  │
│                                                                             │
│ • Detect High-Traffic Pages targeting 404 Backlinks                         │
│ • Detect High-Impression / Low-CTR Keywords (Positions 4–10)               │
│ • Detect High-Traffic Pages with Slow TTFB (>1.5s) or Missing H1            │
│ • Detect Content Items in DRAFT older than 30 days                          │
│ • Detect Lost Backlinks from High-Authority Referring Domains               │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │ Structured Context Payload
                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                 LLM STRATEGIC REASONING (Google Gemini 3.5)                 │
│                                                                             │
│ • Formulate actionable Title & Step-by-Step Suggested Action                │
│ • Calculate Quantified Impact Hypothesis (e.g. "+15% CTR", "Recover 800 cl")│
│ • Assign Effort (LOW / MEDIUM / HIGH) & Confidence Score (0.00 - 1.00)     │
│ • Explicitly List Data Provenance & Source Metrics                         │
│ • Explicitly List Missing Data & Assumptions                                │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│              GOVERNED RECOMMENDATION STORE (PostgreSQL Table)               │
│                                                                             │
│ Status: PENDING ──► User Action: ACCEPT (Creates Task) | DISMISS            │
│ Rule-07: Human Review Mandatory • Zero Autonomous Writes or Publishing      │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Canonical Recommendation Structure
Every generated recommendation must conform to a strict TypeScript schema and database record:

```typescript
export interface EvidenceBasedRecommendation {
  id: string;
  organizationId: string;
  websiteId: string;
  title: string;
  type: 'SEO_REMEDIATION' | 'CONTENT_EXPANSION' | 'BACKLINK_RECOVERY' | 'CTR_OPTIMIZATION' | 'COMPETITOR_GAP';
  impactHypothesis: string;   // e.g., "Reclaiming 3 lost high-authority backlinks could recover ~450 monthly organic sessions."
  effort: 'LOW' | 'MEDIUM' | 'HIGH';
  confidence: number;         // 0.00 to 1.00 based on data completeness
  suggestedAction: string;    // Actionable, concrete implementation steps
  affectedEntity: {
    type: 'PAGE' | 'KEYWORD' | 'BACKLINK' | 'CONTENT_ITEM';
    identifier: string;       // URL, keyword string, or entity ID
  };
  evidenceData: {
    sources: Array<'CRAWLER' | 'GSC' | 'GA4' | 'BACKLINK_INDEX' | 'COMPETITOR'>;
    metrics: Record<string, number | string>; // e.g., { clicks: 1240, impressions: 45000, currentCtr: 0.027, targetUrlStatus: 404 }
    timestamp: string;
  };
  limitations: string[];      // e.g., ["GSC data has 48h reporting lag", "Backlink authority score is estimated"]
  status: 'PENDING' | 'ACCEPTED' | 'DISMISSED';
}
```

---

## 4. Competitor Intelligence Architecture

### 4.1 Scope & Ethical Boundaries
Competitor intelligence provides market context by evaluating how rival domains rank for overlapping keywords and where their backlink advantages lie.
- **Allowed Data Collection:**
  1. Publicly accessible sitemaps (`/sitemap.xml`) and robots.txt.
  2. Public HTTP on-page metadata (titles, headers, word count) via GrowthPilot's rate-limited crawler.
  3. Licensed SERP rank tracking (DataForSEO SERP API or Google Custom Search API).
  4. Licensed backlink graph queries.
- **Strictly Prohibited Actions:**
  - Scraping competitor private areas or bypassing authentication/login gates.
  - Violating robots.txt disallow directives on competitor domains.
  - Aggressive unthrottled crawling that could degrade competitor server performance.

### 4.2 Analysis Engines
1. **Keyword Gap Engine:**
   - Compares keywords where Competitor Domain ranks in Top 20 but Primary Website ranks >50 or not at all.
   - Calculates **Opportunity Score**: $\text{Search Volume} \times (1 - \text{Current Rank} / 100) \times \text{CPC Weight}$.
2. **Content Gap Engine:**
   - Inspects competitor sitemaps for topical subdirectories absent from the primary site (e.g., `/solutions/enterprise`, `/compare/`).
   - Feeds directly into Content Studio's AI Content Brief generator as proposed new article topics.
3. **Backlink Intersection Analysis:**
   - Identifies domains linking to 2 or more competitors, but NOT linking to the user's website (classic "Link Intersect" outreach list).
   - Generates prospective records in `outreach_prospects` table.

---

## 5. Database Schema & Architecture Design

To support Phase 6 while maintaining strict multi-tenant isolation, backward compatibility with Phase 1–5, and zero downtime migrations, the following extensions are proposed for `prisma/schema.prisma`:

```prisma
// ============================================================================
// PHASE 6 EXTENSIONS: BACKLINK INTELLIGENCE & COMPETITOR INTELLIGENCE
// ============================================================================

enum BacklinkStatus {
  ACTIVE
  LOST
  REDIRECTED
  UNKNOWN
}

enum LinkAttribute {
  DOFALLOW
  NOFOLLOW
  SPONSORED
  UGC
}

enum CompetitorRelationship {
  DIRECT
  INDIRECT
  ASPIRATIONAL
}

// 1. Enhanced Backlink Model (Extends existing Backlink model)
model Backlink {
  id               String          @id @default(uuid())
  organizationId   String          @map("organization_id")
  websiteId        String          @map("website_id")
  sourceUrl        String          @map("source_url")
  sourceDomain     String          @map("source_domain")
  targetUrl        String          @map("target_url")
  anchorText       String?         @map("anchor_text")
  anchorCategory   String?         @default("GENERIC") @map("anchor_category") // BRANDED, EXACT_MATCH, PARTIAL_MATCH, GENERIC
  attributes       String[]        @default(["dofollow"])
  relAttribute     String          @default("dofollow") @map("rel_attribute") // Canonical rel string
  httpStatus       Int             @default(200) @map("http_status")
  domainQualityScore Int?          @map("domain_quality_score") // 0-100 heuristic
  isToxicWarning   Boolean         @default(false) @map("is_toxic_warning")
  toxicSignals     String[]        @default([]) @map("toxic_signals")
  provider         String          @default("CSV_IMPORT") // CSV_IMPORT, DATAFORSEO, MANUAL_CRAWL
  status           String          @default("ACTIVE") // ACTIVE, LOST, REDIRECTED, UNKNOWN
  firstSeenAt      DateTime        @default(now()) @map("first_seen_at")
  lastSeenAt       DateTime        @default(now()) @map("last_seen_at")
  lastVerifiedAt   DateTime?       @map("last_verified_at")
  createdAt        DateTime        @default(now()) @map("created_at")
  updatedAt        DateTime        @updatedAt @map("updated_at")

  organization     Organization    @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  website          Website         @relation(fields: [websiteId], references: [id], onDelete: Cascade)
  history          BacklinkHistory[]

  @@index([organizationId, websiteId, status])
  @@index([websiteId, sourceDomain])
  @@index([targetUrl])
  @@unique([websiteId, sourceUrl, targetUrl])
  @@map("backlinks")
}

// 2. Historical Backlink State Transitions
model BacklinkHistory {
  id             String    @id @default(uuid())
  backlinkId     String    @map("backlink_id")
  previousStatus String    @map("previous_status")
  newStatus      String    @map("new_status")
  httpStatus     Int?      @map("http_status")
  reason         String?
  recordedAt     DateTime  @default(now()) @map("recorded_at")

  backlink       Backlink  @relation(fields: [backlinkId], references: [id], onDelete: Cascade)

  @@index([backlinkId, recordedAt])
  @@map("backlink_history")
}

// 3. Competitor Profiles
model CompetitorDomain {
  id             String                 @id @default(uuid())
  organizationId String                 @map("organization_id")
  websiteId      String                 @map("website_id") // Primary website benchmarked against
  domain         String
  name           String
  relationship   String                 @default("DIRECT") // DIRECT, INDIRECT, ASPIRATIONAL
  isActive       Boolean                @default(true) @map("is_active")
  estimatedTraffic Int?                 @map("estimated_traffic")
  domainAuthority Int?                  @map("domain_authority")
  lastCrawledAt  DateTime?              @map("last_crawled_at")
  createdAt      DateTime               @default(now()) @map("created_at")
  updatedAt      DateTime               @updatedAt @map("updated_at")

  organization   Organization           @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  website        Website                @relation(fields: [websiteId], references: [id], onDelete: Cascade)
  rankings       CompetitorKeywordRank[]
  backlinks      CompetitorBacklink[]

  @@unique([organizationId, websiteId, domain])
  @@map("competitor_domains")
}

// 4. Competitor Keyword Overlaps
model CompetitorKeywordRank {
  id                 String           @id @default(uuid())
  competitorDomainId String           @map("competitor_domain_id")
  keyword            String
  rank               Int
  url                String?
  searchVolume       Int?             @map("search_volume")
  difficulty         Int?             // 0-100
  recordedAt         DateTime         @default(now()) @map("recorded_at")

  competitor         CompetitorDomain @relation(fields: [competitorDomainId], references: [id], onDelete: Cascade)

  @@index([competitorDomainId, keyword])
  @@index([keyword, rank])
  @@map("competitor_keyword_ranks")
}

// 5. Competitor Backlink Benchmarks
model CompetitorBacklink {
  id                 String           @id @default(uuid())
  competitorDomainId String           @map("competitor_domain_id")
  sourceDomain       String           @map("source_domain")
  sourceUrl          String           @map("source_url")
  targetUrl          String           @map("target_url")
  anchorText         String?          @map("anchor_text")
  isFollow           Boolean          @default(true) @map("is_follow")
  discoveredAt       DateTime         @default(now()) @map("discovered_at")

  competitor         CompetitorDomain @relation(fields: [competitorDomainId], references: [id], onDelete: Cascade)

  @@index([competitorDomainId, sourceDomain])
  @@unique([competitorDomainId, sourceUrl, targetUrl])
  @@map("competitor_backlinks")
}
```

---

## 6. API Route Specification (`/api/v1`)

All endpoints require `authMiddleware` and enforce tenant scoping via `req.user.organizationId`.

### 6.1 Backlink Intelligence Routes (`/api/v1/backlinks`)

| Method | Endpoint | Allowed Roles | Description & Validation |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/backlinks` | All Roles | Lists backlinks for organization with pagination, status filter (`ACTIVE`, `LOST`), domain search, attribute filter, and sorting. |
| `GET` | `/api/v1/backlinks/summary` | All Roles | Aggregated summary: total backlinks, referring domains, follow vs nofollow ratio, gained vs lost in last 30 days. |
| `GET` | `/api/v1/backlinks/referring-domains` | All Roles | Domain-level rollup: domain, total links, anchor diversity, estimated quality, first/last seen. |
| `POST` | `/api/v1/backlinks/import` | Admin, SEO Specialist | Ingests CSV or JSON backlink dump. Validates URLs, extracts domains, prevents duplicates. |
| `POST` | `/api/v1/backlinks/verify` | Admin, SEO Specialist | Triggers background BullMQ job to visit active backlink source URLs and verify link existence. |
| `DELETE`| `/api/v1/backlinks/:id` | Admin, SEO Specialist | Deletes a backlink record from monitoring. |

### 6.2 AI Recommendations Routes (`/api/v1/ai/recommendations`)

| Method | Endpoint | Allowed Roles | Description & Validation |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/ai/recommendations` | All Roles | Returns all pending and decided recommendations with source evidence and limitations. |
| `POST` | `/api/v1/ai/recommendations/generate` | Admin, Marketer, SEO | Dispatches background recommendation generation worker across SEO, GSC, and backlink facts. |
| `POST` | `/api/v1/ai/recommendations/:id/decision` | Admin, Marketer, SEO | Updates status to `ACCEPTED` (creates Task) or `DISMISSED`. Captures decision audit event. |

### 6.3 Competitor Intelligence Routes (`/api/v1/competitors`)

| Method | Endpoint | Allowed Roles | Description & Validation |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/competitors` | All Roles | Lists registered competitors for the active website with traffic and authority benchmarks. |
| `POST` | `/api/v1/competitors` | Admin, SEO Specialist | Registers a new competitor domain. Enforces SSRF and hostname normalization. |
| `GET` | `/api/v1/competitors/keyword-gap` | All Roles | Compares website keywords vs competitor rankings. Returns opportunities where competitor ranks <20. |
| `GET` | `/api/v1/competitors/backlink-intersect` | All Roles | Identifies referring domains linking to competitors but not to the user's website. |
| `DELETE`| `/api/v1/competitors/:id` | Admin, SEO Specialist | Removes competitor domain and cascades related gap analysis records. |

---

## 7. Background Queue & Worker Architecture

GrowthPilot already operates 5 BullMQ queues cleanly in `backend/src/queues/index.ts`. Rather than introducing unneeded queue fragmentation, Phase 6 will register **2 purposeful new queues**:

```
1. backlink-queue (Job types: 'VERIFY_BACKLINKS', 'SYNC_PROVIDER_BACKLINKS')
2. intelligence-queue (Job types: 'GENERATE_RECOMMENDATIONS', 'ANALYZE_COMPETITOR_GAPS')
```

### Worker Concurrency & Reliability Matrix

| Queue Name | Worker Name | Concurrency | Retry / Backoff Policy | Idempotency Key |
| :--- | :--- | :--- | :--- | :--- |
| `backlink-queue` | `BacklinkWorker` | 3 jobs | 3 retries, exponential backoff (initial delay 5s). | `verify-bl-${websiteId}-${date}` |
| `intelligence-queue` | `IntelligenceWorker` | 2 jobs | 2 retries, fixed backoff (10s). | `gen-recs-${orgId}-${date}` |

#### Idempotency Safeguards
1. **Backlink Verification:** Uses `AbortController` with a strict 8-second HTTP timeout per external page. Validates target href using Cheerio parsing. If the source server returns 429/503, the link status is preserved as `UNKNOWN` rather than prematurely marked `LOST`.
2. **AI Recommendation Worker:** Pulls ungrounded metrics directly from PostgreSQL facts tables. Deduplicates against existing `PENDING` recommendations using a SHA-256 hash of `[organizationId, type, affectedIdentifier]`. If an open recommendation for that exact issue already exists, generation is skipped.

---

## 8. Third-Party Provider Feasibility & Cost Analysis

| Provider & API | Capability & Verification URL | Pricing Model (as of Nov 2026) | GrowthPilot Adoption Strategy |
| :--- | :--- | :--- | :--- |
| **DataForSEO Backlinks API** | Live backlink indexes, referring domains, lost links, anchor text.<br>[dataforseo.com/apis/backlinks-api](https://dataforseo.com/apis/backlinks-api) | Pay-as-you-go (~$0.02 per 1,000 backlink records, no monthly minimum). | **Recommended primary third-party provider.** Predictable, cost-effective API adapter with native JSON schema. |
| **Google Search Console Links** | Inbound links detected by Google.<br>[developers.google.com/webmaster-tools](https://developers.google.com/webmaster-tools) | Free with standard quota (10,000 QPD). | **Limitation:** Inbound links are NOT queryable via Search Console REST API v1. GSC only exports links via UI manual CSV or BigQuery bulk export. |
| **Ahrefs API v3** | Industry-standard backlink index & keyword gaps.<br>[ahrefs.com/api](https://ahrefs.com/api) | High-tier enterprise required ($999/mo + API consumption units). | **Prohibitive for default setup.** Support via user-uploaded CSV exports. |
| **Semrush API** | Backlink analytics, competitor keyword gaps.<br>[semrush.com/api-documentation](https://semrush.com/api-documentation) | Business Tier subscription required ($499/mo + API units). | Support via user-uploaded CSV exports. |
| **Internal HTTP Verifier** | Verify existing known backlinks on source pages. | Local compute / bandwidth only ($0). | **Active baseline:** GrowthPilot visits source URLs to confirm `href`, anchor text, and `rel="nofollow"`. |

---

## 9. Security, Governance & Risk Assessment

1. **Tenant Isolation Vulnerability (Immediate Remediation):**
   - *Current Code:* In `backlinks.controller.ts:12`, `GET /websites/:id/backlinks` calls `SeoRepository.getBacklinks(websiteId)` without verifying if `websiteId` belongs to `req.user.organizationId`.
   - *Phase 6 Mandatory Enforcement:* All queries must join `website` and enforce `where: { id: websiteId, organizationId: req.user.organizationId }`.
2. **SSRF Guard on Competitor & Backlink Crawling:**
   - Source URLs in backlink and competitor checks must strictly pass through `ssrf.guard.ts`.
   - Private IP ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local IPs, cloud metadata endpoints (`169.254.169.254`), and loopback addresses (`127.0.0.1`) must be rejected prior to opening network sockets.
3. **AI Hallucination & Prompt Injection Mitigation:**
   - All input metrics passed to Google Gemini are serialized strictly as typed JSON properties (not open-ended user text).
   - Gemini system instruction strictly mandates: *"You are an evidence-based analytics reasoner. You must only cite metrics provided in the JSON input. Never invent session numbers, clicks, rankings, or external URLs."*
   - Recommendations must output in strictly structured JSON, validated against Zod schema before database insertion.

---

## 10. Frontend Experience Plan

### 10.1 Backlinks & Outreach Studio (`/backlinks`)
1. **Overview Tab:**
   - 4 Metric Cards: Total Backlinks, Referring Domains, Dofollow Ratio, Gained/Lost (30 Days).
   - Anchor Text Cloud / Table: Top anchors categorized by Branded, Exact Match, Generic.
2. **Backlink Explorer Table:**
   - Source Domain, Target Page, Anchor Text, Attributes (`dofollow`, `nofollow`), Status (`ACTIVE`, `LOST`), and Last Verified badge.
   - Filter by status, attribute, and keyword search.
3. **Outreach CRM Pipeline:**
   - Kanban board / Stage view: `IDENTIFIED` -> `CONTACTED` -> `IN_DISCUSSION` -> `PLACED`.
   - Next Action Date reminders.

### 10.2 Competitor Intelligence (`/competitors` or Tab under `/seo`)
1. **Competitor Registry:**
   - Add competitor domain with relationship type (`DIRECT`, `ASPIRATIONAL`).
2. **Keyword Gap Matrix:**
   - High-contrast matrix displaying Your Rank vs. Competitor A vs. Competitor B.
   - Filter for "Competitor in Top 10, You > 50" (Quick-Win Opportunities).
3. **Backlink Intersect Explorer:**
   - Referring domains linking to 2+ competitors but missing from your profile.

### 10.3 AI Marketing Assistant & Recommendations (`/ai-assistant`)
1. **Prioritized Recommendation Feed:**
   - Grouped by Impact / Effort matrix (Quick Wins: High Impact, Low Effort).
   - Card displays Title, Hypothesis, Confidence Badge, and concrete Supporting Evidence metric chips.
2. **Action Workflow:**
   - `Accept Recommendation`: Prompts task assignee, due date, and automatically creates a tracked record in `Task` table.
   - `Dismiss`: Removes from active view and records reason.

---

## 11. Testing & Verification Strategy

A rigorous test suite following the established project conventions (`native.test.js`, `phaseX.test.js`) will be constructed:

1. **Backlink Isolation Tests:**
   - Verify Tenant B receives HTTP 404/403 attempting to read or import backlinks for Tenant A's website.
   - Verify duplicate `(websiteId, sourceUrl, targetUrl)` imports trigger update or idempotent skip.
2. **Crawler Verification Tests:**
   - Mock HTTP fixture server:
     - Case A: Target link present with `dofollow` -> marks `ACTIVE`.
     - Case B: Target link removed -> transitions status to `LOST` and logs `BacklinkHistory`.
     - Case C: Source page returns 404 -> transitions status to `LOST`.
     - Case D: Link changed to `rel="nofollow"` -> updates `relAttribute` and flags `REL_CHANGED`.
3. **AI Recommendation Grounding Tests:**
   - Pass synthetic crawl issues and verify generated recommendations accurately cite exact rule keys, affected URLs, and issue counts without hallucinated numbers.
   - Verify `POST /decision` transitions status and atomically creates linked task.
4. **Competitor Gap Calculation Tests:**
   - Validate ranking difference calculations and opportunity scoring formulas.
5. **Phase 1–5 Non-Regression Suite:**
   - Full execution of 145 passing tests across auth, DB, crawler, content studio, and social media suite.

---

## 12. Phased Implementation Roadmap & Complexity Estimates

```
Phase 6.1: Backlink Database & Verification Engine (Complexity: Medium)
├── Fix tenant boundary security on existing backlinks endpoint
├── Apply non-destructive Prisma migration for Backlink, BacklinkHistory, and Outreach
├── Implement BullMQ BacklinkWorker for automated HTTP link presence verification
└── Update BacklinksPage.tsx with gained/lost charts and anchor text categorization

Phase 6.2: Evidence-Based AI Recommendation Synthesizer (Complexity: High)
├── Build deterministic metric aggregator (combining crawler, GSC, GA4, and backlinks)
├── Implement structured Gemini prompt synthesizer with strict Zod validation
├── Create IntelligenceWorker in BullMQ for scheduled weekly recommendations
└── Update AiAssistantPage.tsx with rich metric evidence cards and task conversion

Phase 6.3: Competitor Intelligence & Market Benchmarking (Complexity: Medium)
├── Implement CompetitorDomain, CompetitorKeywordRank, and CompetitorBacklink models
├── Build Keyword Gap and Content Gap calculation services
├── Add Competitor Intelligence UI tab with opportunity matrix
└── Execute full end-to-end integration and regression test suites
```

---

## Conclusion & Architectural Sign-Off

The existing GrowthPilot codebase provides an exceptionally robust foundation (PostgreSQL 18, Redis BullMQ, Prisma ORM, Google Gemini live integration, and AES-256-GCM CryptoVault). Phase 6 can be cleanly layered on top using standard non-destructive migrations, existing queue patterns, and grounded AI synthesizers without risking any Phase 1–5 capabilities.

**Status:** Architecture review and implementation plan complete. No files or database states were altered during this audit.
