# GrowthPilot — Phase 5: Social Media Management & Publishing
## Comprehensive Architecture Blueprint & Implementation Plan

**Document Version:** 1.0.0  
**Date:** November 13, 2026  
**Auditor / Architect:** Senior Backend Engineer & Cloud Solutions Architect  
**Scope:** Strict Read-Only Review of Existing Codebase, Feasibility Analysis of Social Network APIs, Architecture Design & Step-by-Step Implementation Roadmap for Phase 5  
**Current Codebase Status:** Phase 4.1 Production Verified (129/129 Tests Passing, PostgreSQL 18.6, Redis 7.2.5 active)  

---

## 1. Executive Summary

Phase 5 extends GrowthPilot from SEO and Long-Form Content Operations into a full-lifecycle **Social Media Management and Multi-Network Publishing Platform**. 

The objective of Phase 5 is to empower multi-tenant marketing teams to connect social accounts across brands, compose customized multi-platform content with rich media, schedule and publish posts through official network APIs, coordinate editorial approvals using GrowthPilot's existing workflow engine, and monitor published post analytics.

### Core Architectural Principles for Phase 5
1. **Zero Mock Publishing in Production:** Never simulate successful publishing. All published posts must interact with authentic provider APIs (Meta Graph API, LinkedIn REST API, X API v2, YouTube Data API v3) when configured, or fail safely with structured, actionable status codes (`PROVIDER_NOT_CONFIGURED`, `TOKEN_EXPIRED`, `MEDIA_UNSUPPORTED`).
2. **Unified Approval Reuse:** Seamlessly reuse GrowthPilot's existing Phase 4 `Approval` entity and anti-self-approval workflow rather than building a redundant, disconnected review system.
3. **Strict Multi-Tenant Isolation:** Accounts, credentials, posts, media assets, and analytics are partitioned strictly by `organizationId` and optional `brandId`. Background workers must never dispatch content across tenant boundaries.
4. **Encrypted Token Vault:** OAuth refresh and access tokens must never be stored in plain text. Stored credentials must use AES-256-GCM authenticated encryption at rest with unique per-record initialization vectors (IV).
5. **Resilient Asynchronous Dispatch:** Social publishing operates through BullMQ (`social-publish-queue`) with deterministic job IDs for idempotency, exponential backoff retries, rate-limit awareness, and zero PostgreSQL foreign-key errors.

---

## 2. Review of Existing Architecture & Feature Status

An exhaustive, read-only audit of the current repository was performed across frontend, backend, database schema, workers, queues, and test suites.

### Existing Architecture Overview

```
 growthpilot/
 ├── backend/
 │   ├── prisma/
 │   │   └── schema.prisma         <- 18+ models; baseline SocialAccount, SocialPost, SocialPostTarget exist
 │   ├── src/
 │   │   ├── config/               <- PostgreSQL (Prisma 6.19), Redis (ioredis 5.4), Memurai daemon
 │   │   ├── common/               <- JWT auth, RBAC, crypto utils, error handlers
 │   │   ├── modules/
 │   │   │   ├── auth/             <- HttpOnly refresh cookies, in-memory access tokens, rotation
 │   │   │   ├── content/          <- Studio CRUD, atomic OCC, workflow engine, calendar
 │   │   │   ├── social/           <- Minimal prototype controller (2 endpoints)
 │   │   │   └── ai/               <- Gemini/OpenAI brief/outline generation guard
 │   │   ├── queues/               <- BullMQ base, crawler, sync, export, social, content queues
 │   │   ├── workers/              <- 5 active BullMQ workers including placeholder social worker
 │   │   └── tests/                <- 129 passing regression tests (Phases 1, 2, 3, 4, 4.1)
 └── frontend/
     ├── src/
     │   ├── components/           <- Header, Sidebar, MetricCard, SourceBadge
     │   ├── context/              <- AuthContext (in-memory token + HttpOnly cookie management)
     │   ├── pages/
     │   │   ├── SocialMediaPage   <- Single-page composer & mock table prototype
     │   │   ├── ContentOperations <- Full-featured Phase 4 Content Studio (calendar, revisions, OCC)
     │   │   └── ...               <- Executive, SEO, Paid Media, Backlinks, Audit Logs
     │   └── services/apiClient    <- Axios wrapper with CSRF headers and token refresh interceptors
```

---

### Existing Feature Implementation Status Matrix

| Component / Feature | Implementation Status | Evidence / File Location | Details & Technical Assessment |
|---|:---:|---|---|
| **Database: Social Models** | **Partially Implemented** | `backend/prisma/schema.prisma` (`SocialAccount`, `SocialPost`, `SocialPostTarget`) | Models exist in schema, but lack critical fields: `SocialAccount` lacks `organizationId`, `brandId`, status, handle, token expiry; `SocialPost` lacks `brandId`, OCC version, and rich media assets. |
| **Database: Integration Model** | **Partially Implemented** | `backend/prisma/schema.prisma` (`Integration`) | Contains `encryptedCredentials String`, `provider String`, `organizationId`. Supports 1-to-many `socialAccounts`. Needs encryption helper integration. |
| **Database: Unified Approvals** | **Fully Implemented** | `backend/prisma/schema.prisma` (`Approval`) | Supports `entityType === 'SOCIAL_POST'`. Already wired into `content.controller.ts` approval decisions. |
| **Backend: Social Controller** | **Placeholder / Minimal** | `backend/src/modules/social/social.controller.ts` | Only 2 endpoints: `GET /` and `POST /` with rudimentary 280-char Twitter length check. No account management, OAuth, scheduling, or analytics. |
| **Backend: Social Publish Queue** | **Partially Implemented** | `backend/src/queues/social.queue.ts` | BullMQ queue `social-publish-queue` defined with retry/backoff options. |
| **Backend: Social Worker** | **UI / Mock Placeholder** | `backend/src/workers/social.worker.ts` | Phase 2 mock implementation: generates synthetic `urn:li:share:mock_` and `tweet_mock_` IDs without calling real network APIs. |
| **Frontend: Social Media Page** | **UI Prototype Only** | `frontend/src/pages/SocialMediaPage.tsx` | Single page with basic text area, hardcoded mock preview card, and a table. No OAuth, account selector, calendar, or analytics tabs. |
| **OAuth & Provider SDKs** | **Not Implemented** | None | No OAuth 2.0 PKCE flow, callback handlers, or provider API clients exist yet. |
| **Media Asset Management** | **Not Implemented** | None | No multipart file upload, MIME validation, or CDN/asset storage pipeline for social media images/videos. |
| **Social Analytics Engine** | **Not Implemented** | None | No model, worker, or API endpoints exist for fetching post impressions, reach, or engagements. |

