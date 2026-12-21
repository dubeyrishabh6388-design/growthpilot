# GrowthPilot — Phase 1 Implementation Plan
## Database, Prisma ORM, Persistent Storage & Secure Backend Foundation

**Date:** 2026-11-12  
**Status:** In Progress / Authoritative Execution Plan  
**Target Milestone:** Full PostgreSQL 18 + Prisma ORM Persistence with Zero In-Memory Production State

---

## 1. Existing Architecture & Baseline

### Frontend Layer
- **Tech Stack:** React 18, TypeScript, Tailwind CSS, Lucide Icons, Recharts, Vite (with Wasm Rollup fallback).
- **Current Runtime:** Active on `http://localhost:3000` via Vite preview with backend proxying.
- **Views Implemented:** 11 active screens (Dashboard, SEO Crawler, Keywords, Content & Approvals, Social, Analytics, Campaigns, AI Assistant, Audit Logs, Settings, Login).

### Backend Layer
- **Tech Stack:** Node.js (CommonJS, target ES2022), Express 4.21, TypeScript 5.8, Zod 3.24, bcryptjs 3.0, jsonwebtoken 9.0.
- **Current Runtime:** Active on `http://localhost:4000/api/v1` via daemon task.
- **Routes:** 12 route groups mounted at `/api/v1` (auth, workspaces, brands, crawler, keywords, content, approvals, social, campaigns, ai, audit-logs, integrations).

### Current Database Implementation (The Gap)
- **Status:** In-memory mock store (`backend/src/models/store.ts`) with synthetic seed data.
- **Prisma Schema:** `backend/prisma/schema.prisma` already defines 27 models mapped from the 24-page specification PDF, but is unmigrated and disconnected from the running controllers.
- **Critical Risk:** Any server restart or process exit obliterates all created accounts, campaigns, articles, and audit logs.

---

## 2. Identified Gaps & Technical Debt

1. **In-Memory Store Coupling:** Every controller directly imports `db` from `models/store.ts`. There is no repository layer isolating database queries from HTTP request handling.
2. **Missing Token Lifecycle:** Access tokens use a static JWT secret; refresh tokens do not exist in the database, meaning token revocation, reuse detection, and session invalidation are impossible.
3. **Weak Tenant Isolation:** While `workspaceId` filters exist in `store.ts`, fine-grained database-level multi-tenant constraints and cross-organization access guards are missing.
4. **Synchronous Execution:** Data writes to `store.ts` are synchronous in-memory array mutations; they do not handle async database transactions, foreign key violations, or connection pool exhaustion.
5. **Database Provisioning:** PostgreSQL 18 is installed locally, but requires an isolated, dedicated database instance and credentials configured via `DATABASE_URL`.

---

## 3. Files Requiring Creation & Modification

