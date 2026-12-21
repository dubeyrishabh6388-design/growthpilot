# GrowthPilot — Phase 4 Architecture & Technical Specification
## Content Studio & Approval Workflow Engine

**System:** GrowthPilot — Enterprise Digital Marketing Intelligence & Automation Platform  
**Target Environment:** Windows 11 Pro, Node.js v22.21.1, PostgreSQL 18.6, Redis 7.2.5 (Memurai Engine)  
**Document Path:** `docs/phase-4/PHASE_4_ARCHITECTURE.md`  
**Date:** November 12, 2026  

---

## 1. Executive Overview & Scope

Phase 4 introduces a centralized **Content Studio & Multi-Stage Approval Workflow Engine** into GrowthPilot. It enables enterprise marketing teams, agency managers, content creators, and brand editors to draft, optimize, review, approve, and schedule multi-brand content across client websites and channels while strictly adhering to tenant isolation, role-based access control, and audit compliance.

### Core Objectives
1. **Centralized Content Studio:** Unified workspace to plan, draft, and manage content across organizations, websites, and brands with search, filtering, and tag organization.
2. **Interactive Content Calendar:** Monthly and weekly editorial calendar views backed by PostgreSQL scheduling records.
3. **Enterprise Content Editor:** Markdown and rich-text drafting with SEO title/description character limits, live word counts, keyword target tracking, revision diffing, autosave with debouncing, and preview modes.
4. **Finite State Machine Approval Workflow:** Enforced status lifecycle:
   $$\text{DRAFT} \longrightarrow \text{IN\_REVIEW} \longleftrightarrow \text{CHANGES\_REQUESTED} \longrightarrow \text{APPROVED} \longrightarrow \text{PUBLISHED}$$
   With strict prevention of unauthorized self-approvals, invalid state jumps, and mandatory feedback comments.
5. **Team Collaboration & Commenting:** Contextual feedback threads between reviewers and authors with resolution flags and revision linkage.
6. **Controlled AI Content Assistance:** Backend service abstraction for SEO title suggestions, meta descriptions, content briefs, and outlines. Implements explicit `AI_NOT_CONFIGURED` state when provider credentials are not configured; never fabricates fake AI text and never automatically approves AI drafts.

---

## 2. Existing Architecture Inspection

### Backend Architectural Pattern
- **Runtime:** Node.js v22.21.1 with native ES Modules (`"type": "module"`).
- **Web Layer:** Express.js router mounted on `/api/v1` with `helmet`, `cors`, and centralized JSON response helpers (`sendSuccess`, `sendError`).
- **Database & Persistence:** PostgreSQL 18.6 accessed exclusively via Prisma ORM v6.19.3. Seeded database contains 30 normalized tables.
- **Authentication & Security:** JWT Access Tokens (15m expiration) + PostgreSQL database-persisted refresh token rotation with family revocation (`RefreshToken`).
- **Tenant Isolation:** Enforced on every request via `authMiddleware` reading `req.user.organizationId` and scoping database queries:
  ```typescript
  where: { organizationId: req.user!.organizationId, ... }
  ```
- **RBAC:** Fine-grained role enforcement via `requireRoles(...)`. Supported roles:
  `PLATFORM_OWNER`, `ORG_ADMIN`, `MARKETING_MANAGER`, `SEO_SPECIALIST`, `CONTENT_MANAGER`, `SOCIAL_MANAGER`, `PAID_ADS_SPECIALIST`, `ANALYST`, `APPROVER`, `EXECUTIVE_VIEWER`.
- **Background Jobs:** BullMQ v5 backed by Redis 7.2.5 (Memurai Engine) running 4 registered worker subsystems: `crawler-queue`, `sync-queue`, `export-queue`, and `social-publish-queue`.
- **Audit Logging:** Immutable audit logging through `AuditRepository.log()` persisting to table `audit_logs`.

### Frontend Architectural Pattern
- **Stack:** React 18, TypeScript, Tailwind CSS, Lucide React icons, Vite v6.4.6.
- **State & Auth:** `AuthContext` with JWT state management, auto-recovery on 401, and local session persistence.
- **API Client:** Centralized HTTP singleton in `src/services/apiClient.ts` with automatic Bearer token injection.
- **Design System:** Dark enterprise theme (`slate-950` base, `slate-900` cards, `slate-800` borders, `indigo-600` primary accents).