---

## 3. Gaps and Technical Risks

1. **Relational Model Gap (Tenant & Brand Isolation):**
   In the existing Prisma schema, `SocialAccount` belongs to `Integration`, which belongs to `Organization`. However, `SocialAccount` does not have a direct foreign key to `Organization` or `Brand`. To support multi-brand portfolios where a single organization has different social accounts for different brands (e.g. Acme Tech vs Acme Healthcare), `SocialAccount` and `SocialPost` must directly reference `Brand`.
2. **Credential Security at Rest:**
   `Integration.encryptedCredentials` exists as a string field, but no AES-256-GCM encryption/decryption service is implemented in the backend. Storing raw access/refresh tokens in plaintext is a critical security vulnerability.
3. **Multi-Network Divergence:**
   The current `SocialPost.content` is a single string. However, different social networks have wildly divergent constraints:
   - X (Twitter): 280 characters, up to 4 images or 1 video.
   - LinkedIn: 3,000 characters, rich formatted markdown/links, document PDFs.
   - Instagram: Mandatory image/video (no text-only posts), up to 2,200 characters, first 125 chars visible before truncation, strict 1:1 or 4:5 aspect ratios.
   - Facebook: Up to 63,206 characters, links with preview scrapers.
   - YouTube: Video title (100 chars), description (5,000 chars), tags, category.  
   A single post must allow **platform-specific caption overrides** per target network.
4. **Media Staging & Storage:**
   Social APIs (Meta, X, LinkedIn, YouTube) require media files either as binary uploads or publicly accessible HTTPS URLs. GrowthPilot currently lacks a media upload handler and asset storage service.
5. **Mock Dispatcher in Worker:**
   `social.worker.ts` currently stamps `status = 'PUBLISHED'` and fabricates IDs. This must be replaced with a modular provider dispatch architecture with authentic API adapters.

---

## 4. Proposed Phase 5 Architecture

### High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Frontend["GrowthPilot Frontend (React / Vite)"]
        UI_Dash["Social Dashboard"]
        UI_Accounts["Connected Accounts"]
        UI_Composer["Multi-Network Composer & Live Previews"]
        UI_Calendar["Editorial Calendar"]
        UI_Analytics["Social Analytics & Reports"]
    end

    subgraph API_Gateway["Express API Gateway (/api/v1/social)"]
        Auth_Guard["JWT Auth & Tenant Isolation Guard"]
        RBAC_Guard["RBAC (Social Manager, Marketing Manager, Org Admin)"]
        CSRF_Guard["CSRF Custom Header Validation"]
        Rate_Limiter["Rate Limiting & SSRF Protection"]
    end

    subgraph Core_Services["Backend Business Logic Layer"]
        OAuth_Svc["SocialOAuthService\n(PKCE, State HMAC, Token Vault)"]
        Post_Svc["SocialPostService\n(CRUD, Versioning, Previews)"]
        Media_Svc["SocialMediaService\n(Upload, MIME Magic Bytes, Validation)"]
        Workflow_Svc["WorkflowEngine Integration\n(Anti-Self-Approval, State Transitions)"]
        Analytics_Svc["SocialAnalyticsService\n(Metrics Ingestion & Aggregation)"]
        AI_Svc["AiSocialService\n(Captions, Hashtags, Repurposing)"]
    end

    subgraph BullMQ_Queue["BullMQ & Redis Layer"]
        Pub_Queue["social-publish-queue\n(Delayed Jobs, Idempotency, Exponential Backoff)"]
        Analytics_Queue["social-analytics-queue\n(Periodic Metric Sync Cron Jobs)"]
    end

    subgraph Workers["Background Workers"]
        Pub_Worker["SocialPublishWorker\n(Rate-Limit Aware, Tenant Isolated)"]
        Metric_Worker["SocialAnalyticsWorker\n(Batch Ingestion)"]
    end

    subgraph Provider_Adapters["Official Social Network Adapters"]
        Meta_Adapter["Meta Graph API\n(Facebook Pages & Instagram Professional)"]
        LinkedIn_Adapter["LinkedIn REST API\n(Community Management v2)"]
        X_Adapter["X API v2\n(Tweets & Media Upload v1.1)"]
        YouTube_Adapter["YouTube Data API v3\n(Resumable Video Uploads)"]
    end

    subgraph DB["PostgreSQL 18 (Prisma ORM)"]
        T_Org["organizations"]
        T_Brand["brands"]
        T_Account["social_accounts"]
        T_Creds["social_account_credentials (Encrypted)"]
        T_Post["social_posts"]
        T_Target["social_post_targets"]
        T_Asset["social_media_assets"]
        T_Analytics["social_post_analytics"]
        T_Audit["audit_logs"]
    end

    Frontend --> API_Gateway
    API_Gateway --> Core_Services
    Core_Services --> DB
    Core_Services --> BullMQ_Queue
    BullMQ_Queue --> Workers
    Workers --> Provider_Adapters
    Workers --> DB
    Provider_Adapters --> Meta_Adapter & LinkedIn_Adapter & X_Adapter & YouTube_Adapter