### Database & Configuration
- `backend/prisma/schema.prisma` — Review and update with `RefreshToken` model, correct indexing, cascading rules, and unique constraints.
- `backend/.env.example` — Document `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `PORT`, `NODE_ENV`.
- `backend/.env` — Environment configuration for local development.
- `docker-compose.yml` — Containerized PostgreSQL 16/18 option for Docker-enabled environments.
- `backend/scripts/setup-db.ps1` — Automated script to initialize dedicated local PostgreSQL cluster on port 5433 using installed `initdb` and `pg_ctl`.

### Persistence & Data Access Layer (New Architecture)
- `backend/src/config/database.ts` — Prisma client singleton with lifecycle logging and connection failure handling.
- `backend/src/repositories/` (New Repository Layer):
  - `user.repository.ts` — User queries, password verification, refresh token management.
  - `workspace.repository.ts` — Organizations, workspaces, and memberships.
  - `brand.repository.ts` — Brands, websites, and connected domains.
  - `campaign.repository.ts` — Campaigns, budgets, and milestones.
  - `content.repository.ts` — Articles, revisions, and approval transitions.
  - `seo.repository.ts` — Crawls, audits, and keyword tracking.
  - `social.repository.ts` — Social accounts and scheduled posts.
  - `audit.repository.ts` — Immutable audit log recording.

### Controller & Middleware Refactoring
- `backend/src/middleware/auth.ts` — Enforce short-lived access tokens, database-backed user existence, and token verification.
- `backend/src/middleware/tenant.ts` — Multi-tenant boundary check: verify requesting user belongs to requested workspace/organization.
- `backend/src/controllers/auth.controller.ts` — Login, registration, refresh token rotation, logout.
- `backend/src/controllers/workspaces.controller.ts` — Database-backed workspace management.
- `backend/src/controllers/brands.controller.ts` — Database-backed brand portfolio.
- `backend/src/controllers/campaigns.controller.ts` — Database-backed campaign tracking.
- `backend/src/controllers/content.controller.ts` — Database-backed content management.
- `backend/src/controllers/approvals.controller.ts` — Database-backed approval workflow.
- `backend/src/controllers/keywords.controller.ts` — Database-backed keyword tracking.
- `backend/src/controllers/crawler.controller.ts` — Database-backed crawls and audits.
- `backend/src/controllers/audit.controller.ts` — Database-backed audit logs.

### Testing & Verification
- `backend/src/tests/db.test.ts` — Prisma connection, CRUD, constraints, transaction rollbacks.
- `backend/src/tests/persistence.test.ts` — Data survival across restart simulations.
- `backend/src/tests/auth_security.test.ts` — Refresh token rotation, reuse detection, revocation, cross-tenant denial.
- `backend/src/tests/regression.test.ts` — Existing API contracts preserved.

---

## 4. Agent Responsibilities & Task Allocation

| Agent Role | Primary Deliverable | Coordination Rules |
| :--- | :--- | :--- |
| **Orchestrator** | Implementation Plan, integration reviews, test verification, completion report | Coordinates sequential milestones; halts execution if migrations or tests fail. |
| **Database Engineer** | Local PG 18 initialization, `schema.prisma` updates, migration generation & seeding | Owns `backend/prisma/` and database setup scripts. |
| **Backend Developer** | Repositories, controller refactoring, transaction boundaries | Owns `backend/src/repositories/` and `backend/src/controllers/`. |
| **Security Engineer** | JWT + Refresh Token rotation, token reuse detection, tenant isolation middleware | Owns `backend/src/middleware/` and auth security logic. |
| **QA Engineer** | Database integration tests, persistence tests, security tests, regression verification | Owns `backend/src/tests/`. |
| **DevOps Engineer** | Environment validation, connection lifecycle, Docker compose, backup scripts | Owns `.env.example`, `docker-compose.yml`, setup documentation. |

---

## 5. Migration Strategy & Rollback Plan

1. **Dedicated Database Provisioning:** Initialize dedicated PostgreSQL 18 cluster on port 5433 or utilize configured `DATABASE_URL`.
2. **Schema Validation:** Run `npx prisma validate` and `npx prisma format`.
3. **Migration Execution:** Run `npx prisma migrate dev --name init` or `npx prisma db push` to generate initial tables.
4. **Client Generation:** Run `npx prisma generate` to produce type-safe `@prisma/client`.
5. **Seeding:** Run idempotent seed script populating demo enterprise organization, workspaces, admin user, mock brand, and initial keywords.
6. **Rollback Plan:**
   - In case of database connection or migration errors, migrations are recorded in `prisma/migrations`.
   - The dev cluster can be reset or re-migrated cleanly without impacting any system-level databases.

---

## 6. Testing Strategy

1. **Unit & Database Layer:** Test CRUD, foreign keys, unique email/slug constraints, and multi-write transaction rollbacks.
2. **Security & Authentication Layer:** Test bcrypt hash validation, access token expiration, refresh token rotation (single-use semantics), refresh token revocation on logout, and cross-workspace access rejection (HTTP 403).
3. **Persistence Verification:** Verify that entities created in a running process persist and can be read back after restarting the backend process.
4. **Regression API Tests:** Ensure all existing 12 route endpoints maintain identical JSON schemas for frontend compatibility.
