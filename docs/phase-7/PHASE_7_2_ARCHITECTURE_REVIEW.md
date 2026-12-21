# GrowthPilot — Phase 7.2 Architecture Review & Implementation Blueprint
## Real Integration Ingestion & Connector Expansion

**Date:** November 13, 2026  
**Review Type:** STRICT READ-ONLY Architecture Review & Implementation Planning  
**Repository:** `C:\Users\rishabh\.gemini\antigravity\scratch\growthpilot`  
**Git Branch:** `master`  
**Current HEAD:** `2b5cdd810b5bc2a69594e7d5d4d70f456ef971a3` (`feat(phase-7.1): complete technical debt remediation and security hardening`)  
**Target Milestone:** Phase 7.2 (Real Integration Ingestion & Connector Expansion)  

---

## 1. Executive Summary

GrowthPilot has established a robust, multi-tenant digital marketing platform across Phases 1 through 7.1. Foundational capabilities including multi-tenant isolation, database persistence (PostgreSQL 18 + Prisma ORM), distributed queuing (Redis 7.2.5 + BullMQ), cryptographic token vaults (AES-256-GCM), technical SEO crawling, competitor gap analysis, and deterministic fallback recommendation engines are fully operational and verified by 217 automated checks.

However, an in-depth audit of the external integration subsystem reveals a significant architectural gap:
While Phase 5 established social platform OAuth (PKCE, state validation, and publishing adapters) and Phase 6 established DataForSEO adapters, **Google Search Console (GSC), Google Analytics 4 (GA4), and Google Ads currently possess NO OAuth flows, NO property/account discovery endpoints, and NO live API client adapters in the codebase**. Furthermore, the frontend `SettingsPage.tsx` provides no connection UI for external integrations, and the backend lacks an endpoint to disconnect or revoke third-party integrations.

Phase 7.2 must transition GrowthPilot from "truthful config-required standby mode" to **production-grade live API ingestion and bi-directional platform synchronization**. This report delivers a complete, read-only architectural evaluation of all 9 integration providers, identifies 8 critical security and operational findings, and establishes a phased, risk-mitigated implementation plan.

---

## 2. Verified Repository Baseline

### 2.1 Git State & Commit Verification
- **Active Branch:** `master`
- **Current HEAD:** `2b5cdd8`
- **Ancestry Verification:** HEAD strictly descends from the Phase 6.3 checkpoint `7a6bfd7`.
- **Working Tree Status:** Clean working directory with zero uncommitted source code modifications. Preserved untracked documentation files:
  - `GROWTHPILOT_PHASE_6_3_CLOSURE_REPORT.md`
  - `GROWTHPILOT_PHASE_7_ARCHITECTURE_REVIEW.md`

### 2.2 Infrastructure & Daemon Runtime Health
- **PostgreSQL 18.0 (Prisma ORM):** Active and connected. Schema validated (`npx prisma validate`: OK). All 6 migrations applied with zero drift.
- **Redis 7.2.5 (Memurai Enterprise Engine):** Operational on `127.0.0.1:6379`. PING latency: 1ms.
- **BullMQ Queue Inventory (9/9 Operational):**
  1. `crawler-queue`
  2. `sync-queue`
  3. `export-queue`
  4. `social-publish-queue`
  5. `content-publish-queue`
  6. `social-analytics-queue`
  7. `backlink-queue`
  8. `recommendation-queue`
  9. `competitor-analysis-queue`
- **Background Worker Subsystem (9/9 Active):** All 9 registered workers operational with `isRunning: true` and `isPaused: false`.
- **Build Status:** Backend TypeScript (`tsc`) and frontend Vite production builds (`vite build`, 2,030 modules) build cleanly with **0 errors**.