```

---

## 5. Database & Schema Design

To support multi-brand social media management while preserving existing Phase 1–4.1 tables, we propose the following schema additions and enhancements.

### 1. Enhanced `SocialAccount` Model
Represents a specific connected channel (e.g. Acme Facebook Page, Acme Tech LinkedIn Page, Acme Instagram):

```prisma
model SocialAccount {
  id                String            @id @default(uuid())
  organizationId    String            @map("organization_id")
  brandId           String?           @map("brand_id")
  integrationId     String            @map("integration_id")
  platform          String            // FACEBOOK_PAGE, INSTAGRAM_PROFESSIONAL, LINKEDIN_PAGE, LINKEDIN_PROFILE, TWITTER, YOUTUBE
  externalAccountId String            @map("external_account_id")
  accountName       String            @map("account_name")
  username          String?           @map("username") // e.g. @acmecloud
  profilePictureUrl String?           @map("profile_picture_url")
  accountType       String            @default("PAGE") @map("account_type") // PAGE, PROFILE, CHANNEL
  status            String            @default("CONNECTED") // CONNECTED, EXPIRED, REVOKED, ERROR
  statusMessage     String?           @map("status_message")
  tokenExpiresAt    DateTime?         @map("token_expires_at")
  capabilities      Json              @default("{}") // e.g. { "canPublishPhotos": true, "canPublishVideos": true, "maxCaptionLength": 3000 }
  metadata          Json              @default("{}") // Provider specific IDs (e.g. Instagram Business Account ID)
  createdAt         DateTime          @default(now()) @map("created_at")
  updatedAt         DateTime          @updatedAt @map("updated_at")

  organization      Organization      @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  brand             Brand?            @relation(fields: [brandId], references: [id], onDelete: SetNull)
  integration       Integration       @relation(fields: [integrationId], references: [id], onDelete: Cascade)
  credentials       SocialAccountCredential?
  postTargets       SocialPostTarget[]

  @@unique([platform, externalAccountId, organizationId])
  @@index([organizationId, brandId])
  @@index([status])
  @@map("social_accounts")
}
```

### 2. New `SocialAccountCredential` Model
Separates encrypted secrets from public account profile data:

```prisma
model SocialAccountCredential {
  id                   String        @id @default(uuid())
  socialAccountId      String        @unique @map("social_account_id")
  encryptedAccessToken String        @map("encrypted_access_token")
  encryptedRefreshToken String?      @map("encrypted_refresh_token")
  tokenType            String        @default("Bearer") @map("token_type")
  scopes               String[]      @default([])
  encryptionIv         String        @map("encryption_iv")      // Hex encoded AES-256-GCM IV
  encryptionTag        String        @map("encryption_tag")     // Hex encoded AES-256-GCM Auth Tag
  expiresAt            DateTime?     @map("expires_at")
  refreshedAt          DateTime?     @map("refreshed_at")
  createdAt            DateTime      @default(now()) @map("created_at")
  updatedAt            DateTime      @updatedAt @map("updated_at")

  socialAccount        SocialAccount @relation(fields: [socialAccountId], references: [id], onDelete: Cascade)

  @@map("social_account_credentials")
}
```

### 3. Enhanced `SocialPost` Model
Enables multi-brand assignment, optimistic concurrency control, and link to Phase 4 content:

```prisma
model SocialPost {
  id              String             @id @default(uuid())
  organizationId  String             @map("organization_id")
  brandId         String?            @map("brand_id")
  campaignId      String?            @map("campaign_id")
  sourceContentId String?            @map("source_content_id") // Links to Phase 4 ContentItem if repurposed
  content         String             // Default base copy
  version         Int                @default(1)               // Optimistic Concurrency Control
  status          String             @default("DRAFT")         // DRAFT, IN_REVIEW, CHANGES_REQUESTED, APPROVED, SCHEDULED, PUBLISHED, PARTIALLY_PUBLISHED, FAILED
  scheduledAt     DateTime?          @map("scheduled_at")
  publishedAt     DateTime?          @map("published_at")
  ownerId         String?            @map("owner_id")
  rejectionReason String?            @map("rejection_reason")
  createdAt       DateTime           @default(now()) @map("created_at")
  updatedAt       DateTime           @updatedAt @map("updated_at")

  organization    Organization       @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  brand           Brand?             @relation(fields: [brandId], references: [id], onDelete: SetNull)
  campaign        Campaign?          @relation(fields: [campaignId], references: [id], onDelete: SetNull)
  sourceContent   ContentItem?       @relation(fields: [sourceContentId], references: [id], onDelete: SetNull)
  owner           User?              @relation("SocialPostOwner", fields: [ownerId], references: [id], onDelete: SetNull)
  targets         SocialPostTarget[]
  assets          SocialMediaAsset[]

  @@index([organizationId, status])
  @@index([organizationId, scheduledAt])
  @@index([brandId])
  @@map("social_posts")
}
```

### 4. Enhanced `SocialPostTarget` Model
Tracks execution status and platform-specific caption overrides per target social account:

```prisma
model SocialPostTarget {
  id              String            @id @default(uuid())
  postId          String            @map("post_id")
  socialAccountId String            @map("social_account_id")
  customContent   String?           @map("custom_content") // Network-specific caption override (e.g. 280 chars for X)
  status          String            @default("PENDING")    // PENDING, SCHEDULED, PUBLISHING, PUBLISHED, FAILED, RETRYING
  providerPostId  String?           @map("provider_post_id") // Remote ID returned by network (e.g. tweet ID, post URN)
  publishedUrl    String?           @map("published_url")  // Direct link to live post on social platform
  errorMessage    String?           @map("error_message")
  errorCode       String?           @map("error_code")
  retryCount      Int               @default(0) @map("retry_count")
  idempotencyKey  String            @unique @map("idempotency_key") // Prevents duplicate network requests
  executedAt      DateTime?         @map("executed_at")
  createdAt       DateTime          @default(now()) @map("created_at")
  updatedAt       DateTime          @updatedAt @map("updated_at")

  post            SocialPost        @relation(fields: [postId], references: [id], onDelete: Cascade)
  socialAccount   SocialAccount     @relation(fields: [socialAccountId], references: [id], onDelete: Cascade)
  analytics       SocialPostAnalytics[]

  @@unique([postId, socialAccountId])
  @@index([status])
  @@map("social_post_targets")
}
```

### 5. New `SocialMediaAsset` Model
Handles attachments (images, video, documents) with strict MIME validation:

```prisma
model SocialMediaAsset {
  id             String        @id @default(uuid())
  organizationId String        @map("organization_id")
  postId         String?       @map("post_id")
  fileName       String        @map("file_name")
  fileSize       Int           @map("file_size")
  mimeType       String        @map("mime_type")
  mediaType      String        @map("media_type") // IMAGE, VIDEO, DOCUMENT
  storagePath    String        @map("storage_path") // Relative local path or cloud URL
  publicUrl      String        @map("public_url")
  thumbnailUrl   String?       @map("thumbnail_url")
  width          Int?
  height         Int?
  durationSeconds Int?         @map("duration_seconds")
  altText        String?       @map("alt_text")
  createdAt      DateTime      @default(now()) @map("created_at")

  organization   Organization  @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  post           SocialPost?   @relation(fields: [postId], references: [id], onDelete: Cascade)

  @@index([organizationId])
  @@map("social_media_assets")
}
```

### 6. New `SocialPostAnalytics` Model
Stores metrics collected from official network APIs:

```prisma
model SocialPostAnalytics {
  id             String            @id @default(uuid())
  targetId       String            @map("target_id")
  impressions    Int               @default(0)
  reach          Int               @default(0)
  likes          Int               @default(0)
  comments       Int               @default(0)
  shares         Int               @default(0)      // Retweets, Reposts, Shares
  clicks         Int               @default(0)
  videoViews     Int               @default(0) @map("video_views")
  engagementRate Float             @default(0.0) @map("engagement_rate")
  rawMetrics     Json              @default("{}")   // Full network response payload
  syncedAt       DateTime          @default(now()) @map("synced_at")

  target         SocialPostTarget  @relation(fields: [targetId], references: [id], onDelete: Cascade)

  @@index([targetId, syncedAt])
  @@map("social_post_analytics")
}
```

---

## 6. REST API Endpoint Design (`/api/v1/social`)

All endpoints require JWT Bearer authentication, validate organization tenancy, and enforce strict RBAC permissions.

### A. Connected Accounts Management

| Method | Endpoint | Required Role | Description & Behavior |
|---|---|---|---|
| `GET` | `/api/v1/social/accounts` | Any Authenticated Member | Lists all connected social accounts for the organization. Supports `?brandId=` filter. Masks credentials. |
| `GET` | `/api/v1/social/oauth/connect/:platform` | `ORG_ADMIN`, `SOCIAL_MANAGER` | Generates official OAuth 2.0 authorization URL with cryptographically signed state (CSRF nonce + tenant context) and PKCE `code_challenge`. |
| `GET` | `/api/v1/social/oauth/callback/:platform` | Public OAuth Redirect | Validates `state` HMAC signature, exchanges `code` with PKCE `code_verifier`, securely encrypts access/refresh tokens via AES-256-GCM, upserts `SocialAccount`, and redirects to frontend with success/error status. |
| `DELETE` | `/api/v1/social/accounts/:id` | `ORG_ADMIN`, `SOCIAL_MANAGER` | Revokes remote tokens where supported, disconnects account, and purges credentials. |
| `POST` | `/api/v1/social/accounts/:id/refresh` | `ORG_ADMIN`, `SOCIAL_MANAGER` | Manually triggers OAuth token refresh and updates status. |

### B. Social Posts & Composition

| Method | Endpoint | Required Role | Description & Behavior |
|---|---|---|---|
| `GET` | `/api/v1/social/posts` | Any Member | Paginated list of social posts with filters for `status`, `brandId`, `accountPlatform`, `dateRange`. |
| `POST` | `/api/v1/social/posts` | `ORG_ADMIN`, `MARKETING_MANAGER`, `SOCIAL_MANAGER`, `CONTENT_WRITER` | Creates social post in `DRAFT` status with multi-account target bindings, media attachments, and optional custom platform copy. |
| `GET` | `/api/v1/social/posts/:id` | Any Member | Retrieves full post details including target execution states, media URLs, approvals, and analytics. |
| `PATCH` | `/api/v1/social/posts/:id` | Author, `ORG_ADMIN`, `SOCIAL_MANAGER` | Updates post copy, targets, and media. Enforces atomic OCC `expectedVersion`. Reverts approved posts to `DRAFT` if content changes. |
| `DELETE` | `/api/v1/social/posts/:id` | Author, `ORG_ADMIN`, `SOCIAL_MANAGER` | Deletes draft or cancelled post and cancels any pending BullMQ delayed publishing jobs. |

### C. Editorial Workflow & Scheduling

| Method | Endpoint | Required Role | Description & Behavior |
|---|---|---|---|
| `POST` | `/api/v1/social/posts/:id/submit-review` | Post Owner / Author | Transitions status to `IN_REVIEW` and enqueues an `Approval` record with `entityType: 'SOCIAL_POST'`. |
| `POST` | `/api/v1/social/posts/:id/approve` | `ORG_ADMIN`, `MARKETING_MANAGER`, `APPROVER` | Strictly enforces anti-self-approval. Transitions status to `SCHEDULED` (if `scheduledAt` is set) or `APPROVED`. Enqueues delayed BullMQ job. |
| `POST` | `/api/v1/social/posts/:id/reject` | `ORG_ADMIN`, `MARKETING_MANAGER`, `APPROVER` | Rejects post with mandatory feedback; status becomes `CHANGES_REQUESTED`. Cancels pending publishing jobs. |
| `PATCH` | `/api/v1/social/posts/:id/reschedule` | `ORG_ADMIN`, `SOCIAL_MANAGER` | Updates `scheduledAt` date and transparently replaces delayed BullMQ job in Redis. |
| `POST` | `/api/v1/social/posts/:id/publish-now` | `ORG_ADMIN`, `SOCIAL_MANAGER` | Enqueues immediate BullMQ dispatch job (`delay: 0`) for approved posts. |
| `POST` | `/api/v1/social/posts/:id/retry` | `ORG_ADMIN`, `SOCIAL_MANAGER` | Resets failed targets to `PENDING` and enqueues a retry job. |

### D. Media Staging & Uploads

| Method | Endpoint | Required Role | Description & Behavior |
|---|---|---|---|
| `POST` | `/api/v1/social/media/upload` | Any Creator Role | Accepts `multipart/form-data`. Inspects magic bytes (not just file extension), enforces limits (Images: 10MB, Video: 500MB), generates thumbnails, and stores in staging vault. |

### E. Social Editorial Calendar

| Method | Endpoint | Required Role | Description & Behavior |
|---|---|---|---|
| `GET` | `/api/v1/social/calendar` | Any Member | Returns scheduled, published, and pending posts aggregated by day/week. Supports filtering by brand and connected network. |

### F. Analytics & Performance

| Method | Endpoint | Required Role | Description & Behavior |
|---|---|---|---|
| `GET` | `/api/v1/social/analytics/overview` | Any Member | High-level metrics: aggregate impressions, total engagement, reach, and follower trends across connected channels. |
| `GET` | `/api/v1/social/analytics/posts/:id` | Any Member | Target-by-target breakdown of impressions, likes, comments, shares, and video views. |
| `POST` | `/api/v1/social/analytics/sync` | `ORG_ADMIN`, `SOCIAL_MANAGER` | Enqueues background sync job to query provider APIs for updated post performance metrics. |

### G. AI Social Copywriter

| Method | Endpoint | Required Role | Description & Behavior |
|---|---|---|---|
| `POST` | `/api/v1/social/ai/generate-caption` | Any Creator Role | Generates tailored captions for selected network (respects char limits, emojis, tone). Returns `AI_NOT_CONFIGURED` if key missing. |
| `POST` | `/api/v1/social/ai/suggest-hashtags` | Any Creator Role | Suggests high-relevance hashtags based on post topic and target network best practices. |
| `POST` | `/api/v1/social/ai/repurpose-article` | Any Creator Role | Takes an existing Phase 4 `ContentItem` and generates a LinkedIn thought-leadership post, an X thread, or a Facebook summary. |

---

## 7. External API Feasibility Analysis (Platform-by-Platform)

Each target platform was investigated against official developer documentation to determine real-world feasibility, authorization mechanisms, rate limits, and verification requirements.

```
+----------------------------------------------------------------------------------------------------+
|                                  PLATFORM FEASIBILITY MATRIX                                       |
+--------------------------+-----------------------+--------------------+----------------------------+
| Platform                 | API Standard          | Dev Testing Mode?  | Production Verification    |
+--------------------------+-----------------------+--------------------+----------------------------+
| Facebook Pages           | Graph API v20.0+      | Yes (Page Admin)   | Meta Business Verification |
| Instagram Professional   | Graph API v20.0+      | Yes (Linked Page)  | App Review required        |
| LinkedIn Pages & Profiles| Community Mgmt v2     | Yes (Self Profile) | Community Mgmt Permission  |
| X (Twitter)              | API v2                | Yes (User OAuth2)  | Paywalled Tier ($100/mo)   |
| YouTube                  | Data API v3           | Yes (100 Accounts) | Google Security Audit      |
+--------------------------+-----------------------+--------------------+----------------------------+
```

### 1. Facebook Pages
- **Official API:** Meta Graph API v20.0+
- **OAuth Protocol:** OAuth 2.0 with User Token exchange for long-lived Page Access Token (`fb_exchange_token`).
- **Required Permissions/Scopes:** `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `business_management`.
- **Publishing Endpoints:**
  - Text & Links: `POST /{page-id}/feed` (`message`, `link`)
  - Images: `POST /{page-id}/photos` (`url` or `source`, `caption`)
  - Videos: `POST /{page-id}/videos` (`file_url` or resumable upload, `description`)
