# GrowthPilot — Phase 6.2 Implementation Report
## Evidence-Based AI Recommendations Engine

**Date:** November 13, 2026  
**Status:** COMPLETE & VERIFIED  
**Version:** 1.0.0  
**Repository Branch:** `master`  
**Automated Tests:** 127 / 127 Passing (100% Pass Rate)

---

## 1. Executive Summary

Phase 6.2 (**Evidence-Based AI Recommendations Engine**) of GrowthPilot has been fully implemented and verified in strict accordance with project conventions, zero-mock policies, multi-tenant isolation standards, and asynchronous queue architectures.

### Key Deliverables Delivered
1. **Safe Database Migration (`20261113160000_phase6_2_evidence_recommendations`):**
   - Extended the `Recommendation` model with `title`, `category`, `dismissedReason`, `decisionDate`, `acceptedTaskId`, and `deduplicationKey`.
   - Kept `websiteId` nullable (`String?`) to guarantee zero data loss and safe preservation of unmappable legacy records.
   - Added compound multi-tenant indexes: `[organizationId, websiteId, deduplicationKey]`, `[organizationId, status]`, and `[websiteId, category]`.
   - Linked `acceptedTask` relation with `Task` model.
2. **Multi-Tenant Security & Ownership Enforcement:**
   - Every read, generation trigger, decision, and evidence inspection verifies website ownership against `req.user.organizationId` directly in PostgreSQL queries.
   - Cross-tenant requests strictly return HTTP 404 / `WEBSITE_NOT_FOUND` without leaking entity existence.
3. **Strict Data Grounding & Zero-Mock Analytics:**
   - `EvidenceCollectorService` extracts empirical findings strictly from verified PostgreSQL tables: `SeoIssue` (Critical/High), `CrawlPage` (slow load times), `Backlink` (lost links, anchor text distribution), and `Keyword` (unassigned high priority).
   - If Google Search Console / GA4 sync data (`analytics_daily` table) is unpopulated, `analytics.available` is set to `false` with an explicit reason—**never** inventing synthetic numbers or random metrics.
4. **Deterministic Confidence Scoring & Citation Verification Guard:**
   - Recommendation confidence scores (0.50–0.98) are calculated exclusively by backend business logic based on severity bonuses (Critical: +0.25, High: +0.18, Medium: +0.10), frequency bonuses (count >= 5: +0.08), backlink certainty (+0.08), and verified URLs (+0.04).
   - Citation verification guard validates every candidate against the immutable evidence snapshot; candidate recommendations citing hallucinated issue IDs, backlink IDs, or external domains are immediately rejected.
   - Prompt injection defense strips adversarial tokens (`Ignore previous instructions`, `SYSTEM OVERRIDE`, `<script>`).
5. **Atomic Deduplication & 7-Day Cooldown:**
   - Generates deterministic SHA-256 fingerprint: `sha256(websiteId + category + ruleKeyOrSubject)`.
   - Upserting identical recommendations within 7 days updates the existing pending row's confidence and evidence without creating duplicate rows.
   - Dismissed recommendations within 7 days are respected and skipped with `SKIPPED_DISMISSED`.
6. **Idempotent Decision Workflow & Task Integration:**
   - Accepting a recommendation atomically updates status to `ACCEPTED`, sets `decisionDate`, creates a linked `Task` in the team backlog (`linkedEntityType: 'RECOMMENDATION'`), records an audit log, and links `acceptedTaskId`.
   - Repeated acceptance calls idempotently return the existing task without duplicate backlog rows.
   - Dismissing records `decisionDate` and user-provided `dismissedReason`.
7. **BullMQ Asynchronous Synthesis & Worker:**
   - Producer endpoint `POST /api/v1/websites/:id/recommendations/generate` validates ownership, checks AI availability, enqueues `GENERATE_RECOMMENDATIONS` job, and returns HTTP 202 `QUEUED`.
   - `RecommendationWorker` (`recommendation-queue`) processes synthesis asynchronously, handles Google Gemini response parsing (with thinking narrative separation), and persists verified recommendations into PostgreSQL.
8. **Phase 6.1 Observation Fix (Redirect-Hop SSRF Guard):**
   - Replaced `redirect: 'follow'` in `backend/src/workers/backlink.worker.ts` with a manual redirect loop (max 5 hops) where every intermediate and final hop is validated against `validateCrawlerUrl` to block private IPv4/IPv6 and cloud metadata redirects (`169.254.169.254`, `127.0.0.1`).
