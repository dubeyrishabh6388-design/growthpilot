# GrowthPilot — Phase 2 Implementation Plan
## Redis 7 + BullMQ Asynchronous Background Job Architecture

**Date:** 2026-11-12  
**Status:** In Progress / Authoritative Execution Plan  
**Target Milestone:** Asynchronous Job Processing Subsystem Decoupled from HTTP Request Cycle

---

## 1. Baseline & Phase 1 Verification

- **PostgreSQL 18.6 Connection:** Verified active on `localhost:5432` (`DATABASE_URL="postgresql://postgres:Root@localhost:5432/postgres?schema=public"`).
- **Security Check:** Verified `pg_hba.conf` uses `scram-sha-256` password authentication across local and host connections.
- **Test Suite Status:** 25/25 native and database tests passing (100% pass rate).
- **Identified Gap for Phase 2:**
  - Heavy tasks (crawler scans, OAuth provider synchronizations, report exports, and social scheduled publishing) currently execute synchronously inside the Express HTTP request loop.
  - A long-running crawl or heavy PDF export blocks the thread, risks gateway timeouts (HTTP 504), and lacks retry/backoff policies, concurrency limits, or dead-letter queue management.

---

## 2. Queue Architecture & Responsibilities

BullMQ requires clean decoupling between the API producers, queue definitions, worker consumers, and event listeners:

```
[ HTTP Controller / API Client ]
             │
             ▼ (Enqueue Job with Payload & Idempotency Key)
    ┌─────────────────┐
    │  Job Producers  │ (src/queues/*.producer.ts)
    └────────┬────────┘
             │
             ▼
    ┌─────────────────┐
    │  BullMQ Queues  │ (Redis 7 Persistence Engine)
    │  - crawler      │
    │  - sync         │
    │  - export       │
    │  - social       │
    └────────┬────────┘
             │
             ▼ (Concurrent Worker Threads / Processors)
    ┌─────────────────┐
    │ Background      │ (src/workers/*.worker.ts)
    │ Processors      │ 
    └────────┬────────┘
             │
             ▼ (Update Status, Health Score & Artifacts)
    ┌─────────────────┐
    │ PostgreSQL 18   │ (crawl_runs, sync_runs, report_runs, social_posts)
    └─────────────────┘
```

---

## 3. Targeted Queues & Job Specifications

| Queue Name | Job Type | Concurrency | Retry / Backoff | Idempotency Key | Target Persistence |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **`crawler-queue`** | `EXECUTE_CRAWL` | 2 | 3 attempts, exponential backoff (2s, 4s, 8s) | `crawl:${websiteId}:${date}` | `crawl_runs`, `crawl_pages`, `seo_issues` |
| **`sync-queue`** | `SYNC_PROVIDER` | 3 | 5 attempts, exponential backoff (5s, 10s, 20s) | `sync:${integrationId}:${date}` | `sync_runs`, `ad_daily_metrics`, `analytics_daily` |
| **`export-queue`** | `GENERATE_REPORT` | 2 | 2 attempts, linear backoff (3s) | `export:${reportId}:${timestamp}` | `report_runs` (file status & path) |
| **`social-publish-queue`**| `PUBLISH_POST` | 4 | 3 attempts, exponential backoff (10s) | `social:${postId}` | `social_posts` (`PUBLISHED`, `FAILED`) |

---

## 4. File Structure & Module Allocation

```
backend/src/
├── config/
│   ├── database.ts        # Prisma PostgreSQL Client
│   └── redis.ts           # Redis 7 / ioredis Client & Connection Manager
├── queues/                # Queue Definitions & Producers
│   ├── base.queue.ts      # Shared queue options & connection binding
│   ├── crawler.queue.ts   # crawler-queue definition & producer
│   ├── sync.queue.ts      # sync-queue definition & producer
│   ├── export.queue.ts    # export-queue definition & producer
│   ├── social.queue.ts    # social-publish-queue definition & producer
│   └── index.ts           # Unified queue registry & status inspection
├── workers/               # Asynchronous Background Workers
│   ├── crawler.worker.ts  # Web crawl execution & SEO analysis
│   ├── sync.worker.ts     # GSC/GA4/Ads mock sync processor
│   ├── export.worker.ts   # CSV/PDF document generation
│   ├── social.worker.ts   # Social media schedule publisher
│   └── index.ts           # Worker lifecycle manager (start/stop)
├── modules/
│   └── jobs/              # Job Inspection & Management APIs
│       └── jobs.controller.ts # GET /api/v1/jobs, GET /:id, POST /:id/cancel
└── tests/
    └── phase2.test.ts     # Automated BullMQ & Queue verification suite
```

---

## 5. Security, Tenant Isolation & Resilience

1. **Tenant-Level Scoping:** Every job payload must contain `organizationId`. The `jobs.controller.ts` validates that the requesting user's `organizationId` matches the job payload before revealing status or permitting cancellation.
2. **Payload Validation:** Every job payload is validated using Zod schemas at the producer boundary before enqueuing to Redis.
3. **No Credential Leakage:** OAuth tokens, client secrets, and passwords are never logged or stored in plain BullMQ job data.
4. **Graceful Shutdown:** During SIGTERM / SIGINT, workers stop taking new jobs and complete in-flight tasks within a 10-second grace period before closing Redis connections.
5. **Connection Fault Tolerance:** If Redis becomes temporarily unreachable, producers return clear service-unavailable errors without terminating the main Express HTTP server.
