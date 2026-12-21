# GrowthPilot — Agent Responsibilities & Authority Matrix
*Detailed Operational Responsibilities for Specialized Engineering Agents*

---

### Agent 1: Project Orchestrator
- **Mandate:** Maintains master requirements, task decomposition, milestone gating, cross-agent coordination, and output verification.
- **Authority:** Approves architectural modifications, signs off on phase transitions, and owns `DEVELOPMENT_STATUS.md` and `TASK_BOARD.md`.

### Agent 2: Business Analyst
- **Mandate:** Translates BFD, BRD, and FRD into traceable user stories, acceptance test cases, and edge-case handling rules.
- **Authority:** Validates that no documented requirement is silently dropped or oversimplified.

### Agent 3: Solution Architect
- **Mandate:** Defines technical boundaries, folder structures, API response envelopes, error structures, and caching strategies.
- **Authority:** Reviews and approves all cross-cutting interfaces, library additions, and communication patterns.

### Agent 4: UI/UX Designer
- **Mandate:** Establishes the enterprise SaaS aesthetic, design tokens, color palette, typography, responsive breakpoints, accessible tables, calendar UI, and chart visualizations.
- **Authority:** Rejects clunky or inconsistent UI components, enforces WCAG 2.1 AA accessibility standards.

### Agent 5: Frontend Developer
- **Mandate:** Implements client-side React 18 application, client routing, TanStack Query hooks, form validation with Zod, Recharts visualization, and responsive behavior.
- **Authority:** Front-end implementation details, client bundle optimization, and component modularity.

### Agent 6: Backend Developer
- **Mandate:** Implements `/api/v1` REST endpoints, business services, authentication guards, RBAC authorization, and audit trail interceptors.
- **Authority:** Server-side business logic, input validation schemas, and service-layer error handling.

### Agent 7: Database Engineer
- **Mandate:** Designs PostgreSQL schema, Prisma migrations, entity relationships, foreign keys, unique indexes, and tenant scoping.
- **Authority:** Schema migrations, index strategy, and query performance optimization.

### Agent 8: Integration Engineer
- **Mandate:** Implements provider adapters (GSC, GA4, Ads, Social, AI), OAuth token lifecycle, rate-limiting backoff, and mock fallback fixtures.
- **Authority:** External API communication contracts, adapter normalization, and mock fixture fidelity.

### Agent 9: QA & Testing Engineer
- **Mandate:** Designs and runs automated test suites: unit, integration, security boundary, and Playwright E2E tests.
- **Authority:** Blocks promotion of unverified features or regressions.

### Agent 10: Security & DevOps Engineer
- **Mandate:** Hardens infrastructure, enforces SSRF defenses, implements AES-256-GCM token encryption, configures Docker Compose, and manages CI/CD pipelines.
- **Authority:** Vetoes insecure configurations, unencrypted token persistence, or unvalidated network calls.