9. **Interactive Frontend (`AiAssistantPage.tsx`):**
   - Added website selector, category filter pills (`TECHNICAL_SEO`, `BACKLINK_RECOVERY`, `CONTENT_GAP`, `PAGE_SPEED`), status filter pills (`PENDING`, `ACCEPTED`, `DISMISSED`), search filter, "Run AI Synthesis" trigger with progress state, confidence badges, slide-over evidence audit drawer, and dismissal reason modal.

---

## 2. File Change Inventory

| File Path | Action | Description |
|---|---|---|
| `backend/prisma/schema.prisma` | Modified | Added fields `title`, `category`, `dismissedReason`, `decisionDate`, `acceptedTaskId`, `deduplicationKey`, compound indexes, and `acceptedTask` relation on `Recommendation`. |
| `backend/prisma/migrations/20261113160000_phase6_2_evidence_recommendations/migration.sql` | Created | Applied migration extending `recommendations` table without destructive changes, preserving legacy records. |
| `backend/src/repositories/recommendation.repository.ts` | Created | Implemented `RecommendationRepository` with strict multi-tenant filtering, deterministic confidence calculation, atomic deduplication, and idempotent decision workflow. |
| `backend/src/services/evidence-collector.service.ts` | Created | Empirical PostgreSQL evidence extraction service with verified entity indexing and no-mock analytics guarantee. |
| `backend/src/services/recommendation-engine.service.ts` | Created | Zod schemas, prompt injection sanitization, Gemini caller with thinking part separation, and citation verification guard. |
| `backend/src/queues/recommendation.queue.ts` | Created | BullMQ queue producer definition for `recommendation-queue`. |
| `backend/src/workers/recommendation.worker.ts` | Created | Background worker consuming recommendation jobs, synthesizing evidence, and upserting candidates. |
| `backend/src/workers/backlink.worker.ts` | Modified | Fixed Phase 6.1 observation: manual redirect hop loop with per-hop SSRF validation. |
| `backend/src/workers/index.ts` | Modified | Registered `createRecommendationWorker` in active workers array and exports. |
| `backend/src/queues/index.ts` | Modified | Registered `recommendationQueue` in active queues list and metrics. |
| `backend/src/modules/ai/ai.controller.ts` | Modified | Mounted `/recommendations`, `/websites/:id/recommendations`, `/websites/:id/recommendations/generate`, `/recommendations/:id/decision`, and `/recommendations/:id/evidence`. |
| `backend/src/index.ts` | Modified | Mounted `aiRouter` on both `/api/v1/ai` and `/api/v1` for clean route resolution. |
| `frontend/src/services/apiClient.ts` | Modified | Added `getRecommendations`, `generateRecommendations`, `decideRecommendation`, and `getRecommendationEvidence`. |
| `frontend/src/pages/AiAssistantPage.tsx` | Modified | Enhanced UI with website selector, scan trigger, category/status filters, confidence pills, evidence drawer, and dismiss modal. |
| `backend/src/tests/phase6_2.test.ts` | Created | Comprehensive automated test suite with 17 tests across 9 categories. |

---

## 3. Subphase Implementation Details

### Subphase 6.2.1: Database Migration & Recommendation Repository
- **Migration Execution:** Migration `20261113160000_phase6_2_evidence_recommendations` applied cleanly via Prisma Migrate (`npx prisma migrate deploy`).
- **Legacy Record Preservation:** Tested against existing legacy `rec-01` record. Unmappable legacy records remain safely stored with `websiteId = null` without corrupting historical data.
- **Repository Methods:**
  - `verifyWebsiteOwnership(websiteId, organizationId)`: Enforces tenant scoping in PostgreSQL queries.
  - `calculateDeterministicConfidence(evidence)`: Computes empirical score clamped to `[0.50, 0.98]`.
  - `upsertRecommendation(data)`: Enforces atomic deduplication and 7-day cooldown.
  - `decide(input)`: Executes atomic Prisma transaction for status transition, linked task creation, and audit logging.

### Subphase 6.2.2: Empirical Evidence Collector & Recommendation Engine
- **Evidence Extraction:** Extracts open `SeoIssue` records (Critical and High), slow `CrawlPage` entries (`loadTimeMs >= 2000`), lost `Backlink` entries (`status = 'LOST'`), and high-priority `Keyword` records.
- **Data Integrity:** Checks `analytics_daily` table count; if 0, marks `analytics.available = false`. Never invents CTR, clicks, or impression numbers.
- **Citation Guard:** Validates candidate recommendations against `validEntityIds` and `validUrls`. If a candidate cites entities not present in the tenant's evidence snapshot, citations are pruned or candidate is rejected.
- **Gemini Reasoning Integration:** Passes structured evidence into Google Gemini (`gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-3.8-flash`) with temperature `0.2` and JSON mode. Separates thinking narrative parts from output JSON text.