- **Media Limits:** Images up to 10MB (JPEG, PNG). Videos up to 4GB / 240 minutes.
- **Analytics Capabilities:** Graph API `/{page-post-id}/insights/post_impressions,post_engaged_users,post_reactions_by_type_total`.
- **Rate Limits:** Standard Business Use Limit: 200 calls per user per hour; Page-level call caps.
- **Feasibility Verdict:** **Fully Feasible.** In Development Mode, page administrators and app testers can publish immediately without waiting for Meta App Review. Production deployment requires Meta App Review for `pages_manage_posts`.

### 2. Instagram Professional Accounts
- **Official API:** Instagram Graph API (hosted via Meta Developer Platform)
- **Prerequisites:** Instagram account must be a **Business** or **Creator** account, and must be linked to a Facebook Page. Personal accounts **cannot** publish via API.
- **OAuth Protocol:** Inherits Facebook Login OAuth 2.0 flow.
- **Required Permissions/Scopes:** `instagram_basic`, `instagram_content_publish`, `instagram_manage_insights`.
- **Publishing Flow (Container Architecture):**
  - Step 1: Create media container: `POST /{ig-user-id}/media` (`image_url` or `video_url`, `caption`).
  - Step 2: Publish container: `POST /{ig-user-id}/media_publish` (`creation_id`).
  - Note: Media URLs must be publicly accessible HTTPS endpoints so Meta's crawler can fetch them.