---

## 3. Reusable Modules & Infrastructure

| Module | Location | Purpose in Phase 4 |
|---|---|---|
| `prisma` client | `backend/src/config/database.ts` | Relational ORM persistence across all Content Studio models |
| `authMiddleware` | `backend/src/common/middleware/auth.ts` | Authenticates JWT and injects `req.user` |
| `requireRoles` | `backend/src/common/middleware/rbac.ts` | Restricts workflow actions (e.g. only `APPROVER`, `ORG_ADMIN`, `MARKETING_MANAGER` can approve) |
| `AuditRepository` | `backend/src/repositories/audit.repository.ts` | Records immutable audit events on state changes |
| `sendSuccess` / `sendError` | `backend/src/common/utils/response.ts` | Consistent JSON response format with request IDs |
| `bullmq` & `redisConfig` | `backend/src/config/redis.ts` | Queue infrastructure for AI content jobs and publication scheduling |
| `apiClient` | `frontend/src/services/apiClient.ts` | API interface methods for frontend Content Studio |
| `MetricCard` / `SourceBadge` | `frontend/src/components/` | Visual UI components for Content Studio overview metrics |

---

## 4. Database Schema Design (Prisma ORM)

The database schema will be enhanced with normalized models while strictly preserving all existing data and relationships.

```mermaid
erDiagram
    ORGANIZATION ||--o{ CONTENT_ITEM : owns
    WEBSITE ||--o{ CONTENT_ITEM : publishes_to
    BRAND ||--o{ CONTENT_ITEM : brand_aligned
    USER ||--o{ CONTENT_ITEM : authors
    CONTENT_ITEM ||--o{ CONTENT_REVISION : has_versions
    CONTENT_ITEM ||--o{ CONTENT_COMMENT : has_feedback
    CONTENT_ITEM ||--o{ CONTENT_APPROVAL : undergoes_review
    CONTENT_ITEM ||--o{ CONTENT_ASSIGNMENT : assigned_to
    CONTENT_ITEM ||--o{ CONTENT_TAG_RELATION : tagged_with
    CONTENT_TAG ||--o{ CONTENT_TAG_RELATION : categorizes
    CONTENT_ITEM ||--o{ CONTENT_ACTIVITY_LOG : activity_history
    USER ||--o{ CONTENT_APPROVAL : reviews
    USER ||--o{ CONTENT_COMMENT : writes
```

### New & Upgraded Models

#### 1. `ContentItem` (Upgraded)
- `id`: UUID (Primary Key)
- `organizationId`: Foreign Key $\rightarrow$ `Organization.id` (Indexed, Tenant Isolated)
- `websiteId`: Foreign Key $\rightarrow$ `Website.id` (Nullable, Optional association)
- `brandId`: Foreign Key $\rightarrow$ `Brand.id` (Nullable, Optional association)
- `campaignId`: Foreign Key $\rightarrow$ `Campaign.id` (Nullable)
- `type`: String (`BLOG_POST`, `LANDING_PAGE`, `SOCIAL_POST`, `SEO_BRIEF`)
- `title`: String
- `slug`: String? (URL-safe identifier)
- `targetKeyword`: String?
- `secondaryKeywords`: String[] (Default: `[]`)
- `seoTitle`: String?
- `metaDescription`: String?
- `featuredImageUrl`: String?
- `bodyMarkdown`: Text
- `status`: String (`DRAFT`, `IN_REVIEW`, `CHANGES_REQUESTED`, `APPROVED`, `SCHEDULED`, `PUBLISHED`, `REJECTED`, `ARCHIVED`)
- `ownerId`: Foreign Key $\rightarrow$ `User.id` (Author/Creator)
- `version`: Integer (Default: 1)
- `wordCount`: Integer (Default: 0)
- `readTimeMinutes`: Integer (Default: 0)
- `scheduledFor`: DateTime?
- `publishedAt`: DateTime?
- `publishedUrl`: String?
- `createdAt`: DateTime (Default: now)
- `updatedAt`: DateTime (Auto-updated)