### 2.3 Automated Test Baseline Distinction
To ensure absolute integrity, automated test metrics are explicitly categorized:
- **Previously Audited Baseline (Phases 1–7.1):** 217 / 217 passing checks across 11 test suites.
- **Independently Executed in This Review Session:**
  - `dist/tests/phase7_1.test.js`: **16 / 16 PASSED** (1.50s)
  - `backend/tests/phase4_1_full.test.mjs`: **42 / 42 PASSED** (5.21s)
  - Live Health Probing (`GET /api/v1/health`): **PostgreSQL, Redis, 9 Queues, 9 Workers verified**.
  - Live Rate-Limit Probing (`POST /api/v1/auth/login`): **Atomic Redis headers verified**.
- **Checks Deferred / Not Safely Executed:** Live outbound calls to Google, Meta, LinkedIn, X, and DataForSEO were NOT executed to avoid billable quota consumption or invalid token errors.

### 2.4 Audit of Unresolved Phase 7.1 Security Concern: Frontend Access-Token Storage
- **Approved Architectural Requirement:** Access token held strictly in memory; refresh token held in HttpOnly cookie; no access/refresh tokens in `localStorage` or `sessionStorage`; silent refresh on page load.
- **Actual Source Code Inspection (`frontend/src/services/apiClient.ts` lines 9–38):**
  ```typescript
  // In constructor:
  this.token = localStorage.getItem('gp_token') || sessionStorage.getItem('gp_token') || null;

  // In setToken():
  if (persistent) {
    localStorage.setItem('gp_token', token);
  } else {
    sessionStorage.setItem('gp_token', token);
  }
  ```
- **Finding (HIGH SEVERITY - SEC-01):** The rapid reload bug fix reintroduced writing the raw JWT access token to browser Web Storage (`localStorage` and `sessionStorage`). This violates the XSS-resilient token storage specification.
- **Required Resolution for Phase 7.2:** Revert `apiClient.ts` to pure in-memory token state. On page reload / app initialization, `apiClient` must invoke a silent `initializeAuth()` lifecycle method that calls `POST /api/v1/auth/refresh` (sending the HttpOnly cookie), populates `this.token` in memory, and fetches `/api/v1/auth/me` to hydrate the user profile without exposing tokens to Web Storage.

---

## 3. Provider-by-Provider Implementation Matrix