- **Media Limits & Constraints:**
  - **No text-only posts permitted by API.**
  - Aspect ratio strictly restricted: Photos must be between 4:5 and 1.91:1.
  - Carousels support up to 10 images/videos.
  - Reels supported via container endpoint with `media_type=REELS`.
- **Analytics Capabilities:** `/{ig-media-id}/insights?metric=impressions,reach,likes,comments,saved,shares,video_views`.
- **Rate Limits:** 50 posts per 24 hours per Instagram account.
- **Feasibility Verdict:** **Feasible with Requirements.** Public HTTPS asset hosting is mandatory for container ingestion. Development mode enables publishing to admin-owned accounts.

### 3. LinkedIn Pages and Member Profiles
- **Official API:** LinkedIn Community Management API & Share API (`https://api.linkedin.com/rest/posts`)
- **OAuth Protocol:** OAuth 2.0 Authorization Code with PKCE. Tokens valid for 60 days (refreshable).
- **Required Permissions/Scopes:**
  - Profiles: `w_member_social`, `r_member_social`.
  - Organization Pages: `w_organization_social`, `r_organization_social`, `rw_organization_admin`.
- **Publishing Flow:**
  - Text & Articles: `POST /rest/posts` with `author: "urn:li:organization:{id}"` or `author: "urn:li:person:{id}"`, `commentary: string`, `distribution: { feedDistribution: "MAIN_FEED" }`.
  - Images & Video: 3-step initialization:
    1. Register upload: `POST /rest/images?action=initializeUpload` -> returns upload URL.
    2. Stream binary: `PUT {uploadUrl}` with raw file bytes.
    3. Finalize post: `POST /rest/posts` referencing `image URN`.
