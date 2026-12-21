# GrowthPilot — Open Decisions & Architectural Assumptions
*Record of Stakeholder Decisions, Reversible Assumptions, and Risk Mitigations*

---

## 1. Architectural Decisions & Safe Reversible Assumptions

| # | Question / Decision Topic | Documented Question | Safe Reversible Assumption Adopted | Rationale & Impact |
| :--- | :--- | :--- | :--- | :--- |
| **OD-01** | **Multi-Tenant Architecture Scope** | Internal platform only or future B2B SaaS for external customers? | **Architect as full multi-tenant SaaS from Day 1** using `organization_id` foreign keys and strict tenant scoping. | Building single-tenant first creates catastrophic technical debt if commercialized later. Storing `organization_id` everywhere is low overhead and guarantees clean data isolation. |
| **OD-02** | **Google Ads Write Capabilities** | Google Ads reporting-only or controlled edits in a later release? | **Strictly Read-Only in MVP**; write routes omitted from `/api/v1` in initial release. | Complies directly with BR-011 and Rule-06. Eliminates financial risk of unintended ad spend. Can be added in Phase 7+ behind feature flags. |
| **OD-03** | **Social Media Automated Publishing** | Which social channels publish via API vs manual handoff? | **API publishing for LinkedIn & Meta (Facebook/Instagram)**; structured **Manual Handoff / Export Packet for X, YouTube, and Pinterest**. | X API has costly tier restrictions; YouTube requires video upload quotas and specialized OAuth verification. Manual export cards satisfy workflow without blocking launch. |
| **OD-04** | **Third-Party SEO & Backlink Data** | SEO provider and API budget (Ahrefs vs Semrush vs DataForSEO)? | **CSV import as primary baseline + extensible Provider Adapter with Mock Fixtures**. | Avoids blocking development on external commercial API keys. Teams can import CSV exports from any licensed tool immediately. |
| **OD-05** | **AI Provider & Model Ceilings** | OpenAI vs Anthropic vs local LLM, and prompt retention limits? | **Configurable LLM provider adapter (defaulting to OpenAI / Anthropic via ENV)** with strict prompt sanitization (no PII, no tokens) and token rate limits. | Allows swapping LLM vendors without altering business logic or content workflows. |
| **OD-06** | **Authentication & Identity Provider** | Local login only vs Google / Microsoft OAuth SSO? | **Local JWT + Argon2id baseline with extensible OAuth SSO provider endpoints**. | Enables standalone local testing while remaining 100% SSO-ready for enterprise deployment. |
| **OD-07** | **Report Generation Engine** | Headless Chrome (Puppeteer) vs HTML print styling? | **Server-side clean HTML-to-PDF generation (Puppeteer) + structured CSV streaming**. | Delivers pixel-perfect branded executive reports while keeping server resource consumption bounded via background workers. |

---

## 2. Risk Mitigation Log

| Risk Description | Severity | Probability | Mitigation Strategy |
| :--- | :--- | :--- | :--- |
| **Crawler SSRF or Host Attack** | Critical | Medium | Strict DNS pre-resolution checks, blocking all RFC 1918 private IPs, AWS/GCP metadata endpoints (`169.254.169.254`), and enforcing target domain allowlists. |
| **External API Rate Limits (GSC / Ads / Meta)** | High | High | Exponential backoff with jitter, local Redis response caching, batching queries, and dedicated sync queues. |
| **Data Metric Inconsistency** | High | High | Strict metric dictionary: separate columns for GA4 sessions vs GSC clicks vs Ads clicks. Clear source labels on every card. |
| **OAuth Token Compromise** | Critical | Low | Database fields encrypted with AES-256-GCM. Tokens never logged or sent to browser. |
| **Hallucinatory AI Actions** | High | Medium | AI outputs tagged `AI_DRAFT`. Zero autonomous external API dispatch or publishing. Human approval mandatory. |
