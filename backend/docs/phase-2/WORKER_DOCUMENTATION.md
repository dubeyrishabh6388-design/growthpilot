# GrowthPilot Phase 2: Worker Processors & Implementation Details

## 1. Overview
The GrowthPilot worker subsystem operates 4 decoupled background processors responsible for executing long-running business logic while maintaining complete transactional and audit traceability in PostgreSQL.

---

## 2. Worker Specifications

### 2.1. Crawler Worker (`crawler.worker.ts`)
- **Queue:** `crawler-queue`
- **Concurrency:** 2
- **Responsibilities:**
  - Transitions `crawl_runs` record from `QUEUED` to `RUNNING`.
  - Simulates/executes bounded web crawling conforming to `maxDepth` and `pageCap`.
  - Performs simulated checks for HTTP 200, missing titles, broken canonicals, and duplicate meta tags.
  - Inserts individual `crawl_pages` records linked to the `crawl_runs` entity.
  - Computes holistic site `healthScore` (0–100 scale).
  - Updates `crawl_runs` with final metrics and `COMPLETED` status.
  - Generates immutable `audit_logs` event upon completion or failure.

### 2.2. Sync Worker (`sync.worker.ts`)
- **Queue:** `sync-queue`
- **Concurrency:** 3
- **Responsibilities:**
  - Coordinates provider synchronization across Google Search Console (`GSC`), Google Analytics 4 (`GA4`), and Google Ads.
  - Validates integration credentials before querying.
  - Safely records `CREDENTIALS_REQUIRED` status if tokens are unconfigured, rather than generating mock external telemetry.
  - Increments `sync_runs` record with processed metrics count.
  - Updates `integrations.lastSyncedAt` timestamp.

### 2.3. Export Worker (`export.worker.ts`)
- **Queue:** `export-queue`
- **Concurrency:** 2
- **Responsibilities:**
  - Asynchronously renders PDF and CSV marketing deliverables.
  - Updates `report_runs` record from `GENERATING` to `COMPLETED`.
  - Records file size, virtual storage path, and completion timestamp.
  - Ensures export file paths are securely namespaced by `organizationId`.

### 2.4. Social Worker (`social.worker.ts`)
- **Queue:** `social-publish-queue`
- **Concurrency:** 5
- **Responsibilities:**
  - Consumes scheduled social media posts for LinkedIn, Twitter/X, and Facebook.
  - Respects scheduled delivery timestamps (`delayMs`).
  - Updates `social_posts.status` to `PUBLISHED` upon successful simulated dispatch.
  - Records social platform IDs and delivery confirmations in `social_post_targets`.

---

## 3. Reliability & Dead Letter Handling
- Every worker implements a standard `try...catch` wrapper.
- When an unexpected error or network timeout occurs:
  1. The error message and stack trace are attached to the job metadata.
  2. The job transitions to the `failed` set in BullMQ.
  3. BullMQ automatically reschedules the job according to the configured exponential backoff policy.
  4. If all retry attempts are exhausted, the job moves to the permanent dead-letter state, and a high-severity `audit_logs` entry is recorded for operator intervention.
