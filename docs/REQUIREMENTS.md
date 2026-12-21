# GrowthPilot — Requirements Matrix & Business Rules
*Requirement Traceability, Prioritization, and Governance*

---

## 1. Business Requirements Matrix

| ID | Requirement Description | Priority | Module | Architectural Component | Traceability / Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **BR-001** | Support organization workspaces with multiple brands/sites. | **Must** | Workspace & Portfolio | `Organization`, `Brand`, `Website` entities | Required for MVP gate |
| **BR-002** | Enforce role/resource access to data and actions. | **Must** | Identity & Access | RBAC Middleware & Service Guards | Required for MVP gate |
| **BR-003** | Connect/disconnect/monitor integrations securely. | **Must** | Integrations | `Integration` & `SyncRun` services | Required for MVP gate |
| **BR-004** | Portfolio and website dashboards with filters/date controls. | **Must** | Dashboards & Reporting | React Dashboard Components & `/analytics` API | Required for MVP gate |
| **BR-005** | Run crawler and create actionable SEO findings. | **Must** | Technical SEO | Crawler Worker, `CrawlRun`, `SeoIssue` | Required for MVP gate |
| **BR-006** | Ingest Search Console and GA4 with source/date metadata. | **Must** | Analytics & Organic | GSC / GA4 Adapters & `AnalyticsDaily` | Required for MVP gate |
| **BR-007** | Manage keywords and rankings from configured source. | **Should** | SEO & Keywords | `Keyword`, `KeywordObservation` | Phase 2/3 |
| **BR-008** | Maintain backlink records and detect changes from sources. | **Should** | Backlinks | `Backlink`, `BacklinkObservation`, CSV Import | Phase 5 |
| **BR-009** | Content briefs, calendar, approval, and version history. | **Must** | Content Marketing | `ContentItem`, `ContentVersion`, `Approval` | Required for MVP gate |
| **BR-010** | Social drafting/publishing where API permissions allow. | **Should** | Social Media | `SocialAccount`, `SocialPost`, Scheduler | Phase 4 |
| **BR-011** | Google Ads reporting and alerts (read-only in MVP). | **Must** | Paid Media | `AdAccount`, `AdDailyMetric`, Alerts | Required for MVP gate |
| **BR-012** | Saved reports and exports (PDF/CSV). | **Must** | Reporting | `ReportTemplate`, `ReportRun`, Exporter | Required for MVP gate |
| **BR-013** | AI summaries/recommendations with human review. | **Should** | AI Marketing Assistant | LLM Client, Context Sanitizer, `Recommendation` | Phase 6 |
| **BR-014** | Audit administrative and sensitive actions. | **Must** | Governance & Security | `AuditLog` interceptor / service | Required for MVP gate |
| **BR-015** | Scheduled sync, retry, monitoring, and failure visibility. | **Must** | Background Workers | BullMQ Queues & `SyncRun` state machine | Required for MVP gate |
| **BR-016** | Configurable notifications/preferences. | **Should** | Notifications | `Notification` service & in-app alerts | Phase 2+ |
| **BR-017** | Data export and retention controls. | **Must** | Data Governance | Export endpoints & retention pruning jobs | Phase 7 |
| **BR-018** | Show source, freshness, timezone, and metric definitions. | **Must** | Analytics & UX | Standard Response Metadata Header & Tooltips | Required for MVP gate |

---

## 2. Mandatory Business Rules (RULE-01 to RULE-10)

- **RULE-01 (Workspace Boundary):** Every tenant-owned asset, report, finding, and task strictly belongs to an organization workspace (`organization_id`). Cross-tenant leakage is fatal.
- **RULE-02 (Authorization Gate):** Access requires active workspace membership and relevant resource/action permission. Never trust organization IDs or roles sent in the client request payload.
- **RULE-03 (Metric Lineage):** Every stored metric fact must retain source provider, account/property ID, observation period, timezone, sync timestamp, and definition metadata.
- **RULE-04 (Publishing Gate):** Publishing any social or web post requires a valid authorized account, confirmed API capability, appropriate user role permission, and configured approval.
- **RULE-05 (Failure Honesty):** Failed provider actions must never show false success. Full error responses, retry eligibility, and failure states must be visibly retained.
- **RULE-06 (No Autonomous Spend):** Google Ads integration in MVP is strictly reporting-only. Autonomous budget or campaign modifications are strictly prohibited. Any future write capability requires dedicated permissions, preview, explicit confirmation, and audit logs.
- **RULE-07 (Human-in-the-Loop AI):** All AI-generated briefs, meta tags, captions, and recommendations must be explicitly tagged as `DRAFT` and require human review. AI must never autonomously publish or modify live assets.
- **RULE-08 (Issue Lifecycle & History):** Resolved SEO issues must remain in historical audit logs. If an issue recurs during a future crawl, it must reopen the issue or link a new occurrence to the original finding.
- **RULE-09 (Scoped Exports):** Data and report exports must strictly honor the requesting user's permissions, selected tenant scope, and date parameters.
- **RULE-10 (Freshness Transparency):** Partial, missing, or stale source data must be clearly labeled with warning indicators and last sync timestamps across all dashboards.

---

## 3. Assumptions and Constraints
1. **Authorization Ownership:** Users must possess verified ownership or admin credentials for connected domains, GSC properties, GA4 accounts, and Ads accounts.
2. **Provider Rate Limits & Quotas:** External platforms impose strict throttling (GSC API, Google Ads API developer token tiers, Meta Graph API rate limits). All adapters must use exponential backoff with jitter and cache responses.
3. **SSRF & Network Safety:** The SEO crawler must never fetch private IP spaces (`127.0.0.1`, `10.0.0.0/8`, `192.168.0.0/16`, `169.254.169.254`, etc.) and must enforce domain allowlists, page caps, and robots.txt compliance.
4. **Mock Adapter Separation:** When real provider credentials are unavailable in development or staging, isolated mock adapters must supply realistic schema-compliant data, clearly flagged with `source: "mock"`.