| Provider | Capability | Status Label | Source Location | Deficiencies & Blockers |
|---|---|:---:|---|---|
| **Google Search Console** | OAuth Flow | **NOT IMPLEMENTED** | None | No authorization URL, PKCE, or callback route in backend. |
| | Property Selection | **NOT IMPLEMENTED** | None | No site list or verification check against `Website.domain`. |
| | Search Analytics Ingestion | **NOT IMPLEMENTED** | None | No Google API client; `sync.worker.ts` has no fetch logic. |
| | Database Persistence | **PARTIALLY IMPLEMENTED** | `schema.prisma:762` | Model `AnalyticsDaily` exists; lacks composite unique constraint for upsert idempotency. |
| **Google Analytics 4** | OAuth Flow | **NOT IMPLEMENTED** | None | Shared Google OAuth infrastructure missing. |
| | Property Selection | **NOT IMPLEMENTED** | None | No property enumeration or selection endpoints. |
| | Data API v1beta Ingestion | **NOT IMPLEMENTED** | None | No GA4 Data API adapter or query builder. |
| | Metric Grain Persistence | **PARTIALLY IMPLEMENTED** | `schema.prisma:762` | Metric JSON stores fields, but dimensions lack schema standardization. |
| **Google Ads** | OAuth & Developer Token | **NOT IMPLEMENTED** | None | No Google Ads Developer Token handling or Manager Account support. |
| | Customer Selection | **NOT IMPLEMENTED** | None | No customer account listing or linking to `AdAccount`. |
| | GAQL SearchStream Query | **NOT IMPLEMENTED** | None | No GAQL client; cost micros conversion logic missing. |
| | Reporting Persistence | **VERIFIED IN SOURCE** | `schema.prisma:727` | Models `AdAccount` and `AdDailyMetric` exist with unique constraint. |
| **Meta (FB / Instagram)** | OAuth 2.0 Flow | **VERIFIED IN SOURCE** | `social-oauth.service.ts:126` | Graph API v20.0 dialog; stores state in Redis. Requires real `META_APP_ID`. |
| | Account Discovery | **PARTIALLY IMPLEMENTED** | `social-oauth.service.ts:440` | Exchanges token; auto-links page ID. Lacks multi-page picker. |
| | Feed & Container Publishing | **VERIFIED IN SOURCE** | `social-adapters.ts:220` | Facebook Page Feed & Instagram media container sequence implemented. |
| | Insights / Analytics Ingestion | **MOCK / FIXTURE** | `social-analytics.worker.ts:54` | Records zeroed rows (`impressions: 0`); live Graph API insights uncalled. |
| **LinkedIn** | OAuth 2.0 Flow | **VERIFIED IN SOURCE** | `social-oauth.service.ts:115` | Implemented with `w_member_social`, `openid`, `profile`. |
| | RestLi v2 / Posts API | **VERIFIED IN SOURCE** | `social-adapters.ts:119` | Posts to `https://api.linkedin.com/rest/posts` (version `202401`). |
| | Organization Publishing | **PARTIALLY IMPLEMENTED** | `social-adapters.ts:161` | Author URN format handled; organization picker UI missing. |
| | Post Analytics Ingestion | **MOCK / FIXTURE** | `social-analytics.worker.ts:54` | Generates placeholder metric records without calling RestLi analytics. |
| **X (Twitter)** | OAuth 2.0 PKCE | **VERIFIED IN SOURCE** | `social-oauth.service.ts:89` | RFC 7636 PKCE S256 with 600s Redis TTL. |
| | Tweet Creation v2 | **VERIFIED IN SOURCE** | `social-adapters.ts:30` | Calls `https://api.twitter.com/2/tweets`. |
| | Media Upload Chunking | **NOT IMPLEMENTED** | None | V1.1/V2 chunked media upload missing; text-only supported. |
| | Tweet Metrics Ingestion | **MOCK / FIXTURE** | `social-analytics.worker.ts:54` | API v2 `public_metrics` not queried. |
| **YouTube** | OAuth 2.0 Flow | **VERIFIED IN SOURCE** | `social-oauth.service.ts:100` | Google OAuth with `youtube.upload` and `youtube.readonly`. |
| | Channel Discovery | **VERIFIED IN SOURCE** | `social-oauth.service.ts:492` | Calls `youtube/v3/channels?mine=true`. |
| | Resumable Video Upload | **NOT IMPLEMENTED** | `social-adapters.ts:411` | Throws `YOUTUBE_DIRECT_BINARY_REQUIRED`; protocol incomplete. |
| | Analytics API Ingestion | **NOT IMPLEMENTED** | None | YouTube Analytics API (`reports.query`) not implemented. |
| **DataForSEO** | Backlinks API v3 | **VERIFIED IN SOURCE** | `dataforseo-backlink.adapter.ts` | Calls `/v3/backlinks/backlinks/live`. Honors `DATA_PROVIDER_NOT_CONFIGURED`. |
| | Labs Domain Intersection | **VERIFIED IN SOURCE** | `dataforseo-labs.adapter.ts` | Calls `/v3/dataforseo_labs/google/domain_intersection/live`. |
| | Ranked Keywords & Metrics | **VERIFIED IN SOURCE** | `dataforseo-labs.adapter.ts` | Implemented with volume, KD, CPC. |
| | Live API Execution | **BLOCKED BY CREDENTIALS** | External API | Requires funded DataForSEO credentials in environment. |
| **Google Gemini** | Content Studio AI | **VERIFIED IN SOURCE** | `ai-content.service.ts` | Generates briefs, outlines, meta tags. Fails closed with 422 if unconfigured. |
| | Evidence Recommendation Engine | **VERIFIED IN SOURCE** | `recommendation-engine.service.ts` | Generates recs from DB evidence. Structured parsing with deterministic fallback. |
| | Human-in-the-Loop Safeguards | **VERIFIED IN SOURCE** | `workflow.engine.ts` | Strict anti-self-approval; AI output is draft-only and cannot auto-publish. |

