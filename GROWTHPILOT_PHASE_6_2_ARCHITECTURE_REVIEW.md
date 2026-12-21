# GrowthPilot — Phase 6.2 Architecture Review & Implementation Plan
## Evidence-Based AI Recommendations Engine

**Document Status:** READ-ONLY ARCHITECTURE REVIEW & BLUEPRINT  
**Audit Timestamp:** 2026-11-13  
**Review Target:** Phase 6.2 — Evidence-Based AI Recommendations  
**Codebase Base:** GrowthPilot v1.0 (Phase 1–6.1 Complete & Verified)  
**Security Mode:** STRICT READ-ONLY (No code, database, migration, or environment modifications)

---

## 1. Executive Summary & Audit Classification Matrix

Phase 6.2 aims to transform GrowthPilot's recommendation layer from a static prototype into an **automated, evidence-based AI reasoning engine**. Currently, the system contains a single seeded recommendation record, a basic accept/dismiss decision endpoint, and an AI drafting service (`AiContentService`), but **no automated pipeline exists to synthesize recommendations from real technical SEO issues, backlink changes, and crawl data**.

### Audit Classification Matrix

| Subsystem / Feature | Current Codebase State | Exact File Location | Classification |
| :--- | :--- | :--- | :---: |
| **Recommendation Prisma Model** | Basic model with `type`, `impactHypothesis`, `effort`, `confidence`, `evidence`, `suggestedAction`, `status` | `backend/prisma/schema.prisma:839` | **PARTIALLY VERIFIED** |
| **Recommendation Decision API** | `POST /api/v1/ai/recommendations/:id/decision` creates a `Task` when `ACCEPTED` | `backend/src/modules/ai/ai.controller.ts:40` | **VERIFIED** |
| **Recommendation Listing API** | `GET /api/v1/ai/recommendations` lists records for `req.user.organizationId` | `backend/src/modules/ai/ai.controller.ts:28` | **VERIFIED** |
| **Recommendation Generation Engine** | No automated service, queue, or prompt exists to generate recommendations | Missing | **NOT IMPLEMENTED** |
| **SEO Crawler Data Source** | 86 real crawl runs, 22 real SEO issues with rule keys, URLs, and evidence in DB | `backend/src/modules/crawler/` | **VERIFIED** |
| **Backlink Intelligence Data Source** | Real backlink entities, `BacklinkHistory` transitions, and aggregated analytics | `backend/src/repositories/backlink.repository.ts` | **VERIFIED** |
| **Google Search Console & GA4 Data** | Schema exists (`analytics_daily`), but table has 0 rows; API uses static/random fallbacks | `backend/src/modules/analytics/analytics.controller.ts:102` | **PARTIALLY VERIFIED** (Schema real, data fallback) |
| **Google Ads Data Source** | `adMetrics` is empty; API returns randomized numbers and hardcoded campaign arrays | `backend/src/modules/analytics/analytics.controller.ts:149` | **UI-ONLY / MOCK FALLBACK** |
| **AI Provider Integration** | `AiContentService` connects to Google Gemini (`gemini-3.5-flash-lite`) with key sanitization & retries | `backend/src/modules/content/ai-content.service.ts:363` | **VERIFIED** |
| **BullMQ Queue & Worker for Recs** | No queue (`recommendation-queue`) or worker exists | Missing | **NOT IMPLEMENTED** |
| **RBAC on Decisions** | Any authenticated user can accept/dismiss; no role check (`requireRoles`) | `backend/src/modules/ai/ai.controller.ts:40` | **PARTIALLY VERIFIED** |
| **Audit Logging on Decisions** | No `AuditRepository.log()` call when recommendation is accepted or dismissed | `backend/src/modules/ai/ai.controller.ts:55` | **NOT IMPLEMENTED** |
| **Frontend Recommendations Feed** | `AiAssistantPage.tsx` renders recommendations feed with Accept/Dismiss buttons | `frontend/src/pages/AiAssistantPage.tsx:92` | **VERIFIED** |
| **Evidence Inspection Drawer in UI** | UI only displays JSON text/strings; no interactive evidence explorer | `frontend/src/pages/AiAssistantPage.tsx` | **NOT IMPLEMENTED** |

