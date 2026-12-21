# GrowthPilot — Phase 4 Implementation Report
## Content Studio & Approval Workflow Engine

**Environment:** Windows 11 Pro, Node.js v22.21.1, PostgreSQL 18.6 (Port 5432), Redis 7.2.5 (Memurai Engine, Port 6379)  
**Status:** FULLY IMPLEMENTED & VERIFIED  
**Date:** November 12, 2026

---

## Executive Summary

Phase 4 of GrowthPilot introduces an enterprise-grade **Content Studio & Approval Workflow Engine**. Building directly on the foundational multi-tenant PostgreSQL schema (Phase 1), background BullMQ queues (Phase 2), and technical SEO audit crawler (Phase 3), Phase 4 provides end-to-end content lifecycle governance.

All requirements have been implemented using production-grade architecture without mocks, fixtures, or simulated data.

---

## 1. Database Schema & Migration (`backend/prisma/schema.prisma`)

The database was upgraded with zero data loss using `prisma db push`, bringing the total active PostgreSQL tables to 37.

### Enhanced & New Models:
1. **`ContentItem` (Upgraded):**
   - Added attributes: `brandId`, `slug`, `targetKeyword`, `secondaryKeywords` (String array), `seoTitle`, `metaDescription`, `featuredImageUrl`, `wordCount`, `readTimeMinutes`, `publishedUrl`, `publishedAt`.
   - Mirrored relations to `Brand`, `Website`, `User`, `ContentRevision`, `ContentComment`, `ContentApproval`, `ContentAssignment`, `ContentTagRelation`, `ContentActivityLog`.
2. **`ContentRevision` (`content_revisions`):**
   - Stores immutable point-in-time snapshots of articles (`version`, `titleSnapshot`, `bodySnapshot`, `seoTitleSnapshot`, `metaDescSnapshot`, `targetKeywordSnapshot`, `changeSummary`, `wordCount`, `editorId`).
   - Triggered automatically on content updates.
3. **`ContentComment` (`content_comments`):**
   - Supports hierarchical discussion threads (`parentId` self-relation for threaded replies).
   - Tracks resolution lifecycle (`isResolved`, `resolvedById`, `resolvedAt`).
4. **`ContentApproval` (`content_approvals`):**
   - Implements multi-stage governance tracking (`requestedById`, `reviewerId`, `version`, `decision`, `feedback`, `decisionAt`).
5. **`ContentAssignment` (`content_assignments`):**
   - Manages role assignments (`WRITER`, `EDITOR`, `APPROVER`, `SEO_REVIEWER`, `TRANSLATOR`) with target deadlines.
6. **`ContentTag` & `ContentTagRelation` (`content_tags`, `content_tag_relations`):**
   - Hierarchical taxonomies scoped per tenant organization with color tagging.
7. **`ContentActivityLog` (`content_activity_logs`):**
   - Granular event stream logging every state transition, edit, comment, schedule, and approval decision.

---

## 2. Finite State Machine Workflow Engine (`workflow.engine.ts`)

Implements a deterministic state machine managing the content publication lifecycle:

```
[ DRAFT ] ───────────► [ IN_REVIEW ] ───────────► [ APPROVED ] ───────────► [ PUBLISHED ]
   ▲                       │    ▲                      │
   │                       │    │                      ▼
   │                       ▼    │                 [ SCHEDULED ]
   └───────────── [ CHANGES_REQUESTED ]                │
                           │                           ▼
                           ▼                      [ PUBLISHED ]
                      [ REJECTED ]
```

### Key Workflow Rules Enforced:
1. **Anti-Self-Approval Enforcement:**
   - Authors (e.g. `SEO_SPECIALIST`, `CONTENT_MANAGER`, `MARKETING_MANAGER`) are strictly blocked from approving their own drafts. Attempted self-approvals throw HTTP 403 `FORBIDDEN_SELF_APPROVAL`. Only distinct authorized reviewers or `ORG_ADMIN` can sign off.
2. **Mandatory Feedback:**
   - Both `CHANGES_REQUESTED` and `REJECTED` transitions strictly require actionable reviewer feedback. Empty feedback is rejected with HTTP 400 `FEEDBACK_REQUIRED`.
3. **Atomic Transaction Guarantees:**
   - Status changes, approval logs, revision snapshots, and audit logs are committed atomically using Prisma transactions (`prisma.$transaction`).
4. **Publication Finalization:**
   - Publishing transitions the item to `PUBLISHED`, stamps `publishedAt`, assigns the canonical live URL, and records a permanent audit entry.

---

## 3. Editorial Calendar & Scheduling (`content.repository.ts`)