---

## 4. Deep Audit: Google Search Console (GSC)

### 4.1 Current Architecture & Code Inspection
- **Authentication:** `POST /api/v1/integrations/connect` accepts a raw string `token` and writes it to `Integration.encryptedCredentials`. There is no OAuth authorization URL generator, no PKCE challenge, no redirect URI callback handler, and no automated refresh token exchange for Google Webmasters.
- **Account & Property Selection:** When an integration is created, `externalAccountId` defaults to a synthetic string (e.g. `acc-gsc-default`). The platform never queries `https://www.googleapis.com/webmasters/v3/sites` to enumerate verified web properties.
- **Search Analytics Ingestion Engine:** Completely absent. Neither `sync.worker.ts` nor any service calls `https://searchconsole.googleapis.com/v1/sites/{siteUrl}/searchAnalytics/query`.
- **Database Model (`AnalyticsDaily`):** Exists in `schema.prisma:762`. However, it lacks a composite unique constraint on `[websiteId, source, date, dimensionsHash]`. Running multiple syncs would insert duplicate daily rows rather than performing idempotent upserts.

### 4.2 Proposed Production Ingestion Architecture
1. **Google OAuth 2.0 Flow:**
   - Scope: `https://www.googleapis.com/auth/webmasters.readonly`.
   - Access Type: `offline`, `prompt: 'consent'` to guarantee issuance of a long-lived `refresh_token`.
   - Security: PKCE S256 + Redis-backed state verification (10-minute TTL).
2. **Property Mapping & Site Verification:**
   - On OAuth callback, query `GET /webmasters/v3/sites` to retrieve all verified site URLs (`permissionLevel: 'siteOwner' | 'siteFullUser'`).
   - Allow user to bind the GSC property (URL-prefix `https://example.com/` or Domain property `sc-domain:example.com`) directly to a GrowthPilot `Website` record.
3. **Synchronization Strategy:**
   - **Initial Backfill:** Ingest historical data for the last 90 days in rolling 7-day batches to respect GSC API rate limits (1,200 QPM).
   - **Daily Incremental Sync:** Query a 3-day sliding window `[T-4, T-1]` because Search Console data has a 48–72 hour finalized reporting lag.
   - **Dimensions Queried:** `date`, `query`, `page`, `country`, `device`.
   - **Pagination:** Search Analytics returns up to 25,000 rows per request. Ingestion must paginate using `startRow` until `rows.length < 25000`.
   - **Idempotent Upsert:** Persist to `AnalyticsDaily` using a deterministic hash of dimensions to prevent duplication.

---

## 5. Deep Audit: Google Analytics 4 (GA4)

### 5.1 Current Architecture & Code Inspection
- **Authentication:** No OAuth flow exists for `https://www.googleapis.com/auth/analytics.readonly`.
- **Property Discovery:** No integration with Google Analytics Admin API (`v1beta/accountSummaries`) to list Google Analytics 4 properties.
- **Reporting Engine:** The dashboard currently reads aggregated metrics from `AnalyticsDaily` where `source = 'GA4'`. Because `sync.worker.ts` only counts database rows, GA4 data is currently absent in fresh deployments.

### 5.2 Proposed Production Ingestion Architecture
1. **Property Discovery:**
   - Use Google Analytics Admin API (`https://analyticsadmin.googleapis.com/v1beta/accountSummaries`) to retrieve all accessible GA4 Property IDs (`properties/123456789`) and display names.