---

## 2. Existing Architecture & Baseline Findings

### 2.1 Prisma Data Model Inspection
Located in [`backend/prisma/schema.prisma:839-858`](file:///C:/Users/rishabh/.gemini/antigravity/scratch/growthpilot/backend/prisma/schema.prisma#L839-L858):
```prisma
model Recommendation {
  id               String       @id @default(uuid())
  organizationId   String       @map("organization_id")
  websiteId        String?      @map("website_id")
  type             String       // SEO_IMPROVEMENT, AD_PACING, CONTENT_GAP, KEYWORD_OPPORTUNITY
  impactHypothesis String       @map("impact_hypothesis")
  effort           String       // LOW, MEDIUM, HIGH
  confidence       Decimal      @db.Decimal(3, 2) // 0.00 to 1.00
  evidence         Json         @default("{}")
  suggestedAction  String       @map("suggested_action")
  status           String       @default("PENDING") // PENDING, ACCEPTED, DISMISSED
  ownerId          String?      @map("owner_id")
  createdAt        DateTime     @default(now()) @map("created_at")

  organization     Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  website          Website?     @relation(fields: [websiteId], references: [id], onDelete: SetNull)
  owner            User?        @relation("RecommendationOwner", fields: [ownerId], references: [id], onDelete: SetNull)

  @@map("recommendations")
}
```

#### Database Schema Findings:
1. **Missing Performance Indexes:** There are no compound indexes on `[organizationId, status]`, `[websiteId, status]`, or `[createdAt]`. Under high volume, recommendation filtering will trigger sequential table scans.
2. **Missing Essential Fields:**
   - No `title`: Only `suggestedAction` exists; UI lacks a distinct headline.
   - No `category`: `type` combines domain and purpose, but cannot differentiate sub-domains (e.g. `TECHNICAL_SEO` vs `LINK_BUILDING`).
   - No `dismissedReason`: When a user clicks "Dismiss", the rationale is discarded.
   - No `decisionDate`: No timestamp records when the recommendation was accepted or dismissed.
   - No `acceptedTaskId`: Although a `Task` is created upon acceptance, `recommendation.acceptedTaskId` is not stored, severing relational navigation.
   - No `deduplicationFingerprint`: No hash or composite key prevents identical recommendations from being re-generated repeatedly.

### 2.2 Recommendation Controller & Decision Workflow
Located in [`backend/src/modules/ai/ai.controller.ts`](file:///C:/Users/rishabh/.gemini/antigravity/scratch/growthpilot/backend/src/modules/ai/ai.controller.ts):
- **Listing (`GET /api/v1/ai/recommendations`):**
  Queries `prisma.recommendation.findMany({ where: { organizationId: orgId }, include: { website: true }, orderBy: { createdAt: 'desc' } })`.
  - *Gap:* Ignores `websiteId`, `status`, `type`, `page`, and `limit` query parameters.
- **Decision (`POST /api/v1/ai/recommendations/:id/decision`):**
  Validates `where: { id, organizationId: req.user.organizationId }`. If `decision === 'ACCEPTED'`, runs transaction creating a `Task` in `prisma.task.create(...)`.
  - *Gap:* Does not check RBAC roles (viewer or read-only users can accept recommendations).
  - *Gap:* Does not emit audit log entries to `audit_logs`.
  - *Gap:* Does not link `Task.linkedEntityId` or update `recommendation.acceptedTaskId`.

### 2.3 Existing AI Integration
Located in [`backend/src/modules/content/ai-content.service.ts`](file:///C:/Users/rishabh/.gemini/antigravity/scratch/growthpilot/backend/src/modules/content/ai-content.service.ts):
- **Provider Status:** Configured via `GEMINI_API_KEY` (`gemini-3.5-flash-lite`).
- **Resilience:** Implements `fetchWithTimeoutAndRetry` (15s timeout, exponential backoff) and candidate model failover (`gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-flash-latest`).
- **Security:** Redacts API keys from error messages and logs.
- *Gap:* Specifically tailored for copy drafting (`BRIEF`, `OUTLINE`, `TITLE_SUGGESTIONS`, `META_DESCRIPTION`). Contains **no prompt templates, structured output parser, or Zod validation for diagnostic data evaluation**.

### 2.4 Available Empirical Data Sources vs Mock Fallbacks
An inspection of PostgreSQL records revealed:
- **Verified Real Data Sources:**
  - `SeoIssue` (22 records): Contains real crawl violations (`ruleKey`, `url`, `severity`, `evidence` like `{ length: 178 }`, `{ statusCode: 500 }`).
  - `CrawlRun` (86 records) & `CrawlPage`: Complete page crawl depth, status codes, H1s, load times.
  - `Backlink` (8 records) & `BacklinkHistory` (8 records): Real active/lost status, `relAttribute`, `anchorCategory`, and verification history.
  - `Keyword` (2 records): Target keywords with search intent and priority.
- **Fallback / Mock Data Sources (Must be addressed):**
  - `AnalyticsDaily` (`analytics_daily` table): **0 records**.
  - `analytics.controller.ts`: When `analytics_daily` is empty, returns hardcoded or randomized metrics (`clicks: Math.floor(600 + Math.random() * 200)`, topQueries static array).
  - Recommendations **must not** base evidence on randomized fallback numbers. They must be grounded in verified database facts.

---

## 3. Gap Analysis: Requirements for True Evidence-Based Recommendations

To transition from static prototype to production-grade enterprise intelligence, Phase 6.2 must resolve five core architectural gaps:

```mermaid
flowchart TD
    subgraph Current Gaps
        G1["Single Seeded Rec in DB (rec-01)"]
        G2["No Automated Generation Trigger or Worker"]
        G3["No Evidence Linking to Real Entities"]
        G4["Analytics Endpoint Returns Math.random Fallbacks"]
        G5["No Re-generation Deduplication Logic"]
    end
    subgraph Phase 6.2 Solution
        S1["Deterministic Evidence Collector"]
        S2["Structured Gemini Reasoning Prompt with Zod Schema"]
        S3["BullMQ recommendation-queue & Worker"]
        S4["Traceable Entity Foreign Keys & Evidence Drawer"]
        S5["Deduplication Fingerprinting (7-day Cooldown)"]
    end
    G1 --> S1
    G2 --> S3
    G3 --> S4
    G4 --> S1
    G5 --> S5
    S1 --> S2
    S2 --> S3
```

1. **Deterministic Pre-AI Context Assembly:** Raw DB records must be queried, filtered by tenant/website, aggregated, and formatted into an evidence payload *before* touching the LLM.
2. **Strict Hallucination Guards via Zod Validation:** The LLM must return structured JSON conforming to a strict schema. The system must validate that cited URLs and issue keys actually exist in the evidence payload.
3. **Traceability:** The `evidence` field must not just contain unstructured text, but explicit entity IDs (e.g. `issueIds: ["...", "..."]`, `backlinkIds: ["..."]`, `sampleUrls: ["..."]`).
4. **Calculated Confidence & Impact Scoring:** Confidence must be grounded in empirical factors:
   - Severity of detected issues (Critical = high confidence).
   - Verification status of backlinks (Verified Lost = high confidence).
   - Sample size of crawl data (Higher crawl coverage = higher confidence).
5. **Bidirectional Task Integration & Audit Logging:** Accepting a recommendation must update `recommendation.status = 'ACCEPTED'`, set `recommendation.acceptedTaskId = task.id`, set `task.linkedEntityType = 'RECOMMENDATION'`, `task.linkedEntityId = rec.id`, and record an immutable audit log.

---

## 4. Proposed Phase 6.2 Architecture & Data Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as SEO Specialist / Admin
    participant UI as Backlink & AI UI
    participant API as AI / Recommendations Controller
    participant Repo as Recommendation Repository
    participant Queue as BullMQ recommendation-queue
    participant Worker as Recommendation Worker
    participant Collector as Evidence Collector Service
    participant LLM as Google Gemini (gemini-3.5-flash)
    participant DB as PostgreSQL (Prisma ORM)

    User->>UI: Clicks "Generate Recommendations"
    UI->>API: POST /api/v1/websites/:id/recommendations/generate
    API->>Repo: verifyWebsiteOwnership(websiteId, orgId)
    API->>Queue: addRecommendationJob({ websiteId, orgId, categories })
    API-->>UI: HTTP 202 Accepted { jobId, status: "QUEUED" }

    Queue->>Worker: Process Job
    Worker->>Collector: collectWebsiteEvidence(websiteId, orgId)
    Collector->>DB: Query SeoIssue (Critical/High), Lost Backlinks, Slow Pages, Keywords
    DB-->>Collector: Verified Entity Facts
    Collector-->>Worker: Structured Evidence Context

    Worker->>LLM: Prompt with Evidence Context + Zod JSON Schema
    LLM-->>Worker: Structured Candidate Recommendations
    Worker->>Worker: Validate Zod Schema & Verify Evidence Citations
    Worker->>Repo: Upsert Non-Duplicate Recommendations with Evidence JSON
    Repo->>DB: INSERT into recommendations (status: PENDING)
    Worker-->>Queue: Job Completed

    User->>UI: View Recommendations Feed & Evidence Drawer
    UI->>API: GET /api/v1/websites/:id/recommendations
    API-->>UI: Return Enriched Recommendations
    User->>UI: Clicks "Accept & Create Task"
    UI->>API: POST /api/v1/recommendations/:id/decision { decision: "ACCEPTED" }
    API->>DB: UPDATE recommendation + INSERT task + INSERT auditLog (Atomic TX)
    API-->>UI: HTTP 200 OK { recommendation, createdTask }
```

---

## 5. Detailed Database Schema Evolution

A non-destructive Prisma migration (`20261113160000_phase6_2_evidence_recommendations`) will extend the existing `Recommendation` model and add compound indexes.

### 5.1 Updated Prisma Model
```prisma
model Recommendation {
  id                      String       @id @default(uuid())
  organizationId          String       @map("organization_id")
  websiteId               String       @map("website_id")
  title                   String       @default("") // Short action-oriented title
  category                String       @default("SEO") // TECHNICAL_SEO, BACKLINK_RECOVERY, CONTENT_GAP, PAGE_SPEED
  type                    String       // SEO_IMPROVEMENT, AD_PACING, CONTENT_GAP, KEYWORD_OPPORTUNITY
  impactHypothesis        String       @map("impact_hypothesis")
  effort                  String       // LOW, MEDIUM, HIGH
  confidence              Decimal      @db.Decimal(3, 2) // 0.00 to 1.00
  evidence                Json         @default("{}") // Structured facts: { issueCount, issueKeys, sampleUrls, backlinkLosses, metrics }
  suggestedAction         String       @map("suggested_action")
  status                  String       @default("PENDING") // PENDING, ACCEPTED, DISMISSED
  dismissedReason         String?      @map("dismissed_reason")
  decisionDate            DateTime?    @map("decision_date")
  acceptedTaskId          String?      @map("accepted_task_id")
  deduplicationKey        String?      @map("deduplication_key") // sha256(websiteId + category + ruleKey)
  ownerId                 String?      @map("owner_id")
  createdAt               DateTime     @default(now()) @map("created_at")
  updatedAt               DateTime     @updatedAt @map("updated_at")

  organization            Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  website                 Website      @relation(fields: [websiteId], references: [id], onDelete: Cascade)
  owner                   User?        @relation("RecommendationOwner", fields: [ownerId], references: [id], onDelete: SetNull)

  @@index([organizationId, websiteId, status])
  @@index([organizationId, category])
  @@index([deduplicationKey])
  @@map("recommendations")
}
```

### 5.2 Migration & Backfill Strategy
1. `ALTER TABLE "recommendations" ADD COLUMN IF NOT EXISTS "title" TEXT NOT NULL DEFAULT '';`
2. `ALTER TABLE "recommendations" ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'SEO';`
3. Backfill `title` from `suggested_action` for existing records.
4. Backfill `website_id` for any legacy null records from the first website of the organization.
5. Create compound indexes for instant multi-tenant filtering.

---

## 6. API Design & Endpoint Contracts

All endpoints enforce tenant isolation and role validation.

### 6.1 `GET /api/v1/websites/:id/recommendations`
- **Auth:** Requires JWT. Validates `website.organizationId === req.user.organizationId`.
- **Query Params:** `status` (PENDING, ACCEPTED, DISMISSED, ALL), `category`, `effort`, `page`, `limit`.
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "items": [
        {
          "id": "rec-550e8400",
          "websiteId": "site-acme-cloud",
          "title": "Resolve 5xx Server Errors on 3 API Endpoints",
          "category": "TECHNICAL_SEO",
          "type": "SEO_IMPROVEMENT",
          "impactHypothesis": "Eliminating 5xx server errors on core endpoints will restore Googlebot crawl budget and prevent de-indexing of key service pages.",
          "effort": "HIGH",
          "confidence": 0.95,
          "evidence": {
            "source": "SEO_CRAWLER",
            "ruleKey": "HTTP_5XX_SERVER_ERROR",
            "detectedCount": 3,
            "sampleUrls": ["https://acmecloud.io/api/v1", "https://acmecloud.io/status"],
            "lastObserved": "2026-11-13T12:00:00Z"
          },
          "suggestedAction": "Inspect web server logs, resolve application crashes, and ensure upstream proxies return valid 200 responses.",
          "status": "PENDING",
          "createdAt": "2026-11-13T14:30:00Z"
        }
      ],
      "pagination": { "total": 12, "page": 1, "limit": 20, "totalPages": 1 }
    }
  }
  ```

### 6.2 `POST /api/v1/websites/:id/recommendations/generate`
- **Auth:** Requires `ORG_ADMIN`, `MARKETING_MANAGER`, or `SEO_SPECIALIST`.
- **Payload:** `{ categories?: string[], forceRefresh?: boolean }`
- **Behavior:** Enqueues job in `recommendation-queue`.
- **Response:** HTTP `202 Accepted` `{ jobId: "rec_gen_site-acme-cloud_179456200", status: "QUEUED" }`.

### 6.3 `POST /api/v1/recommendations/:id/decision`
- **Auth:** Requires `ORG_ADMIN`, `MARKETING_MANAGER`, or `SEO_SPECIALIST`.
- **Payload:** `{ decision: "ACCEPTED" | "DISMISSED", reason?: string, assigneeId?: string, dueDate?: string }`
- **Behavior:**
  - In a single Prisma `$transaction`:
    - Updates recommendation status, `decisionDate`, `dismissedReason`.
    - If `ACCEPTED`, creates a `Task` linked via `linkedEntityType: 'RECOMMENDATION'`, `linkedEntityId: rec.id`.
    - Writes immutable audit log (`RECOMMENDATION_ACCEPTED` or `RECOMMENDATION_DISMISSED`).
- **Response:** HTTP `200 OK` `{ recommendation, createdTask }`.

---

## 7. Queue & Worker Subsystem Design

### 7.1 Queue Architecture
- **Queue File:** `backend/src/queues/recommendation.queue.ts`
- **Queue Name:** `recommendation-queue`
- **Options:** `attempts: 2`, `backoff: { type: 'exponential', delay: 3000 }`.

### 7.2 Worker Architecture
- **Worker File:** `backend/src/workers/recommendation.worker.ts`
- **Worker Name:** `createRecommendationWorker()`
- **Concurrency:** 1 (LLM API rate limits require polite queue execution).
- **Execution Pipeline:**
  1. **Evidence Collection:** Query real `SeoIssue`, `Backlink` (lost links, anchor skew), `CrawlPage` (slow responses), and `Keyword` tables.
  2. **Deduplication Check:** Check existing recommendations for the same website generated within the last 7 days (`deduplicationKey`).
  3. **AI Inference:** Submit structured prompt to Gemini with evidence context.
  4. **Schema & Citation Validation:** Parse response with Zod. Discard any recommendation citing URLs not present in the evidence.
  5. **Persistence:** Batch upsert verified recommendations in PostgreSQL.

---

## 8. AI Integration & Prompt Engineering Design

### 8.1 Prompt Architecture
```typescript
const RECOMMENDATION_PROMPT = `
You are an elite Enterprise SEO & Growth Intelligence Architect.
Analyze the following VERIFIED marketing diagnostic data for website: ${evidence.domain}.

VERIFIED EMPIRICAL EVIDENCE:
- Technical SEO Crawl:
  Health Score: ${evidence.crawl.healthScore}
  Critical Issues: ${JSON.stringify(evidence.crawl.criticalIssues)}
  High Issues: ${JSON.stringify(evidence.crawl.highIssues)}
  Slow Pages (>2.5s): ${JSON.stringify(evidence.crawl.slowPages)}
- Backlink Profile:
  Total Tracked: ${evidence.backlinks.total}
  Dofollow Ratio: ${evidence.backlinks.dofollowRatio}%
  Recently Lost Backlinks: ${JSON.stringify(evidence.backlinks.recentlyLost)}
  Anchor Distribution: ${JSON.stringify(evidence.backlinks.anchorDistribution)}
- Keywords:
  Unassigned/Opportunity Keywords: ${JSON.stringify(evidence.keywords)}

RULES:
1. Every recommendation MUST cite exact items from the evidence above. Never invent URLs or metrics.
2. Formulate a testable impact hypothesis with estimated timeline (e.g. 14-30 days).
3. Assign confidence (0.50 to 0.99) strictly based on empirical signal strength.
4. Output MUST strictly match the JSON schema.
`;
```

### 8.2 Zod Output Schema
```typescript
export const RecommendationSchema = z.object({
  title: z.string().min(5).max(100),
  category: z.enum(['TECHNICAL_SEO', 'BACKLINK_RECOVERY', 'CONTENT_GAP', 'PAGE_SPEED']),
  type: z.enum(['SEO_IMPROVEMENT', 'AD_PACING', 'CONTENT_GAP', 'KEYWORD_OPPORTUNITY']),
  impactHypothesis: z.string().min(20).max(300),
  effort: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  confidence: z.number().min(0.50).max(0.99),
  evidence: z.object({
    source: z.string(),
    citedKeys: z.array(z.string()),
    sampleUrls: z.array(z.string().url()).optional(),
    metrics: z.record(z.any()).optional(),
  }),
  suggestedAction: z.string().min(10).max(500),
  actionableTask: z.object({
    title: z.string(),
    description: z.string(),
    priority: z.enum(['HIGH', 'MEDIUM', 'LOW']),
  }),
});
```

---

## 9. Frontend Requirements

The existing `AiAssistantPage.tsx` will be upgraded into an **Enterprise Growth Recommendations Hub**:

1. **Header & Trigger Bar:**
   - Website selector dropdown.
   - "Scan & Generate Recommendations" button with active queue progress spinner.
   - Category filter pills (`All`, `Technical SEO`, `Backlink Recovery`, `Content Gap`, `Page Speed`).
   - Status toggle (`Pending Review`, `Accepted Tasks`, `Dismissed`).
2. **Recommendation Cards:**
   - Action title + Category pill.
   - Confidence percentage pill (e.g. `95% Confidence`).
   - Effort badge (`Low`, `Medium`, `High`).
   - Impact Hypothesis block.
   - **Interactive Evidence Pill:** "3 Server Errors Detected (Inspect Evidence)". Clicking opens the Evidence Drawer.
   - Actions: "Accept & Create Task", "Dismiss (with Reason)".
3. **Evidence Inspection Slide-over Drawer:**
   - Displays exact URLs, status codes, crawler rule descriptions, or lost backlink details associated with the recommendation.
   - Shows timestamp of crawler or backlink verification.
4. **Task Creation Feedback:**
   - Direct link to the newly created task in the Backlog / Task board.

---

## 10. Security, Multi-Tenant Isolation & RBAC

1. **Strict Ownership Boundary:**
   - Recommendation queries must always join through `websiteId` and `organizationId`.
   - The AI context builder must **never** aggregate across websites of different tenants.
2. **RBAC Rules:**
   - Viewing recommendations: All authenticated organization members.
   - Triggering generation: `ORG_ADMIN`, `MARKETING_MANAGER`, `SEO_SPECIALIST`.
   - Accepting / Dismissing: `ORG_ADMIN`, `MARKETING_MANAGER`, `SEO_SPECIALIST`.
   - Viewers (`EXECUTIVE_VIEWER`, `ANALYST`) are read-only.
3. **Prompt Sanitization:**
   - User inputs or URLs passed into the AI prompt must be sanitized against prompt injection.
   - API keys are redacted from all error objects via `sanitizeError()`.

---

## 11. Test & Regression Strategy

### Dedicated Phase 6.2 Test Suite (`dist/tests/phase6_2.test.js`)
1. **Evidence Collection Unit Tests:** Verify real SQL queries accurately extract `SeoIssue`, `Backlink`, and `CrawlPage` facts without cross-tenant leakage.
2. **AI Mock & Zod Validation Tests:** Test schema parsing with valid and invalid LLM JSON payloads.
3. **Queue & Worker Tests:** Test BullMQ job enqueueing, execution, deduplication cooldown, and DB persistence.
4. **Decision & Task Workflow Tests:**
   - `ACCEPTED`: Verify `Task` creation with correct `linkedEntityType`, `linkedEntityId`, priority, and assignee.
   - `DISMISSED`: Verify status update and `dismissedReason`.
   - Anti-Tamper: Verify Organization B cannot decide on Organization A's recommendations (HTTP 404).
5. **Audit Logging Tests:** Verify `AuditLog` entry generated on decision.

### Non-Regression Baseline
All existing **102 leaf tests** across Phase 1, 2, 3, 4, 5, and 6.1 must continue passing with zero modifications.

---

## 12. Subphase Implementation Breakdown

To ensure clean delivery, Phase 6.2 should be executed in 4 structured subphases:

| Subphase | Scope | Expected Deliverables |
| :--- | :--- | :--- |
| **Phase 6.2.1** | **Database Migration & Repository Layer** | Extend `Recommendation` model, add indexes, create `recommendation.repository.ts` with strict tenant checks and task linking. |
| **Phase 6.2.2** | **Evidence Collector & AI Reasoning Engine** | Build `evidence-collector.service.ts`, Zod schema, and Gemini reasoning prompt templates with citation verification. |
| **Phase 6.2.3** | **BullMQ Queue, Worker & Controller** | Implement `recommendation-queue`, `recommendation.worker.ts`, generate endpoint, decision endpoint with RBAC and audit logging. |
| **Phase 6.2.4** | **Frontend Hub, Tests & Documentation** | Upgrade `AiAssistantPage.tsx` with evidence drawer and generation controls, create `phase6_2.test.ts`, run regression suite, and write report. |

---

## 13. External Dependencies & Operational Prerequisites

1. **AI API Key:** Requires `GEMINI_API_KEY` (already configured and verified in `backend/.env`).
2. **Redis Runtime:** Requires active Redis 7 daemon (running on port 6379).
3. **PostgreSQL 18:** Requires active PostgreSQL daemon (running on port 5432).
4. **Third-Party Data Notice:** Live Google Search Console and GA4 data are not required for Phase 6.2 because real evidence is abundantly sourced from PostgreSQL's verified `SeoIssue`, `CrawlPage`, `CrawlRun`, and `Backlink` records.
