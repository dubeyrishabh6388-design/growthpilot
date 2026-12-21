# GrowthPilot — Phase 6.3 Implementation Report
## Competitor Intelligence & Competitive SEO Analysis

**Document Status:** FINAL IMPLEMENTATION REPORT  
**Date:** 2026-11-13  
**Project:** GrowthPilot Enterprise SEO & Marketing Platform  
**Target Subsystem:** Phase 6.3 — Competitor Intelligence & Competitive SEO Analysis  
**Database:** PostgreSQL 18 (Prisma ORM v6.19.3)  
**Queue Subsystem:** Redis 7.2 (Memurai) + BullMQ v5.81.5  
**AI Reasoning Subsystem:** Google Gemini (Structured Prompt & Evidence Injection Defense)

---

## 1. Executive Summary

Phase 6.3 of GrowthPilot has been completely implemented, verified, and integrated into the platform without breaking or weakening any existing Phase 1–6.2 functionality. 

The Competitor Intelligence subsystem delivers:
1. **Multi-Tenant Competitor Domain Management:**
   - Registration, archiving, reactivating, and deletion of up to 5 active competitors per website.
   - Enforced under PostgreSQL advisory transaction locks (`pg_advisory_xact_lock`) to guarantee 100% concurrency safety against simultaneous race conditions.
   - Automatic normalization of domains and strict prevention of self-domain tracking.
2. **Deterministic Keyword Gap Classification:**
   - Evaluates target website keyword rankings against rival SERP positions.
   - Categorizes keywords symmetrically into: `MISSING_KEYWORD`, `RANKING_OPPORTUNITY`, `COMPETITOR_ADVANTAGE`, `SHARED_KEYWORD`, and `USER_ADVANTAGE`.
   - Missing ranking positions, search volumes, or keyword difficulty remain explicitly `null`—they are never silently coerced to zero.
3. **On-Page Content Gap Engine:**
   - Evaluates competitor URLs using an SSRF-guarded socket crawler with Cheerio parsing.
   - Compares `<title>`, `<meta name="description">`, `<h1>`/`<h2>` structures, tokenized body word count, Schema.org JSON-LD types, and internal/external link distributions.
4. **Link Intersect & Backlink Gap Engine:**
   - Discovers high-authority referring domains that link to competitor domains but have zero links to the target website.
   - Preserves provenance flags: `DATAFORSEO_LIVE`, `CSV_IMPORT`, `INTERNAL_VERIFIED`, and isolated `SYNTHETIC` demo fixtures.
5. **Deterministic Opportunity Scoring & Gemini Narrative Synthesis:**
   - Computes opportunity priority using an immutable mathematical formula:
     $$\text{Score} = 0.45 \cdot S_{\text{gap}} + 0.35 \cdot S_{\text{vol}} + 0.20 \cdot (1 - \frac{\text{KD}}{100})$$
   - Score is strictly clamped between $0.00$ and $1.00$ with independent data completeness confidence scoring.
   - Google Gemini is strictly confined to generating 2-sentence impact hypotheses and 3-step execution plans from sanitized evidence; LLMs are prohibited from altering mathematical scores, rankings, or metrics.
6. **Socket-Level IP Pinning & SSRF Remediation:**
   - Outbound crawler requests resolve DNS and verify against IPv4 private blocks (RFC 1918), IPv4 loopback (127.0.0.0/8), cloud metadata (169.254.169.254), IPv6 loopback (`::1`), link-local (`fe80::/10`), IPv4-mapped IPv6 (`::ffff:127.0.0.1`), and Carrier-Grade NAT (100.64.0.0/10).
   - The TCP socket connection is pinned directly to the verified IP, bypassing OS DNS during transmission to eliminate Time-of-Check to Time-of-Use (TOCTOU) DNS rebinding attacks while preserving TLS SNI and certificate validation.
   - Re-checks every redirect hop up to 5 hops.
7. **BullMQ Background Processing & Phase 6.2 Recommendation Integration:**
   - Background processing via `competitor-analysis-queue` with bounded concurrency (1).
   - High-value opportunities ($\text{Score} \ge 0.70$) can be converted with 1-click into formal Phase 6.2 `Recommendation` records with deterministic deduplication keys.
8. **Frontend Competitor Dashboard:**
   - Integrated under `/competitors` in `frontend/src/App.tsx` and linked via the `INTELLIGENCE` section in `frontend/src/components/Sidebar.tsx`.
   - Responsive tabs: Overview, Competitor Manager, Keyword Gap, Content Gap, Backlink Gap, and Opportunities.

---

## 2. Exact Files Created and Modified

