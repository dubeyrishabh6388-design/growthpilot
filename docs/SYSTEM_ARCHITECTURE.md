# GrowthPilot — System Architecture Document
*Technical Solution Design, Module Boundaries, and Infrastructure Plan*

---

## 1. High-Level Architecture Overview

GrowthPilot employs a decoupled, multi-tier enterprise architecture:

```
┌────────────────────────────────────────────────────────┐
│                   React 18 SPA (Vite)                  │
│       Tailwind CSS + shadcn/ui + TanStack Query        │
│          Responsive Desktop / Tablet / Mobile          │
└──────────────────────────┬─────────────────────────────┘
                           │ HTTPS / REST JSON (/api/v1)
                           ▼
┌────────────────────────────────────────────────────────┐
│             Node.js / TypeScript Core API              │
│  ├── Authentication & Session Management (JWT/Argon2)  │
│  ├── Multi-Tenant RBAC Middleware (Tenant Scoping)     │
│  ├── Business Logic Services (SEO, Content, Ads, etc.) │
│  ├── Audit Logging & Observability Interceptors        │
│  └── OpenAPI / Swagger Specification Contracts         │
└──────────────┬──────────────────────────┬──────────────┘
               │                          │
               ▼                          ▼
┌───────────────────────────────┐  ┌────────────────────────────────────┐
│      PostgreSQL Database      │  │        Redis 7 (In-Memory)         │
│     (Prisma ORM Layer)        │  │  ├── BullMQ Job Queues             │
│  ├── Multi-Tenant Schemas     │  │  ├── API Rate Limiting             │
│  ├── Foreign Key Constraints  │  │  ├── Idempotency Tokens            │
│  └── Indexed Analytical Facts │  │  └── Distributed Locks             │
└───────────────────────────────┘  └─────────────────┬──────────────────┘
                                                     │
                                                     ▼
┌───────────────────────────────────────────────────────────────────────┐
│                    BullMQ Background Workers                          │
│  ├── Crawler Worker (Bounded, SSRF-safe, robots.txt, HTML parser)     │
│  ├── Provider Sync Worker (GSC, GA4, Google Ads, Social APIs)         │
│  ├── Report Generator Worker (Puppeteer/PDF & CSV Streamer)           │
│  ├── Scheduled Publishing Worker (Social & Content dispatch)          │
│  └── Alert Evaluator Worker (Threshold monitoring & notifications)    │
└──────────────────────────────────┬────────────────────────────────────┘
                                   │
                                   ▼
┌───────────────────────────────────────────────────────────────────────┐
│               External Integration Adapters Layer                     │
│  ├── Google Search Console Adapter   ├── Google Analytics 4 Adapter   │
│  ├── Google Ads Read Adapter         ├── Social Media Adapters        │
│  ├── PageSpeed / CrUX Adapter        └── Mock Testing Adapters        │
└───────────────────────────────────────────────────────────────────────┘
```

---

## 2. Component Responsibilities

### 2.1 React Frontend Client
- Single Page Application built with React 18, Vite, and TypeScript.
- Component library based on Tailwind CSS and shadcn/ui primitives for an accessible, enterprise-grade aesthetic.
- Global state managed via TanStack Query (react-query) for server synchronization, caching, and optimistic updates.
- Client-side routing with React Router v6 enforcing role-based route guards and tenant context.
- Responsive layout supporting Desktop (1440px+), Laptop (1024px), Tablet (768px), and Mobile (<768px).

### 2.2 Node.js Core API (`/api/v1`)
- Modular service architecture (Express / NestJS conventions).
- Strict separation into Controllers (HTTP routing, parameter validation), Services (business rules and workflows), and Repositories (Prisma database access).
- Tenant scoping middleware: extracts user's active `organization_id` from validated JWT; injects tenant scope into all queries.
- Uniform JSON response envelope and error format.

### 2.3 Database Tier (PostgreSQL + Prisma)
- Relational schema enforcing referential integrity, unique constraints, and check constraints.
- UUID v4 primary keys across all tables.
- All monetary values stored as exact integers in micro-units (1 USD = 1,000,000 micros) or exact SQL Decimals.
- Strategic B-tree and composite indexes on `(organization_id, created_at)` and `(website_id, date)`.

### 2.4 Asynchronous Worker Subsystem (BullMQ + Redis)
- Separate worker processes that run independently from HTTP API instances.
- Five dedicated queues:
  1. `crawler-queue`: Handles website crawls with strict concurrency limits (max 2 concurrent per domain).
  2. `sync-queue`: Periodically pulls data from GSC, GA4, and Google Ads with rate-limiting and exponential backoff.
  3. `report-queue`: Generates heavy PDF summaries and CSV exports.
  4. `publish-queue`: Dispatches scheduled social posts.
  5. `alert-queue`: Evaluates anomaly thresholds post-sync and emits in-app alerts.

---

## 3. API Design & Conventions

### 3.1 Standard Response Envelopes
Successful response:
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "timestamp": "2026-11-12T06:30:00Z",
    "requestId": "req_a1b2c3d4",
    "pagination": {
      "page": 1,
      "limit": 25,
      "total": 120,
      "totalPages": 5
    }
  }
}
```

Standard Error Envelope:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "The request payload contains invalid fields.",
    "details": [
      { "field": "domain", "issue": "Invalid domain format" }
    ],
    "requestId": "req_a1b2c3d4",
    "timestamp": "2026-11-12T06:30:00Z"
  }
}
```

---

## 4. Security & Isolation Architecture
1. **Zero Client Trust:** Organization ID and User Role are never accepted from request bodies or URL path parameters without validating that the authenticated session owns that scope.
2. **SSRF Guard on Crawler:**
   - Pre-crawl DNS resolution checks destination IP.
   - Denies RFC 1918 (Private IP) and link-local ranges: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `127.0.0.0/8`, `169.254.169.254`.
   - Domain whitelist validation: only crawls verified URLs belonging to the registered website.
3. **Envelope Encryption:** OAuth refresh tokens and API secrets are encrypted using AES-256-GCM before database insertion.