- **Media Limits:** Images up to 10MB (PNG, JPEG, GIF). Videos up to 5GB / 15 minutes. Text up to 3,000 characters.
- **Analytics Capabilities:** `GET /rest/organizationalEntityShareStatistics?q=organizationalEntity&organizationalEntity=urn:li:organization:{id}` (impressions, clicks, reactions, comments, shares, engagement rate).
- **Rate Limits:** 100 posts per day per organization; member level limits.
- **Feasibility Verdict:** **Fully Feasible.** Personal profiles can be published to immediately in development; Organization Page publishing requires granting the developer account Organization Administrator access.

### 4. X (formerly Twitter)
- **Official API:** X API v2 (`https://api.twitter.com/2/tweets`) & Media Upload API v1.1
- **OAuth Protocol:** OAuth 2.0 with PKCE and Refresh Tokens (`offline.access`).
- **Required Scopes:** `tweet.read`, `tweet.write`, `users.read`, `offline.access`.
- **Publishing Flow:**
  - Text: `POST https://api.twitter.com/2/tweets` with `{ "text": "..." }`.
  - Media: Upload via `https://upload.twitter.com/1.1/media/upload.json` (chunked upload for video/large images), obtaining `media_id`, then pass `media: { media_ids: [media_id] }` to v2 Tweet endpoint.
- **Constraints & Limitations:**
  - Standard text limit: 280 characters.
  - Images: Up to 4 images per tweet (max 5MB each). Video: 1 video (max 512MB / 140s).
- **Critical Pricing & Tier Restriction:**
  - **Free Tier:** Restricted to 1,500 post writes per month across the entire app.
  - **Basic Tier ($100/month):** Allows up to 50,000 post writes per month.
- **Analytics Capabilities:** Organic tweet metrics (impressions, retweets, replies, likes, quote_count, url_link_clicks) available via `GET /2/tweets/:id?tweet.fields=public_metrics,non_public_metrics`.
- **Feasibility Verdict:** **Feasible with Tier Awareness.** Implementation works via standard OAuth 2.0 PKCE, but developer account tier constraints (Free vs Basic) must be accounted for in volume planning.

### 5. YouTube
- **Official API:** YouTube Data API v3 (`https://www.googleapis.com/youtube/v3`)
- **OAuth Protocol:** Google OAuth 2.0 with offline access (`access_type=offline`, `prompt=consent`).
- **Required Scopes:** `https://www.googleapis.com/auth/youtube.upload`, `https://www.googleapis.com/auth/youtube.readonly`.
- **Publishing Capabilities:**
  - Video uploads: Resumable chunked upload protocol (`POST /upload/youtube/v3/videos?uploadType=resumable&part=snippet,status`).
  - Snippet metadata: `title` (max 100 chars), `description` (max 5,000 chars), `tags` (string array), `categoryId`.
  - Privacy status: `public`, `private`, `unlisted`.
  - Scheduled publication: `status.publishAt = ISO_8601` (with `privacyStatus: 'private'`).
  - **Text-only posts:** YouTube Community tab text posts require 500+ subscribers and are heavily restricted in the public Data API. YouTube integration in Phase 5 is strictly tailored for **Video Publishing & Shorts**.
- **Media Limits:** Video files up to 256GB / 12 hours. Formats: MP4, MOV, AVI, WMV.
- **Quota & Cost:** YouTube Data API enforces a strict quota: 10,000 units per day default. Video upload costs **1,600 units per upload** (~6 uploads per day on default quota before requesting a quota extension).
- **Analytics Capabilities:** YouTube Analytics API (`https://youtubeanalytics.googleapis.com/v2/reports`) returns views, estimatedMinutesWatched, averageViewDuration, likes, comments, shares.
- **Feasibility Verdict:** **Feasible for Video/Shorts.** Resumable upload chunking is required. Daily quota awareness must be built into job dispatching.

---

## 8. Security, Privacy & Reliability Blueprint

### 1. OAuth State & CSRF Protection
- Generate cryptographically secure state parameter:
  $$\text{state} = \text{base64url}(\text{payload}) + "." + \text{HMAC-SHA256}(\text{payload}, \text{APP\_SECRET})$$
  Where `payload` contains `{ organizationId, brandId, platform, userId, nonce, timestamp }`.
- On callback, reject requests if:
  - HMAC signature is invalid (prevents state tampering).
  - Timestamp is older than 10 minutes (prevents replay attacks).
  - `organizationId` does not match the authenticated session.

### 2. Encryption at Rest for Provider Credentials
- Tokens stored in `social_account_credentials` must be encrypted using **AES-256-GCM**.
- Key derivation: 256-bit secret key configured via environment variable `SOCIAL_ENCRYPTION_KEY`.
- Stored fields:
  - `encryptedAccessToken`: Encrypted ciphertext.
  - `encryptionIv`: Randomly generated 96-bit (12-byte) initialization vector per token.
  - `encryptionTag`: 128-bit authentication tag to verify ciphertext integrity against tampering.
- Plaintext credentials never appear in API responses, server logs, or error stack traces.

### 3. Media Ingestion & SSRF Protection
- For media files provided via URL, validate the target address using GrowthPilot's existing Phase 3 SSRF guard:
  - Rejects loopback (`127.0.0.1`, `localhost`), cloud metadata (`169.254.169.254`), private RFC1918 ranges (`10.0.0.0/8`, `192.168.0.0/16`), and non-HTTP protocols.
  - Inspects MIME types using magic byte inspection (e.g. `image/jpeg`, `image/png`, `video/mp4`) rather than relying solely on file extension.

### 4. Idempotency & Duplicate Prevention
- Deterministic job IDs in BullMQ:
  $$\text{jobId} = \text{social-publish-}\{\text{postId}\}\text{-}\{\text{socialAccountId}\}$$
- Deterministic provider idempotency key:
  $$\text{idempotencyKey} = \text{SHA256}(\text{postId} + \text{socialAccountId} + \text{targetVersion})$$
- Even if a network timeout occurs or worker restarts mid-execution, the worker checks `target.status === 'PUBLISHED'` and verifies `providerPostId` before re-issuing an outbound API request.