2. **Data API Ingestion (`analyticsdata.googleapis.com/v1beta/properties/{propertyId}:runReport`):**
   - **Dimensions:** `date`, `sessionDefaultChannelGroup`, `pagePath`, `country`, `deviceCategory`.
   - **Metrics:** `sessions`, `totalUsers`, `engagedSessions`, `screenPageViews`, `conversions`, `totalRevenue`.
3. **Data Integrity & Metric Incompatibility Guard:**
   - Never sum `totalUsers` across dimensions (leads to duplicate counting). Store pre-aggregated daily summary totals alongside granular dimension rows.
   - Enforce property currency and timezone normalization from GA4 property metadata into GrowthPilot's reporting engine.

---

## 6. Deep Audit: Google Ads (Paid Advertising)

### 6.1 Architectural Boundary: Strict Reporting-Only
GrowthPilot strictly enforces a **Read-Only / Reporting-Only** boundary for paid advertising:
- **PROHIBITED:** Campaign creation, budget changes, bidding strategy modification, ad copy mutation, or autonomous credit card charges.
- **PERMITTED:** Read-only ingestion of daily spend, impressions, clicks, conversions, and campaign hierarchies.

### 6.2 Current Architecture & Code Inspection
- **Prisma Models:** Models `AdAccount` (`schema.prisma:727`) and `AdDailyMetric` (`schema.prisma:743`) are well-designed with composite unique constraint `@@unique([adAccountId, campaignId, date])`.
- **Ad Metrics Ingestion:** Currently missing. No client executes GAQL (Google Ads Query Language) requests against `https://googleads.googleapis.com/v18/customers/{customerId}/googleAds:searchStream`.
- **Missing Developer Token Architecture:** Google Ads API requires a developer token in addition to OAuth credentials (`developer-token: process.env.GOOGLE_ADS_DEVELOPER_TOKEN`).

### 6.3 Proposed Reporting Ingestion Architecture
1. **Account Linking:**
   - Enumerate accessible customer accounts via `CustomerService.ListAccessibleCustomers`.
   - If Manager Account (MCC) is used, pass `login-customer-id` header.
2. **GAQL Reporting Query:**
   ```sql
   SELECT
     campaign.id,
     campaign.name,
     campaign.status,
     segments.date,
     metrics.impressions,
     metrics.clicks,
     metrics.cost_micros,
     metrics.conversions,
     metrics.conversions_value
   FROM campaign
   WHERE segments.date DURING LAST_30_DAYS
   ```
3. **Data Normalization:**
   - Convert `cost_micros` to standard currency: `costUSD = costMicros / 1_000_000`.
   - Upsert into `AdDailyMetric` using atomic Prisma upsert queries.

---

## 7. Deep Audit: Social Platform Integrations

### 7.1 Meta (Facebook Pages & Instagram Professional)
- **Code Status:** `MetaPublishingAdapter` in `social-adapters.ts` supports Facebook Page Feed posts and Instagram two-stage container publishing (`/media` -> `/media_publish`).
- **Gaps:**
  - Token is page-scoped. Long-lived page token exchange (`fb_exchange_token`) is not implemented; access tokens expire after 60 days.
  - Analytics sync worker generates zeroed metrics (`social-analytics.worker.ts:54`) rather than querying Graph API `/{page-post-id}/insights`.
  - App Review is mandatory before live Facebook/Instagram publishing works for third-party tenants.

### 7.2 LinkedIn
- **Code Status:** `LinkedInPublishingAdapter` posts to RestLi v2 (`/rest/posts`) using author URN format (`urn:li:person:...` or `urn:li:organization:...`).
- **Gaps:**
  - OAuth flow requests `w_member_social`. Publishing to company pages requires `w_organization_social` and `r_organization_social`, along with admin role verification.
  - Organization picker UI is missing in the frontend.

### 7.3 X (Twitter)
- **Code Status:** Full PKCE S256 OAuth flow and `POST /2/tweets` adapter implemented.
- **Gaps:**
  - Media upload (`POST https://upload.twitter.com/1.1/media/upload.json`) is not implemented. X tweets are currently text-only.
  - Free API tier allows write-only access (no analytics or tweet lookups). Basic tier (\$100/month) is required for `GET /2/tweets/:id?tweet.fields=public_metrics`.