#### 2. `ContentRevision` (New)
- `id`: UUID (Primary Key)
- `contentItemId`: Foreign Key $\rightarrow$ `ContentItem.id` (Cascade delete)
- `version`: Integer
- `titleSnapshot`: String
- `bodySnapshot`: Text
- `seoTitleSnapshot`: String?
- `metaDescSnapshot`: String?
- `targetKeywordSnapshot`: String?
- `changeSummary`: String?
- `wordCount`: Integer
- `editorId`: Foreign Key $\rightarrow$ `User.id` (Nullable)
- `createdAt`: DateTime (Default: now)

#### 3. `ContentComment` (New)
- `id`: UUID (Primary Key)
- `contentItemId`: Foreign Key $\rightarrow$ `ContentItem.id` (Cascade delete)
- `authorId`: Foreign Key $\rightarrow$ `User.id`
- `parentId`: Foreign Key $\rightarrow$ `ContentComment.id` (Nullable, Threaded replies)
- `content`: Text
- `revisionNumber`: Integer? (Contextual to specific version)
- `isResolved`: Boolean (Default: false)
- `resolvedById`: Foreign Key $\rightarrow$ `User.id` (Nullable)
- `resolvedAt`: DateTime?
- `createdAt`: DateTime (Default: now)
- `updatedAt`: DateTime (Auto-updated)

#### 4. `ContentApproval` (New)
- `id`: UUID (Primary Key)
- `contentItemId`: Foreign Key $\rightarrow$ `ContentItem.id` (Cascade delete)
- `reviewerId`: Foreign Key $\rightarrow$ `User.id` (Reviewer who took action)
- `requestedById`: Foreign Key $\rightarrow$ `User.id` (Author who submitted)
- `status`: String (`PENDING`, `APPROVED`, `REJECTED`, `CHANGES_REQUESTED`)
- `decision`: String?
- `feedback`: Text? (Mandatory for rejection or change requests)
- `version`: Integer (Version approved/reviewed)
- `decisionAt`: DateTime?
- `createdAt`: DateTime (Default: now)

#### 5. `ContentAssignment` (New)
- `id`: UUID (Primary Key)
- `contentItemId`: Foreign Key $\rightarrow$ `ContentItem.id` (Cascade delete)
- `userId`: Foreign Key $\rightarrow$ `User.id` (Assignee)
- `assignedById`: Foreign Key $\rightarrow$ `User.id`
- `role`: String (`WRITER`, `EDITOR`, `SEO_REVIEWER`, `FINAL_APPROVER`)
- `dueDate`: DateTime?
- `status`: String (`PENDING`, `ACCEPTED`, `COMPLETED`)
- `createdAt`: DateTime (Default: now)

#### 6. `ContentTag` & `ContentTagRelation` (New)
- `ContentTag`: `id`, `organizationId`, `name`, `colorHex`, `createdAt` (Unique constraint: `[organizationId, name]`)
- `ContentTagRelation`: `contentItemId`, `tagId` (Composite Primary Key)

#### 7. `ContentActivityLog` (New)
- `id`: UUID (Primary Key)
- `contentItemId`: Foreign Key $\rightarrow$ `ContentItem.id` (Cascade delete)
- `actorId`: Foreign Key $\rightarrow$ `User.id`
- `action`: String (`CREATED`, `UPDATED`, `SUBMITTED_FOR_REVIEW`, `CHANGES_REQUESTED`, `APPROVED`, `REJECTED`, `SCHEDULED`, `PUBLISHED`, `ARCHIVED`, `COMMENTED`)
- `details`: Json (Snapshot of previous vs new status, notes)
- `createdAt`: DateTime (Default: now)

---

## 5. Workflow State Machine & Validation Rules

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create Content
    DRAFT --> IN_REVIEW : Submit for Review
    IN_REVIEW --> CHANGES_REQUESTED : Request Changes (Feedback required)
    CHANGES_REQUESTED --> IN_REVIEW : Resubmit with Edits
    IN_REVIEW --> APPROVED : Approve (Reviewer != Author)
    IN_REVIEW --> REJECTED : Reject (Feedback required)
    APPROVED --> SCHEDULED : Set Publish Date
    APPROVED --> PUBLISHED : Publish Immediately
    SCHEDULED --> PUBLISHED : Scheduled Trigger
    DRAFT --> ARCHIVED : Archive
    APPROVED --> ARCHIVED : Archive
    PUBLISHED --> ARCHIVED : Archive
    ARCHIVED --> DRAFT : Unarchive