---

## 9. Frontend Screen Plan & User Workflows

The frontend integrates directly into the existing GrowthPilot sidebar and navigation architecture (`/social` route), styled with Tailwind CSS in accordance with the established dark-slate theme (`bg-slate-950`, `border-slate-800`, `text-slate-100`).

### Comprehensive Screen Map

```
  /social (Social Operations Hub)
  ├── Tab 1: Overview & Pipeline (/social)
  │   ├── Active Publishing Queue
  │   ├── Network KPI Badges (Impressions, Reach, Engagement)
  │   └── Recent Posts Table with Status Badges
  ├── Tab 2: Connected Accounts (/social/accounts)
  │   ├── Brand Filter Dropdown
  │   ├── Platform Cards (Meta, LinkedIn, X, YouTube)
  │   ├── Connection Health Indicators (Active, Expiring, Revoked)
  │   └── Connect / Re-Authenticate Action Modals
  ├── Tab 3: Composer & Studio (/social/compose)
  │   ├── Multi-Account Target Selector
  │   ├── Base Copy Composer with Emojis & Mention Helpers
  │   ├── Network Specific Overrides (Tabs for X 280-char, LinkedIn 3k-char)
  │   ├── Drag-and-Drop Media Vault (Images, Video, Alt Text)
  │   ├── Platform-Accurate Live Previews (FB Card, IG Frame, Tweet Card, LI Post)
  │   └── Action Bar: Save Draft | Submit for Review | Schedule | Publish Now
  ├── Tab 4: Editorial Calendar (/social/calendar)
  │   ├── Monthly & Weekly Grid View
  │   ├── Color-Coded Post Pills by Platform & Status
  │   └── Drag-and-Drop Reschedule Modal
  └── Tab 5: Analytics & Insights (/social/analytics)
      ├── Aggregate Cross-Network Engagement Trends
      ├── Top-Performing Posts Leaderboard
      └── Post-Level Deep Dive Modal (Reach, Impressions, Clicks, Reactions)
```

### End-to-End User Journey Walkthrough
1. **Connect Account:** Marketing Manager opens `/social/accounts`, selects "Connect LinkedIn", completes OAuth, and assigns account to "Acme Digital".
2. **Draft & Multi-Customize:** Content Writer opens `/social/compose`, selects Acme LinkedIn and Acme X accounts. Types base copy. Switches to "X Override" to trim copy under 280 characters. Attaches graphic asset.
3. **Live Visual Preview:** In real-time, the side-by-side preview renders an authentic LinkedIn feed card and an X/Twitter card with live character count verification.
4. **Editorial Approval:** Author clicks "Submit to Reviewer". Status changes to `IN_REVIEW`. Content Manager reviews post, inspects custom copies, and clicks "Approve".
5. **Automated Dispatch:** Because the post has a schedule for tomorrow at 09:00 UTC, the workflow engine automatically transitions status to `SCHEDULED` and enqueues a delayed BullMQ job.
6. **Execution & Feedback:** At 09:00 UTC, the worker executes, dispatches to LinkedIn and X via official APIs, stores provider post IDs, stamps `PUBLISHED`, and logs audit entries.
7. **Performance Monitoring:** Within 24 hours, the analytics worker syncs engagement data, rendering impressions, likes, and shares in the `/social/analytics` dashboard.

---

## 10. Step-by-Step Implementation Sequence

Phase 5 is organized into 7 sequential, test-driven sub-phases to maintain continuous backward compatibility and prevent regression of existing Phases 1–4.1 features:

### Phase 5.0 — Foundation, Database Schema & Migration
- Extend `prisma/schema.prisma` with updated `SocialAccount`, `SocialAccountCredential`, `SocialPost`, `SocialPostTarget`, `SocialMediaAsset`, and `SocialPostAnalytics`.
- Execute a safe migration script (`0004_phase5_social_tables`).
- Verify zero disruption to existing `ContentItem`, `Approval`, and `AuditLog` relations.
- Acceptance Test: Clean Prisma validation and migration verification on fresh and existing databases.

### Phase 5.1 — OAuth Engine & Encrypted Credential Vault
- Implement `backend/src/common/utils/crypto-vault.ts` (AES-256-GCM encryption/decryption with authentication tags).
- Build `SocialOAuthService`: state generator/validator, code exchange, and token refreshers.
- Build REST endpoints: `GET /social/accounts`, `GET /social/oauth/connect/:platform`, `GET /social/oauth/callback/:platform`, `DELETE /social/accounts/:id`.
- Acceptance Test: End-to-end OAuth handshake test with simulated authorization callback and verification that tokens in database are strictly ciphertext.

### Phase 5.2 — Media Staging Vault & Multi-Network Composer API
- Implement `SocialMediaService` with `multer` for memory/disk streaming.
- Magic-byte MIME verification (blocking executable payloads and polyglot files).
- Build `POST /social/posts` supporting multi-target bindings and platform caption overrides.
- Implement atomic Optimistic Concurrency Control (OCC) in `SocialPostRepository.update()`.
- Acceptance Test: Creating multi-target post with valid media attaches assets and enforces network-specific limits (e.g. rejecting >280 chars on X).

### Phase 5.3 — BullMQ Worker & Authentic Provider Adapters
- Implement modular provider clients:
  - `MetaProviderAdapter` (Facebook Pages & Instagram Professional)
  - `LinkedInProviderAdapter` (Community Management API)
  - `TwitterProviderAdapter` (X API v2)
  - `YouTubeProviderAdapter` (YouTube Data API v3 Resumable)
- Re-engineer `backend/src/workers/social.worker.ts`:
  - Validates organization tenancy and account health before dispatch.
  - Implements exponential backoff on HTTP 429/5xx.
  - Idempotency guard checking `target.status === 'PUBLISHED'`.
  - Zero synthetic foreign-key violations on audit logs.
- Acceptance Test: Live worker processes delayed jobs, transitions targets to `PUBLISHED`, and logs provider post IDs without throwing database errors.

### Phase 5.4 — Approval Workflow & Calendar Pipeline
- Wire `SocialPost` into `WorkflowEngine`:
  - `submitReview(postId)` -> `IN_REVIEW` + `Approval` record.
  - `approve(postId)` -> strictly enforces anti-self-approval rule; transitions to `SCHEDULED` or `APPROVED`.
  - `reschedule(postId)` -> updates `scheduledAt` and replaces BullMQ delayed job.