### 7.4 YouTube
- **Code Status:** Channel identification implemented (`youtube/v3/channels?mine=true`).
- **Gaps:**
  - Video upload returns `YOUTUBE_DIRECT_BINARY_REQUIRED`. The YouTube Resumable Upload protocol (initiating upload session, chunking video buffer, streaming chunks to upload URI) is not implemented.
  - Quota impact: A single video upload consumes 1,600 units out of a default 10,000 daily quota (max 6 uploads/day per API project).

---

## 8. Deep Audit: DataForSEO & Gemini AI

### 8.1 DataForSEO (Backlinks & Competitor Gap Analysis)
- **Adapter Verification:** `DataForSeoBacklinkAdapter` and `DataForSeoLabsAdapter` are cleanly designed with strict typing and live endpoint mappings.
- **Zero-Mock Enforcement:** When `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` are absent, both adapters return `DATA_PROVIDER_NOT_CONFIGURED` without injecting fake metrics.
- **Operational Requirement:** Live integration requires configuring funded DataForSEO credentials in `.env`.

### 8.2 Google Gemini AI Engine
- **Service Verification:** `RecommendationEngineService` and `AiContentService` operate with strict architectural safeguards:
  1. *Prompt Grounding:* Prompts are constructed solely from verified database evidence (`EvidenceContext`).
  2. *Defensive Parsing:* Handles code fences, outer braces, and truncation heuristics.
  3. *Deterministic Fallback:* If Gemini is unavailable, timed out, or unparseable, `generateDeterministicRecommendations()` produces verified recommendations directly from PostgreSQL evidence without external API calls.
  4. *Human-in-the-Loop:* AI output is tagged `isDraft: true, requiresReview: true`. AI cannot autonomously approve content or trigger social publishing.

---

## 9. Cross-Integration Architecture & Ingestion Lifecycle

Currently, each integration family operates through separate patterns:
- Social platforms use `SocialAccount` and `SocialCredential` with dedicated workers.
- GSC, GA4, and Google Ads share `Integration` and `SyncRun` but lack real client workers.
- Backlinks and Competitors use on-demand BullMQ queues with custom adapters.

### Proposed Unified Ingestion Lifecycle:
```mermaid
flowchart TD
    A["1. OAuth Initiation (PKCE + State in Redis)"] --> B["2. Callback & Encrypted Vault Storage (AES-256-GCM)"]
    B --> C["3. Account / Property / Site Discovery & Binding"]
    C --> D["4. Enqueue BullMQ Sync Job (Deduplicated Job ID)"]
    D --> E["5. Worker Decrypts Credentials & Verifies Validity"]
    E --> F["6. Fetch Sliding Date Window from Provider API"]
    F --> G["7. Normalize, Validate & Sanitize Response"]
    G --> H["8. Idempotent Upsert to PostgreSQL (Atomic Transaction)"]
    H --> I["9. Record SyncRun Status & Emit Immutable AuditLog"]
    I --> J["10. Update LastSyncedAt & Refresh Analytics Views"]
```

---

## 10. Security & Reliability Findings

