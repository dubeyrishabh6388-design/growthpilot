# GrowthPilot
**Digital Marketing Intelligence & Automation Platform**

---

## 1. Project Overview
GrowthPilot is an enterprise-grade digital marketing operating platform. It brings together technical SEO, search performance, keyword tracking, backlink operations, content planning, social publishing, paid advertising reporting, analytics, recommendations, and management reporting into a unified operating workspace.

Based on the master specification: `GrowthPilot_Business_BRDFRD_DRD.pdf`.

---

## 2. Directory Structure
```
growthpilot/
  ├── frontend/             # React 18 + Vite + TypeScript + Tailwind + shadcn/ui SPA
  ├── backend/              # Node.js + TypeScript REST API (/api/v1)
  ├── workers/              # BullMQ background workers (Crawler, Sync, Reports)
  ├── docs/                 # Complete Architecture & Requirement Specifications
  │   ├── PROJECT_OVERVIEW.md
  │   ├── REQUIREMENTS.md
  │   ├── FUNCTIONAL_SPECIFICATION.md
  │   ├── SYSTEM_ARCHITECTURE.md
  │   ├── DATABASE_DESIGN.md
  │   ├── API_SPECIFICATION.md
  │   ├── INTEGRATION_PLAN.md
  │   ├── SECURITY_PLAN.md
  │   ├── DEVELOPMENT_ROADMAP.md
  │   ├── ACCEPTANCE_CRITERIA.md
  │   ├── OPEN_DECISIONS.md
  │   ├── AGENT_RESPONSIBILITIES.md
  │   └── AGENT_HANDOFF_PROTOCOL.md
  ├── infrastructure/       # Docker, PostgreSQL, Redis configs & DB migrations
  ├── scripts/              # Build, seed, and crawler test utilities
  ├── docker-compose.yml    # Multi-container orchestration (App, DB, Redis)
  ├── AGENTS.md             # Multi-agent roster and engineering guidelines
  ├── DEVELOPMENT_STATUS.md # Live phase milestone ledger
  ├── TASK_BOARD.md         # Active sprint task backlog
  └── README.md             # This documentation
```

---

## 3. Technology Baseline
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui primitives, TanStack Query, React Hook Form, Zod, Recharts, Lucide Icons.
- **Backend:** Node.js (v22+), TypeScript, Express/NestJS modular service architecture, REST API at `/api/v1`.
- **Database:** PostgreSQL 16 with Prisma ORM, UUID primary keys, UTC timestamps, decimal micro-currency precision, and tenant scoping (`organization_id`).
- **Queues & Cache:** Redis 7 with BullMQ.
- **Security:** Argon2id / bcrypt password hashing, AES-256-GCM token encryption, SSRF protection on crawler, multi-tenant RBAC.

---

## 4. Multi-Agent Development Team
GrowthPilot is architected and built using an orchestrated network of 10 specialized agents:
1. **Project Orchestrator** (Lead coordinator & verification)
2. **Business Analyst** (Requirements & workflows)
3. **Solution Architect** (Architecture & API contracts)
4. **UI/UX Designer** (Design system & layout)
5. **Frontend Developer** (React SPA)
6. **Backend Developer** (REST API & services)
7. **Database Engineer** (PostgreSQL & Prisma)
8. **Integration Engineer** (OAuth & provider adapters)
9. **QA & Testing Engineer** (Automated verification)
10. **Security & DevOps Engineer** (SSRF defense, encryption, Docker)

---

## 5. Development Status
See [DEVELOPMENT_STATUS.md](file:///C:/Users/rishabh/.gemini/antigravity/scratch/growthpilot/DEVELOPMENT_STATUS.md) and [TASK_BOARD.md](file:///C:/Users/rishabh/.gemini/antigravity/scratch/growthpilot/TASK_BOARD.md) for live sprint updates.
