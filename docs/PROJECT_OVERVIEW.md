# GrowthPilot — Project Overview
**Digital Marketing Intelligence & Automation Platform**
*Version 1.0 — Architecture & Specification Baseline*

---

## 1. Executive Summary & Vision
GrowthPilot is a centralized, multi-brand, multi-website marketing operations platform. It brings together technical SEO, search performance, keyword tracking, backlink operations, content planning, social publishing, paid advertising reporting, analytics, recommendations, and management reporting.

The platform helps digital marketing teams plan work, execute campaigns, monitor real-time results, identify issues, assign owners, and make evidence-based decisions from a single unified operating workspace.

### Core Product Principle
> **"Connect data, workflow, and insight."**  
> GrowthPilot is not intended to replace specialist data providers where licensed backlink indexes, keyword search volumes, or global search rankings are needed. Instead, it aggregates, normalizes, correlates, and operationalizes this data into actionable workflows with human accountability.

---

## 2. Platform Boundaries
GrowthPilot clearly separates internal platform capabilities from external provider domains:

| GrowthPilot Internal Domain (Owned) | External Provider Domain (Connected) |
| :--- | :--- |
| Workspaces, organizations, brands, website registry | Google Search Console (Search indexing / rankings) |
| Roles, permissions, access delegation, and audit trails | Google Analytics 4 (Behavioral analytics & conversions) |
| Technical SEO crawler and issue remediation pipeline | Google Ads (Ad delivery, bidding, billing, campaign serving) |
| Content briefs, editorial editor, versions, review queue | Social Networks (Meta, LinkedIn, YouTube, X, Pinterest) |
| Editorial calendar, scheduling, and manual handoffs | Licensed Backlink / Keyword Indexes (Semrush, Ahrefs, DataForSEO) |
| Campaign and cross-channel task management | Email Delivery Services (SendGrid, Postmark, AWS SES) |
| Executive and operational dashboards, exports, and alerts | Large Language Models (OpenAI / Anthropic APIs for AI drafts) |

---

## 3. Key Business Objectives
- **BR-OBJ-01:** Single portfolio view of marketing assets, brands, and performance.
- **BR-OBJ-02:** Standard planning, content approval, execution tracking, and reporting.
- **BR-OBJ-03:** Reduce repetitive data collection and recurring report preparation by at least 50%.
- **BR-OBJ-04:** Improve technical SEO and backlink-change visibility.
- **BR-OBJ-05:** Improve campaign accountability, budget visibility, and decision traceability.
- **BR-OBJ-06:** Enable evidence-based optimization and AI-assisted productivity with strict human-in-the-loop controls.

---

## 4. Key Performance Indicators (KPIs)
GrowthPilot standardizes metric definitions across fragmented channels:
- **SEO Health Score:** Weighted audit score based on crawl findings (Critical: -15, High: -8, Medium: -3, Low: -1).
- **Organic Clicks / Impressions / CTR / Average Position:** Ingested from Google Search Console API.
- **Sessions, Users, Conversions, Revenue:** Ingested from Google Analytics 4 API with attribution metadata.
- **Ad Spend, Impressions, Clicks, CPC, ROAS:** Ingested from Google Ads API (strictly reporting-only for MVP).
- **Social Engagement Rate:** Engagements divided by platform reach/impressions with network-specific definitions preserved.
- **Task Completion Rate:** Completed eligible tasks divided by total planned tasks.

---

## 5. Technology Baseline
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui component library, React Router, TanStack Query, React Hook Form, Zod, Recharts.
- **Backend:** Node.js LTS, TypeScript, Express / NestJS modular service architecture, REST API versioned at `/api/v1`.
- **Database:** PostgreSQL with Prisma ORM, UUID primary keys, UTC timestamps, tenant-scoping (`organization_id`), and decimal/micro currency representation.
- **Asynchronous Processing:** Redis + BullMQ for background queues (crawler, sync runs, report exports, AI generations).
- **Security:** Argon2id / bcrypt password hashing, JWT/cookie session rotation, AES-256-GCM token encryption, SSRF protection on crawler, and role-based access control (RBAC).