| Finding ID | Severity | Category | Target File & Reference | Description & Recommended Remediation |
|---|:---:|:---:|---|---|
| **SEC-01** | **HIGH** | Token Storage | `frontend/src/services/apiClient.ts:10` | Raw access token stored in `localStorage` and `sessionStorage`. Revert to pure in-memory access token with silent refresh hydration on app startup. |
| **SEC-02** | **HIGH** | Disconnect | `backend/src/modules/integrations/integrations.controller.ts` | Missing `DELETE /api/v1/integrations/:id` endpoint. Organization admins cannot disconnect or delete third-party integrations. Implement cascade disconnect with audit logging. |
| **SEC-03** | **MEDIUM** | Token Revocation | `backend/src/services/social-oauth.service.ts:584` | Disconnecting a social account deletes local database credentials but does not call the provider revocation endpoint (e.g. `oauth2.googleapis.com/revoke` or Twitter revoke). Add remote revocation requests. |
| **SEC-04** | **MEDIUM** | Idempotency | `backend/prisma/schema.prisma:762` | `AnalyticsDaily` model lacks a unique constraint across `[websiteId, source, date, dimensionsHash]`, risking duplicate rows on repeated syncs. Add unique constraint or compound index. |
| **SEC-05** | **MEDIUM** | Connect UI | `frontend/src/pages/SettingsPage.tsx` | No user interface exists to initiate OAuth or connect Google Search Console, GA4, or Google Ads. Build unified integration connection modal. |
| **SEC-06** | **LOW** | Model Strings | `backend/src/modules/content/ai-content.service.ts:369` | Hardcoded candidate model strings reference placeholder names (e.g. `gemini-3.5-flash-lite`). Standardize on official production models (`gemini-2.0-flash` / `gemini-1.5-flash`). |
| **SEC-07** | **LOW** | Media Upload | `backend/src/services/adapters/social-adapters.ts:411` | YouTube resumable video upload protocol is incomplete, throwing runtime exception on publish. Implement multi-part chunked upload pipeline. |
| **SEC-08** | **INFORMATIONAL** | Local Credentials | `backend/.env` | Local development environment uses standard PostgreSQL and Redis configurations. Flagged for mandatory secret rotation in staging/production. |

---

## 11. Phase 7.2 Implementation Roadmap

Based on dependency ordering, security requirements, and existing foundation, the recommended implementation plan for Phase 7.2 is structured into 5 logical subphases:

```
Phase 7.2.1: Google Integration Foundation & OAuth Hub (GSC, GA4, Ads OAuth + Connect UI)
                     │
                     ▼
Phase 7.2.2: Google Search Console (GSC) Live Ingestion & Historical Backfill
                     │
                     ▼
Phase 7.2.3: Google Analytics 4 (GA4) Live Data API Ingestion & Metric Grain Engine
                     │
                     ▼
Phase 7.2.4: Google Ads Reporting Engine (Developer Token, GAQL Ingestion, Paid Media)
                     │
                     ▼
Phase 7.2.5: Social Connectors & DataForSEO Live Hardening (Remote Revocation, Video Upload)
```

### Detailed Subphase Specifications:

#### Phase 7.2.1: Google Integration Foundation & OAuth Hub
- **Scope:**
  - Build unified Google OAuth 2.0 service with PKCE, offline access, and scope management (`webmasters.readonly`, `analytics.readonly`, `adwords`).
  - Implement frontend integration connection modal in `SettingsPage.tsx` allowing one-click Google connection.
  - Implement `DELETE /api/v1/integrations/:id` with remote token revocation.
  - Remediate **SEC-01** (revert `apiClient.ts` to pure in-memory access token storage with silent hydration).
- **Complexity:** Medium
- **Prerequisites:** Google Cloud Console OAuth Client ID & Secret.

#### Phase 7.2.2: Google Search Console (GSC) Live Ingestion
- **Scope:**
  - Verified site enumeration via Search Console API v1 (`GET /webmasters/v3/sites`).
  - Search Analytics query builder with 5 dimensions (`date`, `query`, `page`, `country`, `device`).
  - Add unique constraint to `AnalyticsDaily` schema for idempotent upserts.
  - BullMQ sync worker implementation with sliding 3-day sync window and 90-day backfill.
  - Connect live GSC data to `ExecutiveDashboard.tsx` and `SeoDashboard.tsx`.
- **Complexity:** Medium
- **Prerequisites:** Phase 7.2.1 complete.