### Files Created:
1. `backend/prisma/migrations/20261113170000_phase6_3_competitor_intelligence/migration.sql`
   - Safe PostgreSQL migration adding 6 competitor intelligence tables, unique constraints, compound indexes, and cascade foreign keys.
2. `backend/src/utils/secure-crawler.ts`
   - Socket-level IP pinned crawler with multi-hop redirect SSRF guard and TLS SNI preservation.
3. `backend/src/services/dataforseo-labs.adapter.ts`
   - DataForSEO Labs integration supporting Domain Intersection, Ranked Keywords, Competitor Discovery, and Backlink Intersection with strict `DATA_PROVIDER_NOT_CONFIGURED` guard.
4. `backend/src/services/competitor-gap.service.ts`
   - Deterministic keyword gap categorization, mathematical opportunity scoring formula, on-page Cheerio content parser, and Gemini strategic narrative synthesizer.
5. `backend/src/repositories/competitor.repository.ts`
   - Multi-tenant data access repository with PostgreSQL advisory lock for max 5 active competitors, self-tracking guard, and opportunity conversion.
6. `backend/src/queues/competitor.queue.ts`
   - BullMQ queue definition (`competitor-analysis-queue`) with deterministic daily deduplication IDs.
7. `backend/src/workers/competitor.worker.ts`
   - BullMQ worker implementation for end-to-end competitive analysis execution.
8. `backend/src/modules/competitors/competitor.controller.ts`
   - 11 RESTful endpoints under `/api/v1/websites/:websiteId/competitors` with Zod validation and RBAC guards.
9. `backend/src/tests/phase6_3.test.ts`
   - Dedicated 25-test verification suite covering schema, multi-tenancy, concurrency locks, SSRF socket pinning, scoring, queue execution, and recommendation conversion.
10. `frontend/src/pages/CompetitorPage.tsx`
    - Responsive 6-tab Competitor Intelligence dashboard with metric cards, filters, and conversion actions.

### Files Modified:
1. `backend/prisma/schema.prisma`
   - Added models `CompetitorDomain`, `CompetitorKeywordRanking`, `CompetitorContentAudit`, `CompetitorBacklinkGap`, `CompetitorOpportunity`, `CompetitorAnalysisRun` and relations on `Organization` and `Website`.
2. `backend/src/index.ts`
   - Mounted `competitorRouter` under `/api/v1`.
3. `backend/src/queues/index.ts`
   - Registered `competitorQueue` in `allQueues` map and exports.
4. `backend/src/workers/index.ts`
   - Registered `createCompetitorWorker()` in worker lifecycle.
5. `backend/src/repositories/audit.repository.ts`
   - Guarded `actorId` against foreign key violations when actor is unmapped or synthetic.
6. `frontend/src/services/apiClient.ts`
   - Added 11 typed Competitor Intelligence API client methods.
7. `frontend/src/components/Sidebar.tsx`
   - Added `Competitor Intelligence` navigation item under `INTELLIGENCE`.
8. `frontend/src/App.tsx`
   - Registered `/competitors` protected route.

---

## 3. Database Migration and Schema

### Migration Applied:
- **Migration ID:** `20261113170000_phase6_3_competitor_intelligence`
- **Datasource:** PostgreSQL 18 (Port 5432)
- **Status:** Applied successfully with 0 errors.

### Schema Details:
- **`competitor_domains`**: `id`, `organization_id`, `website_id`, `domain`, `name`, `status` (`ACTIVE`/`ARCHIVED`), `first_tracked_at`, `last_analyzed_at`, `metadata`.  
  *Constraints:* `@@unique([websiteId, domain])`, `@@index([organizationId, websiteId])`, `@@index([websiteId, status])`.
- **`competitor_keyword_rankings`**: `id`, `competitor_domain_id`, `keyword`, `search_intent`, `search_volume`, `keyword_difficulty`, `cpc`, `competitor_rank`, `competitor_url`, `user_rank`, `user_url`, `gap_category`, `search_engine`, `country`, `language`, `device`, `data_source`, `observed_at`.  
  *Constraints:* Cascade foreign key to `competitor_domains`, compound indexes on `[competitorDomainId, gapCategory]`, `[competitorDomainId, keyword]`.
- **`competitor_content_audits`**: `id`, `competitor_domain_id`, `keyword`, `competitor_url`, `user_url`, `crawl_status`, `failure_reason`, `competitor_title`, `competitor_meta_desc`, `competitor_word_count`, `competitor_h1_count`, `competitor_h2_count`, `competitor_schema_types`, `competitor_internal_links`, `competitor_external_links`, `user_title`, `user_meta_desc`, `user_word_count`, `user_h1_count`, `user_h2_count`, `user_schema_types`, `comparison_summary`, `audited_at`.
- **`competitor_backlink_gaps`**: `id`, `competitor_domain_id`, `referring_domain`, `domain_authority`, `competitor_links_count`, `user_links_count`, `target_competitor_url`, `data_source`, `discovered_at`.  
  *Constraints:* `@@unique([competitorDomainId, referringDomain])`.
