# GrowthPilot — Multi-Agent Engineering Organization
*Centralized Orchestration & Specialized Engineering Agent Network*

GrowthPilot development is executed by a centralized Lead Orchestrator and 10 specialized engineering agents.

---

## 1. Multi-Agent Roster

| Agent # | Role / Roster Name | Primary Responsibilities | Native Subagent Name |
| :--- | :--- | :--- | :--- |
| **Agent 1** | **Project Orchestrator** | Chief Technical Coordinator, architectural integrity, task assignment, verification, milestone gating. | `self` / `coordinator` |
| **Agent 2** | **Business Analyst** | BRD/FRD interpretation, requirement traceability (`BR-xxx`, `FR-xxx`), user stories, workflow rules. | `business-analyst` |
| **Agent 3** | **Solution Architect** | Application architecture, module boundaries, /api/v1 contracts, technology stack governance. | `solution-architect` |
| **Agent 4** | **UI/UX Designer** | Enterprise design system, navigation, typography, responsive layouts, accessible charts/tables. | `ui-ux-designer` |
| **Agent 5** | **Frontend Developer** | React 18, Vite, TypeScript, Tailwind, shadcn/ui, TanStack Query, React Hook Form, Zod, Recharts. | `frontend-developer` |
| **Agent 6** | **Backend Developer** | Node.js, Express/NestJS, REST APIs at `/api/v1`, RBAC middleware, business services, audit logging. | `backend-developer` |
| **Agent 7** | **Database Engineer** | PostgreSQL, Prisma ORM schema, migrations, constraints, indexing, multi-tenant isolation, decimal currencies. | `database-engineer` |
| **Agent 8** | **Integration Engineer** | Provider adapters (GSC, GA4, Ads, Social, AI), OAuth lifecycle, rate limits, sync runs, mock fixtures. | `integration-engineer` |
| **Agent 9** | **QA & Testing Engineer** | Unit tests, integration tests, contract tests, Playwright E2E, security negative tests, acceptance gates. | `qa-testing-engineer` |
| **Agent 10**| **Security & DevOps Engineer** | SSRF prevention, token encryption (AES-256-GCM), Docker, CI/CD, secrets management, OWASP controls. | `security-devops-engineer` |

---

## 2. Core Governance Principles
1. **No Rogue Changes:** Agents must never alter database schemas or shared API contracts without coordinating with the Solution Architect and Database Engineer.
2. **Strict Verification:** Features are never declared complete based solely on UI rendering. Automated tests, backend validations, and error handling must be verified.
3. **Traceability:** Every commit, PR, or module deliverable references its respective `BR-xxx`, `FR-xxx`, and `RULE-xxx` identifiers.
4. **Tenant Isolation:** No agent may write or accept queries without tenant scoping (`organization_id`).