```

### Business Rules Enforced in Workflow Engine
1. **Author Submission:** Only `DRAFT` or `CHANGES_REQUESTED` items may be transitioned to `IN_REVIEW`.
2. **Self-Approval Prevention:** The user executing `APPROVE` or `REJECT` **cannot be the item's author/owner**, unless the user holds `ORG_ADMIN` or `PLATFORM_OWNER` privileges and explicit bypass criteria are satisfied.
3. **Mandatory Feedback:** Transitioning to `CHANGES_REQUESTED` or `REJECTED` strictly requires a non-empty `feedback` comment.
4. **Publishing Authorization:** Transitioning to `PUBLISHED` requires the item to currently be in `APPROVED` status and requires `ORG_ADMIN`, `MARKETING_MANAGER`, or `CONTENT_MANAGER` role.
5. **Atomic Audit Logging:** Every state change records an entry in `ContentActivityLog` and the central `AuditLog`.

---

## 6. REST API Design (`/api/v1`)

All endpoints are authenticated and tenant-isolated. Mounted at `/api/v1/content` (with alias `/api/v1/content-items` for backwards compatibility).

### Content Item Endpoints
- `GET /api/v1/content` — List content with query filters (`websiteId`, `brandId`, `type`, `status`, `ownerId`, `search`, `page`, `limit`).
- `POST /api/v1/content` — Create draft content item.
- `GET /api/v1/content/:id` — Retrieve full content item with active revisions, tags, assignments, and approvals.
- `PATCH /api/v1/content/:id` — Update draft content fields, triggering revision snapshot when markdown changes.
- `DELETE /api/v1/content/:id` — Archive or remove content item (requires `ORG_ADMIN` or `CONTENT_MANAGER`).

### Workflow & Approval Endpoints
- `POST /api/v1/content/:id/submit-review` — Transition from `DRAFT` / `CHANGES_REQUESTED` to `IN_REVIEW`.
- `POST /api/v1/content/:id/request-changes` — Transition to `CHANGES_REQUESTED` (requires reviewer role & feedback).
- `POST /api/v1/content/:id/approve` — Transition to `APPROVED` (enforces anti-self-approval).
- `POST /api/v1/content/:id/reject` — Transition to `REJECTED` (requires feedback).
- `POST /api/v1/content/:id/publish` — Transition to `PUBLISHED` (requires `APPROVED` status).
- `GET /api/v1/content/review-queue` — Centralized queue of all pending approvals across the organization.

### Collaboration & History Endpoints
- `GET /api/v1/content/:id/revisions` — List version snapshots with diff summaries.
- `GET /api/v1/content/:id/comments` — List feedback comments and threaded replies.
- `POST /api/v1/content/:id/comments` — Post feedback comment or reply to existing thread.
- `PATCH /api/v1/content/comments/:commentId/resolve` — Mark comment thread as resolved.
- `GET /api/v1/content/:id/activity` — Timeline of workflow transitions and user actions.

### Calendar & Overview Endpoints
- `GET /api/v1/content/calendar` — Monthly/weekly scheduled editorial items (`startDate`, `endDate`, `websiteId`, `brandId`).
- `PATCH /api/v1/content/:id/reschedule` — Update `scheduledFor` date via drag-and-drop or datepicker.
- `GET /api/v1/content/dashboard` — Live counts by status (`draftCount`, `inReviewCount`, `approvedCount`, `publishedCount`), upcoming scheduled items, and recent editorial activity.

### AI Assistance Endpoints
- `POST /api/v1/content/:id/ai/brief` — Generate structured SEO content brief.
- `POST /api/v1/content/:id/ai/outline` — Generate heading outlines based on target keywords.
- `POST /api/v1/content/:id/ai/title-suggestions` — Suggest high-CTR, SEO-optimized title options.
- `POST /api/v1/content/:id/ai/meta-description` — Generate compelling 150-character meta descriptions.

---

## 7. AI Service Abstraction (`AiContentService`)

To comply with the strict development rule (*"Do not use fake AI responses. Do not hardcode generated content. If no valid AI provider configuration exists, show a clear AI_NOT_CONFIGURED state"*):

1. **Provider Configuration Check:**
   `AiContentService` checks for valid provider environment variables (`GEMINI_API_KEY` or `OPENAI_API_KEY`).
2. **Deterministic Unconfigured Behavior:**
   If no API key is configured, the endpoint returns HTTP 422 with a structured error:
   ```json
   {
     "success": false,
     "error": {
       "code": "AI_NOT_CONFIGURED",
       "message": "AI content generation service is not configured. Please supply a valid GEMINI_API_KEY or OPENAI_API_KEY in the environment settings.",
       "providerAvailable": false
     }
   }
   ```
3. **Draft-Only Guarantees:**
   Any successfully generated AI text is saved strictly as an author draft. It is never marked as `APPROVED` or `PUBLISHED` automatically.

---

## 8. Frontend Content Studio Architecture

The frontend interface replaces the initial skeleton with a comprehensive SaaS suite:

### 1. Content Dashboard & Overview
- Status metric cards: Total Drafts, In Review, Approved, Published, Scheduled.
- Quick filter tabs: All Content, Review Queue, Editorial Calendar.
- Search input and dropdown filters for Website, Brand, Type, and Status.

### 2. Interactive Content Calendar
- Month and Week views displaying scheduled publications and review deadlines.
- Status color coding (`slate-800` for Drafts, `amber-500` for In Review, `emerald-500` for Approved, `indigo-500` for Published).
- Clickable event cards that open the editor or quick-approval modal.

### 3. Practical Content Editor
- Header toolbar with title, status badge, word count indicator, and version badge.
- Metadata drawer: Target keyword, secondary keywords, SEO title (with character counter $<60$), meta description (counter $<160$), slug generator, website & brand selector.
- Split-pane editor: Markdown input with live styled HTML preview.
- Autosave indicator with 1500ms debounce and dirty state detection.
- Workflow action bar: "Save Draft", "Submit for Review", "Approve", "Request Changes", "Publish".

### 4. Review & Approval Modal / Drawer
- Side-by-side diff comparison between current draft and previous approved version.
- Comment thread with resolve buttons.
- Feedback input with validation requiring non-empty commentary for rejections or change requests.

---

## 9. Implementation Plan in Controlled Steps

1. **Step 1: Database Migration:**
   - Update `backend/prisma/schema.prisma` with `ContentItem` upgrades, `ContentRevision`, `ContentComment`, `ContentApproval`, `ContentAssignment`, `ContentTag`, `ContentTagRelation`, and `ContentActivityLog`.
   - Apply migration via Prisma without resetting existing database data.
   - Run `npx prisma generate` to update client types.
2. **Step 2: Backend Repository & Service Layer:**
   - Implement `ContentRepository` with normalized queries and tenant boundaries.
   - Implement `WorkflowEngine` enforcing state transitions, anti-self-approval, and audit logging.
   - Implement `AiContentService` with strict `AI_NOT_CONFIGURED` guard.
3. **Step 3: Backend REST Controllers & Routes:**
   - Upgrade `content.controller.ts` with all Phase 4 endpoints.
   - Mount routes on both `/api/v1/content` and `/api/v1/content-items`.
4. **Step 4: Frontend Content Studio Implementation:**
   - Upgrade `frontend/src/services/apiClient.ts` with Phase 4 client methods.
   - Build `ContentOperationsPage.tsx` with Dashboard, Content Library, Rich Editor, Content Calendar, and Approval Queue.
5. **Step 5: Automated Test Suite:**
   - Create `backend/src/tests/phase4.test.ts` covering CRUD, tenant isolation, anti-self-approval, workflow states, comments, calendar, and AI configuration behavior.
   - Verify Phase 1, Phase 2, and Phase 3 regression tests.
6. **Step 6: Production Build & Verification:**
   - Build backend with `npm run build`.
   - Build frontend with `npm run build`.
   - Verify on live application stack.
7. **Step 7: Final Documentation:**
   - `docs/phase-4/PHASE_4_IMPLEMENTATION_REPORT.md`
   - `docs/phase-4/PHASE_4_TEST_REPORT.md`
   - `docs/phase-4/CONTENT_WORKFLOW_REFERENCE.md`
