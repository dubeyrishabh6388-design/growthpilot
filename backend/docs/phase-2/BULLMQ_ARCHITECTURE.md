# GrowthPilot Phase 2: BullMQ & Queue Architecture

## 1. Executive Summary
GrowthPilot Phase 2 introduces enterprise-grade asynchronous background processing powered by **BullMQ** on top of **Redis 7**. Heavy, distributed, and long-running marketing operations (SEO web crawling, third-party analytics synchronization, PDF/CSV report generation, and social publishing) are fully decoupled from synchronous HTTP request-response cycles.

---

## 2. Queue Topology & Structure

```mermaid
flowchart TD
    subgraph HTTP Controllers (Producers)
        CrawlCtrl["crawler.controller.ts"]
        IntegCtrl["integrations.controller.ts"]
        ReportCtrl["reports.controller.ts"]
        SocialCtrl["social.controller.ts"]
    end

    subgraph BullMQ Queue Producers
        Q1["crawler-queue<br/>(Concurrency: 2)"]
        Q2["sync-queue<br/>(Concurrency: 3)"]
        Q3["export-queue<br/>(Concurrency: 2)"]
        Q4["social-publish-queue<br/>(Concurrency: 5)"]
    end

    subgraph Redis 7 / Memory Engine
        R1[(crawler-queue stream & sets)]
        R2[(sync-queue stream & sets)]
        R3[(export-queue stream & sets)]
        R4[(social-publish-queue stream & sets)]
    end

    subgraph Background Workers (Consumers)
        W1["crawler.worker.ts"]
        W2["sync.worker.ts"]
        W3["export.worker.ts"]
        W4["social.worker.ts"]
    end

    subgraph Persistent Storage & Audit
        PG[(PostgreSQL 18)]
        Audit[(audit_logs)]
    end

    CrawlCtrl -->|addCrawlJob| Q1 --> R1 --> W1
    IntegCtrl -->|addSyncJob| Q2 --> R2 --> W2
    ReportCtrl -->|addExportJob| Q3 --> R3 --> W3
    SocialCtrl -->|addSocialPublishJob| Q4 --> R4 --> W4

    W1 -->|Updates crawl_runs & crawl_pages| PG
    W2 -->|Updates sync_runs & integrations| PG
    W3 -->|Updates report_runs| PG
    W4 -->|Updates social_posts| PG

    W1 & W2 & W3 & W4 -.->|Emits audit event| Audit
```

---

## 3. Registered Queues & Retry Configurations

| Queue Name | Primary Producer | Default Retries | Backoff Strategy | Concurrency | Deduplication Strategy |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `crawler-queue` | `addCrawlJob` | 3 | Exponential (2s base) | 2 | `crawl:{websiteId}:{crawlRunId}` |
| `sync-queue` | `addSyncJob` | 5 | Exponential (5s base) | 3 | `sync:{integrationId}:{timestamp}` |
| `export-queue` | `addExportJob` | 2 | Fixed (3s delay) | 2 | `export:{reportId}:{reportRunId}` |
| `social-publish-queue` | `addSocialPublishJob` | 3 | Exponential (10s base) | 5 | `social:{postId}` |

---

## 4. Job Management API Contracts

All job management endpoints require bearer JWT authentication and enforce strict **tenant isolation** (organizations cannot inspect or manipulate jobs belonging to another organization).

### 4.1. List Jobs
- **Route:** `GET /api/v1/jobs`
- **Query Params:**
  - `queueName`: Filter by queue name (e.g., `crawler-queue`).
  - `status`: Filter by state (`all`, `waiting`, `active`, `completed`, `failed`, `delayed`).
  - `limit`: Default `20`, maximum `100`.
  - `offset`: Pagination offset.
- **Access:** All authenticated users (scoped to user's `organizationId`).

### 4.2. Get Single Job Details
- **Route:** `GET /api/v1/jobs/:queueName/:id`
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "id": "crawl:web-01:run-01",
      "queueName": "crawler-queue",
      "name": "EXECUTE_CRAWL",
      "state": "completed",
      "progress": 100,
      "data": { "crawlRunId": "run-01", "websiteId": "web-01", "organizationId": "org-01" },
      "returnValue": { "pagesCrawled": 42, "healthScore": 91 },
      "timestamp": "2026-11-12T10:00:00.000Z"
    }
  }
  ```

### 4.3. Cancel / Abort Job
- **Route:** `POST /api/v1/jobs/:queueName/:id/cancel`
- **Rules:** Cannot cancel completed or failed jobs. Emits `CROSS_TENANT_FORBIDDEN` (HTTP 403/404) if the job belongs to another tenant.

### 4.4. Aggregate Metrics
- **Route:** `GET /api/v1/jobs/metrics`
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "metrics": {
        "crawler-queue": { "waiting": 0, "active": 0, "completed": 12, "failed": 0, "delayed": 0 },
        "sync-queue": { "waiting": 1, "active": 1, "completed": 45, "failed": 1, "delayed": 0 },
        "export-queue": { "waiting": 0, "active": 0, "completed": 8, "failed": 0, "delayed": 0 },
        "social-publish-queue": { "waiting": 3, "active": 0, "completed": 19, "failed": 0, "delayed": 3 }
      }
    }
  }
  ```

---

## 5. Lifecycle & Graceful Shutdown
1. When `SIGTERM` or `SIGINT` is received, `startServer()` intercepts the event.
2. Active HTTP listeners stop accepting new connections.
3. `stopWorkers()` pauses and closes all BullMQ workers, allowing in-flight jobs up to 10 seconds to persist checkpoint state.
4. `closeAllQueues()` terminates queue producer connections.
5. `closeRedisConnection()` quits Redis TCP connections cleanly.
6. `prisma.$disconnect()` releases the PostgreSQL connection pool.
