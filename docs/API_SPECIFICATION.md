# GrowthPilot — API Specification Contract
*Version 1.0 — Base Path `/api/v1`*

---

## 1. Global Conventions
- **Protocol:** HTTPS only.
- **Data Format:** JSON (`application/json`).
- **Timestamps:** Strict ISO 8601 in UTC (`YYYY-MM-DDTHH:mm:ssZ`).
- **Pagination:** Query parameters `?page=1&limit=25` (max limit 100). Response includes `meta.pagination`.
- **Authentication:** `Authorization: Bearer <access_token>` header or `gp_session` HttpOnly cookie.
- **Idempotency:** `Idempotency-Key` header on retryable mutations (e.g. creating runs, submitting approvals).

---

## 2. API Endpoints Catalog

### 2.1 Authentication & Profile
- `POST /api/v1/auth/login`
  - Body: `{ "email": "user@example.com", "password": "..." }`
  - Response: `{ "token": "...", "refreshToken": "...", "user": { ... } }`
- `POST /api/v1/auth/refresh`
  - Body: `{ "refreshToken": "..." }`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
  - Returns authenticated user profile, active workspace, and role permissions.

### 2.2 Organizations & Portfolio
- `GET /api/v1/organizations` — List organizations accessible by current user.
- `POST /api/v1/organizations` — Create organization workspace.
- `GET /api/v1/organizations/{id}/members` — List members with roles.
- `POST /api/v1/organizations/{id}/members/invite` — Invite new team member.
- `GET /api/v1/brands` — List brands for active organization.
- `POST /api/v1/brands` — Create brand record.
- `GET /api/v1/websites` — List portfolio websites with filters (`brand_id`, `status`).
- `POST /api/v1/websites` — Register new website (validates URL, normalizes domain, creates verification token).
- `GET /api/v1/websites/{id}` — Retrieve website details, health score, and integration status.
- `PATCH /api/v1/websites/{id}` — Update website metadata or settings.
- `DELETE /api/v1/websites/{id}` — Archive website.

### 2.3 Technical SEO Crawler & Issues
- `POST /api/v1/websites/{id}/crawls` — Enqueue a new crawl run.
  - Body: `{ "maxDepth": 3, "pageCap": 500, "allowedPaths": ["/blog/"] }`
- `GET /api/v1/crawls/{id}` — Get crawl run progress, status, and summary counts.
- `POST /api/v1/crawls/{id}/cancel` — Abort an in-progress crawl safely.
- `GET /api/v1/crawls/{id}/pages` — Paginated list of crawled URLs with status codes and metadata.
- `GET /api/v1/seo-issues` — List SEO findings with filters (`websiteId`, `severity`, `status`, `ruleKey`).
- `GET /api/v1/seo-issues/{id}` — View issue evidence, recommendations, and occurrences.
- `PATCH /api/v1/seo-issues/{id}` — Update issue status (`IN_PROGRESS`, `RESOLVED`, `IGNORED`).
- `POST /api/v1/seo-issues/{id}/create-task` — Convert SEO finding directly into a remediation task.

### 2.4 Search Console & Keywords
- `GET /api/v1/websites/{id}/keywords` — List tracked keywords with search intent and priority.
- `POST /api/v1/websites/{id}/keywords` — Add keywords to tracking list.
- `GET /api/v1/keywords/{id}/rankings` — Historical rankings timeline by device and location.
- `GET /api/v1/gsc/performance` — Query GSC aggregate trends (`clicks`, `impressions`, `ctr`, `position`).

### 2.5 Backlinks & Outreach
- `GET /api/v1/websites/{id}/backlinks` — List backlinks with source domain, anchor, target URL, and status.
- `POST /api/v1/backlinks/import` — Upload CSV backlink export.
- `GET /api/v1/outreach-prospects` — Pipeline view of link-building prospects.
- `POST /api/v1/outreach-prospects` — Create or update prospect stage and notes.

### 2.6 Integrations Management
- `GET /api/v1/integrations` — List connected provider accounts, granted scopes, and sync status.
- `POST /api/v1/integrations/connect` — Initialize OAuth connection or configure API key/token.
- `POST /api/v1/integrations/{id}/sync` — Trigger immediate manual data synchronization.
- `DELETE /api/v1/integrations/{id}` — Disconnect and revoke integration credentials.

### 2.7 Content Marketing & Approvals
- `GET /api/v1/content-items` — List content briefs and drafts with status and author filters.
- `POST /api/v1/content-items` — Create content brief.
- `GET /api/v1/content-items/{id}` — Retrieve full brief, draft markdown, and version history.
- `PUT /api/v1/content-items/{id}` — Update content draft (snapshots a new version).
- `POST /api/v1/content-items/{id}/submit-review` — Transition draft from `DRAFT` to `IN_REVIEW`.
- `GET /api/v1/approvals` — Review queue for Marketing Managers and Approvers.
- `POST /api/v1/approvals/{id}/decision` — Approve, reject, or request changes with feedback.

### 2.8 Social Media
- `GET /api/v1/social-posts` — Calendar/queue view of social posts across channels.
- `POST /api/v1/social-posts` — Compose draft post with media and campaign tagging.
- `POST /api/v1/social-posts/{id}/schedule` — Schedule approved post for dispatch.

### 2.9 Google Ads & Analytics
- `GET /api/v1/ad-accounts` — List authorized Google Ads accounts.
- `GET /api/v1/ad-accounts/{id}/campaigns` — Hierarchy of campaigns and ad groups.
- `GET /api/v1/ad-accounts/{id}/metrics` — Time-series metrics (spend, clicks, impressions, ROAS).
- `GET /api/v1/analytics/overview` — Blended executive KPIs with source disclosure.
- `GET /api/v1/analytics/organic` — Ingested Search Console and organic GA4 landing pages.
- `GET /api/v1/analytics/paid` — Google Ads performance and pacing analysis.

### 2.10 AI Assistant & Recommendations
- `POST /api/v1/ai/generate` — Generate brief outlines, meta descriptions, or report narratives.
- `GET /api/v1/recommendations` — List evidence-backed optimization recommendations.
- `POST /api/v1/recommendations/{id}/decision` — Accept (creates task) or dismiss recommendation.

### 2.11 Tasks & Audit Trail
- `GET /api/v1/tasks` — Filtered task list (Kanban / Table view).
- `POST /api/v1/tasks` — Create task.
- `PATCH /api/v1/tasks/{id}` — Update status, priority, or assignee.
- `GET /api/v1/audit-logs` — Organization-wide security and operational audit trail.
- `GET /api/v1/reports` — Configured reports and templates.
- `POST /api/v1/reports/{id}/run` — Trigger report generation (PDF/CSV).
- `GET /api/v1/reports/runs/{runId}/download` — Download generated report.