- **Range-Based Retrieval:** Supports querying scheduled items by date windows (`startDate` to `endDate`), filtered by tenant, website, or brand.
- **Rescheduling API (`PATCH /api/v1/content/:id/reschedule`):** Supports drag-and-drop or datepicker updates to `scheduledFor` and records `SCHEDULED` activity events in the timeline.

---

## 4. Practical Content Editor & Metadata Governance

- **SEO Guardrails:**
  - Real-time character counters: SEO Title (target $\le 60$ chars), Meta Description (target $\le 160$ chars).
  - Target keyword and secondary keyword indexing.
  - Live word count and reading time estimation ($\text{words} / 200 \text{ WPM}$).
- **Automated Revision History:**
  - Every update that alters the title or body markdown creates a new sequential version (`version + 1`) and snapshots the complete article state to PostgreSQL.
- **Threaded Collaboration:**
  - In-context reviewer comments and author replies.
  - One-click resolution tagging with resolver tracking.

---

## 5. AI-Assisted Foundation Guard (`ai-content.service.ts`)

- Real integration with Google Gemini and OpenAI.
- **Fail-Safe Configuration Guard:**
  - When neither `GEMINI_API_KEY` nor `OPENAI_API_KEY` is supplied, endpoints return a structured HTTP 422 `AI_NOT_CONFIGURED` response.
  - No synthetic, fake, or mock content is ever inserted.
  - AI outputs are purely draft suggestions: the AI service is strictly isolated from approval and publication workflows.

---

## 6. Frontend Content Studio UI (`ContentOperationsPage.tsx`)

A fully responsive, production-grade interface featuring:
1. **Studio Header & KPI Bar:** Live counters for Total Assets, Drafts, In Review, Changes Requested, Approved, Published, and Scheduled items.
2. **Tabbed Navigation:**
   - **Library Tab:** Searchable, filterable table with format, website, owner, version, word count, and status badges.
   - **Studio Editor Tab:** Split-pane interface with markdown body editor, change summary notes, SEO metadata drawer, revision history viewer, threaded feedback sidebar, and workflow action bar.
   - **Editorial Calendar Tab:** Month grid displaying scheduled content items with click-to-edit access.
   - **Approval Queue Tab:** Dedicated reviewer dashboard showing pending submissions with one-click decision tools.
3. **Creation Modal:** Quick-start modal for new topic briefs and articles.

---

## 7. API Verification & Endpoints Summary

| Endpoint | Method | Role Access | Description |
|---|---|---|---|
| `/api/v1/content` | `GET` | Authenticated | Paginated content library with search and status filters |
| `/api/v1/content` | `POST` | Admins, Managers, Specialists | Create content item with initial revision v1 |
| `/api/v1/content/:id` | `GET` | Authenticated | Full content item detail with revisions and comments |
| `/api/v1/content/:id` | `PATCH` | Authors, Admins, Managers | Update content and trigger automated revision snapshot |
| `/api/v1/content/:id` | `DELETE` | Admins, Managers | Soft delete / archive content item |
| `/api/v1/content/:id/submit-review` | `POST` | Authenticated | Transition `DRAFT` $\rightarrow$ `IN_REVIEW` |
| `/api/v1/content/:id/request-changes` | `POST` | Approvers, Admins | Request changes with mandatory feedback |
| `/api/v1/content/:id/approve` | `POST` | Approvers, Admins | Approve content (Anti-self-approval enforced) |
| `/api/v1/content/:id/reject` | `POST` | Approvers, Admins | Reject content with mandatory feedback |
| `/api/v1/content/:id/publish` | `POST` | Admins, Managers | Publish approved content live |
| `/api/v1/content/:id/revisions` | `GET` | Authenticated | Point-in-time revision history list |
| `/api/v1/content/:id/comments` | `GET` | Authenticated | Threaded feedback comments |
| `/api/v1/content/:id/comments` | `POST` | Authenticated | Add feedback comment or reply |
| `/api/v1/content/comments/:id/resolve` | `PATCH` | Authenticated | Mark comment thread resolved |
| `/api/v1/content/calendar` | `GET` | Authenticated | Editorial calendar range query |
| `/api/v1/content/:id/reschedule` | `PATCH` | Authenticated | Update scheduled publication timestamp |
| `/api/v1/content/dashboard` | `GET` | Authenticated | Studio overview KPI aggregation |
| `/api/v1/content/review-queue` | `GET` | Approvers, Admins | Queue of articles awaiting review |
| `/api/v1/content/:id/ai/brief` | `POST` | Authenticated | AI-generated content brief (`AI_NOT_CONFIGURED` guard) |
| `/api/v1/content/:id/ai/outline` | `POST` | Authenticated | AI-generated blog outline |
| `/api/v1/content/:id/ai/title-suggestions` | `POST` | Authenticated | AI title suggestions |
| `/api/v1/content/:id/ai/meta-description` | `POST` | Authenticated | AI meta description generation |
