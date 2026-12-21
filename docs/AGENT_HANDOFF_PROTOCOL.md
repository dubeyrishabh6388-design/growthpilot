# GrowthPilot — Agent Handoff Protocol
*Standards for Inter-Agent Communication, Dependency Resolution, and Task Transitions*

---

## 1. Principles of Collaboration
1. **Clear Ownership:** Every task in `TASK_BOARD.md` has a single owning agent and defined inputs/outputs.
2. **Synchronized Handoff:** An agent completing a deliverable must provide:
   - Summary of changes and created files.
   - Test results or automated test coverage.
   - Known limitations, assumptions, or upstream blockers.
3. **No Siloed Architectural Drift:** Any change to a shared contract (such as an API endpoint parameter or a database column) requires explicit handoff between Database Engineer, Backend Developer, and Frontend Developer.

---

## 2. Handoff Workflows

### 2.1 Database to Backend Handoff
1. `database-engineer` writes Prisma schema and migrations.
2. `database-engineer` verifies foreign keys, indexes, and tenant scoping.
3. Handoff message sent to `backend-developer` with updated schema models and relationship semantics.
4. `backend-developer` builds repositories, DTO validation schemas, and service methods.

### 2.2 Backend to Frontend Handoff
1. `backend-developer` implements `/api/v1` controller and documents request/response types.
2. `qa-testing-engineer` verifies endpoint functionality via automated API tests.
3. Handoff message sent to `frontend-developer` with endpoint paths, DTO types, and error responses.
4. `frontend-developer` implements TanStack Query custom hook and UI view.

### 2.3 Feature Verification Handoff
1. `frontend-developer` and `backend-developer` complete feature integration.
2. Handoff message sent to `qa-testing-engineer` and `security-devops-engineer`.
3. QA runs unit, integration, and E2E verification; Security runs boundary and tenant isolation checks.
4. `self` (Orchestrator) reviews verification report before marking task `DONE` in `TASK_BOARD.md` and `DEVELOPMENT_STATUS.md`.