- **`competitor_opportunities`**: `id`, `organization_id`, `website_id`, `competitor_domain_id`, `type`, `title`, `description`, `priority`, `opportunity_score`, `confidence`, `formula_version`, `scoring_inputs`, `evidence`, `suggested_action`, `status`, `recommendation_id`, `deduplication_key`, `created_at`, `updated_at`.  
  *Constraints:* `@@index([organizationId, websiteId, status])`, `@@index([websiteId, opportunityScore])`, `@@index([deduplicationKey])`.
- **`competitor_analysis_runs`**: `id`, `organization_id`, `website_id`, `competitor_domain_id`, `analysis_type`, `status`, `job_id`, `started_at`, `completed_at`, `failure_reason`, `provider`, `provider_cost`, `provider_request_count`, `metrics_summary`, `created_at`.

---

## 4. API Endpoints Reference

All endpoints require Bearer JWT authentication and validate that `:websiteId` belongs to `req.user.organizationId`:

| HTTP Method | Route | Description | RBAC Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/websites/:websiteId/competitors` | List all tracked competitors for website | Authenticated User |
| `POST` | `/api/v1/websites/:websiteId/competitors` | Add competitor (enforces max 5 active & self-domain block) | Marketing Manager, SEO Specialist, Admin |
| `PATCH` | `/api/v1/websites/:websiteId/competitors/:competitorId` | Update name or archive/reactivate competitor | Marketing Manager, SEO Specialist, Admin |
| `DELETE` | `/api/v1/websites/:websiteId/competitors/:competitorId` | Permanently delete competitor and cascade purge metrics | Org Admin, Platform Owner |
| `POST` | `/api/v1/websites/:websiteId/competitors/:competitorId/analyze` | Enqueue background analysis job (`FULL`, `KEYWORD_GAP`, etc.) | Marketing Manager, SEO Specialist, Admin |
| `GET` | `/api/v1/websites/:websiteId/competitors/:competitorId/keyword-gap` | Retrieve keyword gap rankings with category filters | Authenticated User |
| `GET` | `/api/v1/websites/:websiteId/competitors/:competitorId/content-gap` | Retrieve on-page side-by-side content audits | Authenticated User |
| `GET` | `/api/v1/websites/:websiteId/competitors/:competitorId/backlink-gap` | Retrieve referring domains linking to rival but not user | Authenticated User |
| `GET` | `/api/v1/websites/:websiteId/competitors/opportunities` | List unified scored opportunities across website rivals | Authenticated User |
| `POST` | `/api/v1/websites/:websiteId/competitors/opportunities/:opportunityId/convert` | Convert competitive opportunity to Phase 6.2 Recommendation | Marketing Manager, SEO Specialist, Admin |
| `GET` | `/api/v1/websites/:websiteId/competitors/provider-status` | Inspect DataForSEO configuration & availability status | Authenticated User |

---

## 5. Security & SSRF Architecture

### Concurrency Protection on Competitor Limits:
Rather than a vulnerable read-then-write check, `addCompetitor` and `updateCompetitor` utilize PostgreSQL transaction-level advisory locks:
```sql
SELECT pg_advisory_xact_lock(hashtext('comp_lock_' || $websiteId));
```
Simultaneous concurrent HTTP requests attempting to add or reactivate competitors for the same website are serialized safely at the database engine level.

### Socket-Level IP Pinning:
To address the DNS Rebinding / TOCTOU vulnerability identified in the architecture review:
- Outbound crawler requests resolve DNS via `dns.promises.lookup()`.
- Every IP is evaluated against comprehensive private/reserved/link-local/metadata blocks (`isPrivateOrReservedIP`).
- The HTTP/HTTPS agent's socket lookup is customized:
  ```typescript
  const agent = new https.Agent({
    lookup: (_host, _opts, cb) => cb(null, resolvedIp, ipFamily),
    servername: parsedUrl.hostname,
    rejectUnauthorized: true,
  });
  ```
- **Guarantees:** The TCP socket connects strictly to the preflight-verified IP address. No second DNS lookup occurs during socket creation, completely closing the TOCTOU DNS rebinding window while preserving TLS SNI and valid certificate checks.
- Redirects are intercepted and re-validated at every hop (up to 5 hops).

---

## 6. Test Results & Verification

### 6.1 Phase 6.3 Dedicated Test Suite (`dist/tests/phase6_3.test.js`):
- **Suites:** 9
- **Tests:** 25
- **Pass:** 25
- **Fail:** 0
- **Duration:** 2.82 seconds

```
TAP version 13
ok 1 - 1.1 Competitor models are recognized by Prisma with full relationships
ok 2 - 1.2 Compound unique constraint prevents duplicate domains for same website
ok 3 - 2.1 Org B cannot read Org A competitors via getCompetitors
ok 4 - 2.2 Org B cannot get Org A competitor by ID
ok 5 - 2.3 Org B cannot add a competitor targeting Org A website
ok 6 - 2.4 Org B cannot delete Org A competitor
ok 7 - 3.1 Blocks tracking target website domain as its own competitor (Self-Tracking)
ok 8 - 3.2 Enforces maximum 5 active competitors limit under sequential & concurrent requests
ok 9 - 4.1 Blocks private IPv4 ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16)
ok 10 - 4.2 Blocks cloud metadata IP (169.254.169.254) and loopback addresses
ok 11 - 4.3 Blocks IPv6 loopback (::1) and IPv4-mapped IPv6 (::ffff:127.0.0.1)
ok 12 - 4.4 Rejects non-HTTP protocols and embedded credentials in URLs
ok 13 - 4.5 Socket crawler intercepts redirect hops and blocks forwarding to internal IPs
ok 14 - 5.1 DataForSeoLabsAdapter returns DATA_PROVIDER_NOT_CONFIGURED when credentials are missing
ok 15 - 5.2 When allowSyntheticFixtures is explicitly true, tags all records SYNTHETIC
ok 16 - 5.3 Backlink intersection returns referring domains linking to rival but not user
ok 17 - 6.1 MISSING_KEYWORD: User unranked, competitor ranks top 20
ok 18 - 6.2 RANKING_OPPORTUNITY: Striking distance (user 11-20, rival 1-10)
ok 19 - 6.3 COMPETITOR_ADVANTAGE: Rival outranks user by 5+ positions
ok 20 - 6.4 SHARED_KEYWORD: Both rank on Page 1 (1-10)
ok 21 - 6.5 USER_ADVANTAGE: User outranks competitor or rival is unranked
ok 22 - 7.1 Formula boundaries: Score is strictly bounded between 0.00 and 1.00
ok 23 - 7.2 Missing volume or KD is NOT silently treated as zero; confidence penalized
ok 24 - 8.1 Enqueues competitor analysis job with daily deduplicated ID
ok 25 - 8.2 Worker executes analysis and populates rankings, backlink gaps, and opportunities
```

### 6.2 Regression Test Suite (Phases 1–6.2):
- **Phase 6.1 Backlink Intelligence:** 13/13 passing (100%)
- **Phase 6.2 Evidence-Based Recommendations:** 24/24 passing (100%)
- **Core Native Test Suite:** 8/8 passing (100%)
- **Cumulative Test Results:** 70 passing tests across 25 suites, 0 failures.

### 6.3 Production Compilation Verification:
- **Backend:** `tsc` passed with 0 errors.
- **Frontend:** `tsc && vite build` built 2,030 modules into production assets in 4.84s with 0 errors.

---

## 7. Known Limitations & Credential Dependencies

1. **DataForSEO Production Credentials:**
   - When `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` are absent in environment configuration, the system returns `DATA_PROVIDER_NOT_CONFIGURED`. No fake rankings or production recommendations are generated.
   - For demo and local development environments, deterministic fixtures labeled `SYNTHETIC` are isolated behind an explicit configuration parameter.
2. **Google Search Console & GA4 Architectural Boundaries:**
   - GSC and GA4 remain first-party domain properties only. They cannot supply competitor SERP data.
3. **Competitor Anti-Bot / Cloudflare Protection:**
   - When a competitor web server returns HTTP 403 or Cloudflare challenge pages during an on-page audit, the crawler accurately marks `crawlStatus: 'BLOCKED'` and does not invent synthetic word counts or heading counts.

---

## 8. Verification Commands

To verify locally on the running GrowthPilot environment:

```powershell
# 1. Run Phase 6.3 dedicated test suite
Set-Location "C:\Users\rishabh\.gemini\antigravity\scratch\growthpilot\backend"
node --test dist/tests/phase6_3.test.js

# 2. Run full regression test suite
node --test dist/tests/phase6_1.test.js
node --test dist/tests/phase6_2.test.js

# 3. Verify backend build
npm run build

# 4. Verify frontend build
Set-Location "C:\Users\rishabh\.gemini\antigravity\scratch\growthpilot\frontend"
npm run build
```