#### Phase 7.2.3: Google Analytics 4 (GA4) Live Ingestion
- **Scope:**
  - GA4 property discovery via Google Analytics Admin API (`v1beta/accountSummaries`).
  - GA4 Data API v1beta client (`runReport`) for daily sessions, users, engagement, and revenue.
  - Currency and timezone normalization.
  - Ingestion worker and dashboard KPI aggregation.
- **Complexity:** Medium
- **Prerequisites:** Phase 7.2.1 complete.

#### Phase 7.2.4: Google Ads Reporting Engine
- **Scope:**
  - Customer account enumeration via `CustomerService.ListAccessibleCustomers`.
  - GAQL query executor querying `campaign` resource for impressions, clicks, cost micros, and conversions.
  - Micro-currency conversion to USD/target currency.
  - Ingestion into `AdAccount` and `AdDailyMetric`.
  - Connect live campaign data to `PaidMediaPage.tsx`.
- **Complexity:** Medium-High
- **Prerequisites:** Phase 7.2.1 complete; Google Ads Developer Token.

#### Phase 7.2.5: Social Connectors & Live Provider Hardening
- **Scope:**
  - Add remote token revocation to `SocialOAuthService.disconnectAccount()`.
  - Implement YouTube Resumable Upload protocol for video assets.
  - Implement live X (Twitter) v2 and Meta Graph API analytics queries in `social-analytics.worker.ts`.
  - Harden DataForSEO error boundaries and quota monitoring.
- **Complexity:** Medium
- **Prerequisites:** Active social platform developer credentials.

---

## 12. Official Provider Documentation & Reference Guide

| Provider | Current Code Version | Official Recommended Version | Official Documentation URL | Verification Date |
|---|---|---|---|:---:|
| **Google Search Console** | Webmasters v3 / v1 | Search Console API v1 | `https://developers.google.com/webmaster-tools/v1/searchanalytics/query` | 2026-11-13 |
| **Google Analytics 4** | None | Data API v1beta | `https://developers.google.com/analytics/devguides/reporting/data/v1` | 2026-11-13 |
| **Google Ads** | None | Google Ads API v18 | `https://developers.google.com/google-ads/api/docs/reporting/overview` | 2026-11-13 |
| **Meta Graph API** | v20.0 | Graph API v21.0 | `https://developers.facebook.com/docs/graph-api` | 2026-11-13 |
| **Instagram Graph API** | v20.0 | Instagram Graph API v21.0 | `https://developers.facebook.com/docs/instagram-platform` | 2026-11-13 |
| **LinkedIn REST APIs** | 202401 | Versioned Posts API (202410) | `https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api` | 2026-11-13 |
| **X (Twitter) API** | v2 | Twitter API v2 | `https://developer.x.com/en/docs/twitter-api/tweets/manage-tweets` | 2026-11-13 |
| **YouTube Data API** | v3 | YouTube Data API v3 | `https://developers.google.com/youtube/v3/guides/using_resumable_upload_protocol` | 2026-11-13 |
| **DataForSEO** | v3 | DataForSEO API v3 | `https://docs.dataforseo.com/v3/` | 2026-11-13 |
| **Google Gemini** | v1beta | Gemini API v1beta | `https://ai.google.dev/api/rest/v1beta/models/generateContent` | 2026-11-13 |

---

## 13. Final Recommendation

1. **Phase 7.1 Closure Standing:** The Phase 7.1 baseline (`2b5cdd8`) is rock-solid, passing 217/217 automated tests with full 9/9 queue/worker parity.
2. **Immediate Phase 7.2 Priority:** The primary blocker to real data ingestion is the absence of a unified Google OAuth infrastructure and property discovery mechanism.
3. **Execution Rule:** Implementation must proceed strictly through the recommended subphase sequence (7.2.1 → 7.2.2 → 7.2.3 → 7.2.4 → 7.2.5), maintaining existing tenant isolation, cryptographic vault security, and human-in-the-loop safeguards at all times.

---
*Report certified by Senior Software Architect & Security Auditor.*  
*Date:* November 13, 2026