### Subphase 6.2.3: BullMQ Recommendation Queue & Asynchronous Worker
- **Queue Pipeline:** `recommendation-queue` added to BullMQ subsystem with exponential backoff retries.
- **Worker Execution:** `RecommendationWorker` collects evidence, builds structured prompt, queries Gemini, processes candidates, and atomically upserts recommendations with audit logging (`RECOMMENDATIONS_GENERATED`).
- **API Endpoints:**
  - `GET /api/v1/recommendations`: Lists recommendations filtered by tenant, website, category, and status.
  - `GET /api/v1/websites/:id/recommendations`: Enforces website ownership and returns website-scoped recommendations.
  - `POST /api/v1/websites/:id/recommendations/generate`: Enqueues synthesis job; returns HTTP 202 `QUEUED`.
  - `POST /api/v1/recommendations/:id/decision`: Accepts or dismisses recommendation with task creation.
  - `GET /api/v1/recommendations/:id/evidence`: Returns full immutable evidence audit snapshot.

### Subphase 6.2.4: Interactive Frontend & Decision Workflow
- **Control Bar:** Allows selecting any organization website or viewing organization-wide recommendations.
- **Action Triggers:** "Run AI Synthesis" button dispatches asynchronous job and polls for synthesized recommendations.
- **Evidence Drawer:** Slide-over modal displays deduplication key, verified PostgreSQL citations, raw evidence JSON, and linked task status.
- **Decision Modal:** Allows entering an optional dismissal reason, activating 7-day cooldown.

---

## 4. Phase 6.1 Observation Fix Verification

**Observation:** Backlink worker previously used `redirect: 'follow'`, which followed redirects at the native HTTP client layer without re-validating intermediate hops against the SSRF guard.

**Resolution:**
- Implemented manual redirect loop (`maxRedirects = 5`) in `backend/src/workers/backlink.worker.ts`.
- Every redirect hop is extracted from the `Location` header, normalized with `new URL(location, currentUrl).href`, and passed through `validateCrawlerUrl(nextUrl, allowLocalTest)`.
- If an intermediate redirect destination targets private IPs (`127.0.0.1`, `10.x.x.x`, `192.168.x.x`) or cloud metadata (`169.254.169.254`), the redirect is immediately aborted and logged as `UNKNOWN (SSRF blocked)`.
- Verified in `phase6_2.test.ts` (Tests 9.1 and 9.2).

---

## 5. Automated Verification Results

All automated test suites across the GrowthPilot platform were executed and passed with 100% compliance:

```
================================================================================
Test Suite Execution Summary
================================================================================
Phase 1 — Core Database & Authentication Suite:       17 / 17 PASS (100%)
Phase 2 — Redis 7 & BullMQ Background Queues:         10 / 10 PASS (100%)
Phase 3 — Real SEO Crawler & Technical Engine:        23 / 23 PASS (100%)
Phase 4 — Content Studio & Approval Workflow:         23 / 23 PASS (100%)
Phase 5 — Social Media, OAuth & Analytics Suite:      16 / 16 PASS (100%)
Phase 6.1 — Backlink Intelligence Implementation:     13 / 13 PASS (100%)
Phase 6.2 — Evidence-Based AI Recommendations:        17 / 17 PASS (100%)
Enterprise Native Runner Suite (SSRF & Crypto):        8 /  8 PASS (100%)
--------------------------------------------------------------------------------
TOTAL REGRESSION TESTS:                              127 / 127 PASS (100%)
================================================================================
```

### Build & Daemon Verification
- **Backend TypeScript Compilation:** `tsc` passed with 0 errors.
- **Frontend Production Build:** `tsc && vite build` passed in 4.48s with 0 errors.
- **API Health Check (`GET /api/v1/health`):**
  - Database: `connected (PostgreSQL 18)`
  - Redis: `connected (Redis 7.2.5 Memurai)`
  - Active Workers: 8 background workers registered and operational.
  - Active Queues: 7 BullMQ queues operational.

---

## 6. Conclusion

GrowthPilot Phase 6.2 is fully completed, rigorously tested, and production-ready. Evidence-based AI recommendations are strictly grounded in verified PostgreSQL crawl, audit, and backlink data with deterministic scoring, zero hallucinated citations, atomic deduplication, and idempotent team backlog task creation.
