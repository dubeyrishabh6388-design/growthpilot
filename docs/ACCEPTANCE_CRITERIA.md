# GrowthPilot — Acceptance Criteria & QA Strategy
*Verification Gates, Testing Protocol, and Definition of Done*

---

## 1. MVP Acceptance Criteria Matrix

| Domain | Acceptance Criteria | Verification Method | Status |
| :--- | :--- | :--- | :--- |
| **Workspace & Auth** | Admin creates workspace/brand/site and invites user; user sees only authorized resources; token refresh works; sessions revoke on logout. | Automated Auth Integration Test & Negative Tenant Isolation Test | Pending Phase 1 |
| **Website Portfolio** | Website URL validates, host normalizes, prevents duplicate registrations, stores metadata, and supports soft-delete archive. | Domain Validation Unit Test & Portfolio API Test | Pending Phase 1 |
| **SEO Crawler** | Bounded crawl completes, records pages/findings, respects robots.txt, obeys page caps/concurrency, and blocks private IPs (SSRF safety). | Mock Web Server Crawler Test & SSRF Boundary Test | Pending Phase 2 |
| **Issue Workflow** | Crawl generates findings with rule/severity/evidence; finding can be assigned to user; re-crawl validates fix; issue state updates. | Issue Lifecycle Integration Test | Pending Phase 2 |
| **Search Console** | Authorized property connects or mock activates; clicks, impressions, CTR, position render with sync date and lag disclosure. | GSC Adapter Test & Performance Component Test | Pending Phase 2 |
| **Google Analytics 4** | Property connects; sessions, users, landing pages, channel acquisition, and conversions display with explicit attribution model. | GA4 Adapter Test & Analytics Widget Test | Pending Phase 3 |
| **Google Ads** | Account connects; campaign metrics sync; budget pacing displays; **zero write actions permitted in MVP**. | Ads Read Test & Disallowed Write Route Test | Pending Phase 3 |
| **Content Marketing** | Brief created, edited, versioned, submitted for review, approved by authorized manager, and displayed on editorial calendar. | Content State Machine Test & Calendar Component Test | Pending Phase 4 |
| **Social Media** | Draft post validated against platform limits; preview renders; approval required; scheduled post updates status; failure details visible. | Social Composer Test & Scheduler Worker Test | Pending Phase 4 |
| **Backlinks** | CSV import parses backlink records; referring domains count correctly; outreach prospects advance through stages. | CSV Parser Test & Backlink Query Test | Pending Phase 5 |
| **AI Assistant** | AI answers questions using permission-filtered context; drafts labeled `AI_DRAFT`; recommendations show confidence; no autonomous execution. | AI Guardrail Test & Context Sanitizer Test | Pending Phase 6 |
| **Reports & Export** | Reusable report template executes; PDF/CSV export preserves selected date range, filters, source disclosures, and definitions. | Exporter Stream Test & PDF Generation Test | Pending Phase 6 |
| **Security & Auditing** | Tenant isolation verified (no IDOR); sensitive actions recorded in `audit_logs`; tokens encrypted with AES-256-GCM. | Security Scan & Negative Multi-Tenant Test | Pending Phase 7 |

---

## 2. Test Strategy

- **Unit Testing:** Business rules, metric formulas (CTR, CPC, ROAS, Health Score), URL normalizer, permission bitmasks, and alert threshold evaluators.
- **Integration Testing:** Prisma database queries, tenant isolation guards, BullMQ job queue lifecycles, and token encryption.
- **Contract Testing:** External provider adapter schemas and mock fixtures.
- **Security Testing:** Negative authorization checks, SSRF boundary probing, CSRF/XSS sanitization, and SQL injection prevention.
- **End-to-End (E2E) Testing:** Core user journeys (Login -> Create Website -> Run Crawl -> Triage Finding -> Create Task -> Review Content).

---

## 3. Definition of Done (DoD)
A feature or milestone is considered **DONE** only when:
1. All functional requirements for that phase are implemented in production-ready code (no fake placeholders or dead buttons).
2. Automated unit and integration tests are written and passing.
3. Multi-tenant isolation is explicitly verified with no client-side spoofing vulnerability.
4. Input validation (Zod) is enforced on both frontend and backend boundaries.
5. Error, loading, and empty states are gracefully rendered.
6. Audit logging is triggered for all mutation events.
7. Documentation and API contracts are updated in `docs/`.
