# GrowthPilot — Development Roadmap
*Delivery Phases, Milestones, and Exit Conditions*

---

## Roadmap Overview

```
Phase 0: Discovery & Planning ────► Phase 1: Foundation (Auth, Org, Portfolio, Design System)
                                                 │
                                                 ▼
Phase 3: Analytics & Ads (GA4, Ads Read) ◄─── Phase 2: SEO MVP (Crawler, Findings, GSC)
         │
         ▼
Phase 4: Content & Social ────► Phase 5: Backlink Management ────► Phase 6: AI & Automation
                                                                           │
                                                                           ▼
                                                                Phase 7: Production Readiness
```

---

## Delivery Phases Detail

### Phase 0: Discovery & Planning (Completed / In Progress)
- **Scope:** Master spec analysis (24 pages), architecture design, entity modeling, API contracts, security controls, and agent orchestration.
- **Milestone Exit:** Approved system documentation, repository structure, multi-agent roles, and task backlog.

### Phase 1: Foundation & Identity
- **Scope:** 
  - Project scaffolding (React + Vite + Tailwind + shadcn/ui frontend; Node.js + TypeScript backend).
  - PostgreSQL schema and Prisma migrations for Identity, Organizations, Brands, Websites, and Audit Logs.
  - Authentication flow (signup, login, JWT rotation, session management).
  - Multi-tenant RBAC middleware.
  - Enterprise design system (nav, sidebar, theme, metric cards, status badges, empty states).
- **Milestone Exit:** User can sign in, create organization, configure brands, register websites, invite team members, and observe audit logs.

### Phase 2: Technical SEO Engine & Search Console
- **Scope:**
  - Bounded SEO crawler worker with SSRF defenses, robots.txt parsing, rate limiting, and HTML inspection.
  - Issue detection engine (broken links, missing titles, duplicate meta, H1 issues, canonical errors, noindex).
  - SEO Issue triage interface (assign owner, due date, status, notes).
  - One-click task generation from SEO findings.
  - Google Search Console integration (OAuth + performance metrics sync + mock adapter).
  - SEO Dashboard (audit score, issue breakdown, search queries, crawl trends).
- **Milestone Exit:** User can run a crawl, inspect categorized issues, assign them to team members, re-crawl to verify fixes, and view GSC analytics.

### Phase 3: Unified Analytics & Paid Media Reporting
- **Scope:**
  - Google Analytics 4 integration (sessions, users, channels, conversions, landing pages).
  - Google Ads integration (**strictly reporting-only**, campaigns, clicks, impressions, cost, ROAS).
  - Budget pacing calculation and anomaly detection.
  - Executive Dashboard (unified organic + paid KPI cards, blended ROAS, critical alerts).
- **Milestone Exit:** Unified reporting across organic and paid channels with clear source and freshness labeling.

### Phase 4: Content Marketing & Social Media Operations
- **Scope:**
  - Content brief generator, markdown draft editor with version history, and editorial checklist.
  - Multi-stage approval workflow (`DRAFT` -> `IN_REVIEW` -> `APPROVED` -> `SCHEDULED`).
  - Interactive multi-view editorial calendar (month, week, list).
  - Social composer with multi-network validation (LinkedIn, Meta, X) and preview cards.
  - Social scheduler with automated publishing worker and manual handoff fallback.
- **Milestone Exit:** Content and social publishing lifecycle with approvals and audit logging.

### Phase 5: Backlink Intelligence & Outreach Pipeline
- **Scope:**
  - CSV backlink import and provider adapter schema.
  - Backlink status monitoring (`ACTIVE`, `LOST`, `REDIRECTED`).
  - Outreach CRM: prospect tracking, contact stage, follow-up dates, and notes.
  - Backlink reporting dashboard.
- **Milestone Exit:** Full backlink tracking and link-building outreach workflow.

### Phase 6: AI Marketing Assistant & Intelligent Automation
- **Scope:**
  - AI Assistant service with workspace context filtering and PII sanitization.
  - Draft generation for briefs, meta descriptions, and captions.
  - Evidence-backed optimization recommendations with confidence scores.
  - In-app alert notification center.
  - Automated PDF/CSV report generation.
- **Milestone Exit:** Human-in-the-loop AI assistance, notifications, and scheduled reports.

### Phase 7: Scale, Security & Production Readiness
- **Scope:**
  - Automated test suite (unit, integration, and E2E verification).
  - Docker Compose configuration for local and staging deployment.
  - Security hardening (OWASP checklist, rate limiting, security headers, token encryption verification).
  - Runbooks and operational documentation.
- **Milestone Exit:** Production-grade release candidate ready for deployment.