- Build `GET /social/calendar` endpoint with brand/platform aggregation.
- Acceptance Test: Author self-approval rejected with HTTP 403; scheduled approval immediately enqueues BullMQ delayed job; rescheduling transparently updates Redis job delay.

### Phase 5.5 — Social Analytics Engine
- Build `SocialAnalyticsService` querying provider insight endpoints.
- Configure daily recurring BullMQ cron job (`social-analytics-queue`) to refresh performance metrics for posts published within the last 30 days.
- Build REST endpoints: `GET /social/analytics/overview` and `GET /social/analytics/posts/:id`.
- Acceptance Test: Synchronizing post analytics populates impressions, reach, and engagement rates without fabricating numbers.

### Phase 5.6 — Frontend Social Operations Suite & AI Assistant
- Expand `frontend/src/pages/SocialMediaPage.tsx` into a tabbed layout:
  - Account Manager with connection status cards.
  - Multi-Network Composer with live Facebook, Instagram, LinkedIn, and X preview cards.
  - Interactive Editorial Calendar.
  - Analytics charts and post leaderboard.
- Integrate `AiSocialService` in frontend: caption generator, hashtag suggester, and Phase 4 blog-to-social post repurposer.
- Acceptance Test: Full browser walkthrough: Connect -> Compose -> Preview -> Approve -> Schedule -> Verify Calendar -> View Analytics.

### Phase 5.7 — End-to-End Verification & Production Readiness Audit
- Execute comprehensive Phase 5 test suite (`tests/phase5_full.test.mjs`).
- Execute all regression suites: Phase 1 (17 tests), Phase 2 (10 tests), Phase 3 (23 tests), Phase 4 (23 tests), Phase 4.1 (44 tests).
- Run clean backend (`npm run build`) and frontend (`npm run build`) production builds.
- Acceptance Test: 100% test pass rate across all suites.

---

## 11. Testing and Acceptance Strategy

Every Phase 5 capability will be accompanied by automated integration tests:

1. **Tenant & Brand Isolation Tests:**
   - Organization B cannot read, list, update, or publish posts belonging to Organization A.
   - Background worker processing a job for Organization A strictly references Organization A's connected credentials.
2. **OCC Concurrency Tests:**
   - Two concurrent edits to the same `SocialPost` using the same `version` result in exactly one HTTP 200 and one HTTP 409 `CONCURRENT_MODIFICATION`.
3. **Queue & Worker Reliability Tests:**
   - Scheduling a post creates a BullMQ delayed job with delay matching `scheduledAt - now`.
   - Re-scheduling removes old job and schedules new job.
   - Cancelling schedule or archiving post removes delayed job from Redis.
   - Worker restart/crash during delay does not lose pending jobs (verified in Redis persistence).
4. **Failure & Retry Policy Tests:**
   - When a network returns a transient HTTP 500 or 429 rate limit, the worker schedules an exponential backoff retry (up to 3 attempts).
   - Permanent client errors (e.g. HTTP 401 invalid token, HTTP 400 invalid media) transition target to `FAILED` with explicit error message, without crashing worker daemon.
5. **Regression Preservation:**
   - Full regression suite execution ensuring all 129 existing tests from Phases 1, 2, 3, 4, and 4.1 continue to pass.

---

## 12. Dependencies & Prerequisites

### Required Environment Variables
```ini
# Social Media Encryption Key (32-byte hex for AES-256-GCM)
SOCIAL_ENCRYPTION_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef

# Meta (Facebook & Instagram)
META_APP_ID=
META_APP_SECRET=
META_OAUTH_REDIRECT_URI=http://localhost:4000/api/v1/social/oauth/callback/meta

# LinkedIn
LINKEDIN_CLIENT_ID=
LINKEDIN_CLIENT_SECRET=
LINKEDIN_OAUTH_REDIRECT_URI=http://localhost:4000/api/v1/social/oauth/callback/linkedin

# X (Twitter)
TWITTER_CLIENT_ID=
TWITTER_CLIENT_SECRET=
TWITTER_OAUTH_REDIRECT_URI=http://localhost:4000/api/v1/social/oauth/callback/twitter

# Google / YouTube
YOUTUBE_CLIENT_ID=
YOUTUBE_CLIENT_SECRET=
YOUTUBE_OAUTH_REDIRECT_URI=http://localhost:4000/api/v1/social/oauth/callback/youtube
```

### Required NPM Libraries
- `multer` & `@types/multer` (multipart/form-data upload streaming)
- `mime-types` & `@types/mime-types` (MIME resolution)

---

## 13. Definition of Done (Phase 5 Completion Gate)

Phase 5 will be marked complete only when all the following criteria are satisfied:

- [ ] All Phase 5 database models are migrated and verified with Prisma.
- [ ] OAuth 2.0 PKCE connection and encrypted credential storage implemented and verified for Facebook, Instagram, LinkedIn, X, and YouTube.
- [ ] Multi-account composer supports platform-specific caption overrides and rich media uploads.
- [ ] Unified approval workflow strictly enforces anti-self-approval and triggers scheduled BullMQ jobs upon approval.
- [ ] BullMQ social publishing worker dispatches to official APIs when configured, handling retries, idempotency, and error reporting without foreign-key violations.
- [ ] Social Editorial Calendar displays scheduled/published posts with filtering by brand and platform.
- [ ] Social Analytics queries authentic metrics without fabricating data.
- [ ] AI Social Assistant provides caption and hashtag suggestions with graceful degradation if unconfigured.
- [ ] All 129 legacy regression tests pass with 0 failures.
- [ ] Comprehensive Phase 5 test suite passes with 0 failures.
- [ ] Production builds (`npm run build` for backend and frontend) compile cleanly with 0 errors.
- [ ] Independent read-only verification audit confirms all implementations against live PostgreSQL and Redis.

---

**Report Prepared By:** GrowthPilot Senior Architecture & Engineering Team  
**Review Status:** Blueprint Complete — Ready for Review & Implementation Kickoff
