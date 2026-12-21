# GrowthPilot — Prisma Schema & Relational Data Model Documentation

**Schema File:** `backend/prisma/schema.prisma`  
**Provider:** PostgreSQL  
**Client:** `@prisma/client` (v6.19.3)  
**Total Entities:** 28 Models  
**Reference Document:** `GrowthPilot_Business_BRDFRD_DRD.pdf` (Data Requirements Dictionary)

---

## 1. Entity Architecture by Business Domain

```
                              ┌──────────────────┐
                              │   Organization   │ (Tenant Root)
                              └─────────┬────────┘
                                        │
           ┌────────────────────────────┼───────────────────────────┐
           ▼                            ▼                           ▼
    ┌──────────────┐             ┌──────────────┐            ┌──────────────┐
    │  Membership  │             │    Brand     │            │  Integration │
    └──────┬───────┘             └──────┬───────┘            └──────────────┘
           │                            │
           ▼                            ▼
    ┌──────────────┐             ┌──────────────┐
    │     User     │◄────────────┤   Website    │
    └──────┬───────┘             └──────┬───────┘
           │                            │
           ▼                            ├──────────────┬──────────────┬──────────────┐
    ┌──────────────┐                    ▼              ▼              ▼              ▼
    │ RefreshToken │             ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐
    └──────────────┘             │ CrawlRun  │  │ SeoIssue  │  │  Keyword  │  │ Backlink  │
                                 └─────┬─────┘  └───────────┘  └─────┬─────┘  └───────────┘
                                       ▼                             ▼
                                 ┌───────────┐                 ┌───────────┐
                                 │ CrawlPage │                 │ Observation
                                 └───────────┘                 └───────────┘
```

---

## 2. Core Entity Descriptions

### 1. Identity & Tenant Isolation
- **`Organization` (`organizations`):** Top-level multi-tenant boundary. Enforces isolated workspace domains, settings, timezone, currency, and branding.
- **`User` (`users`):** Platform accounts with bcrypt password hashes, profile avatars, and preferences.
- **`Membership` (`memberships`):** Many-to-many junction binding users to organizations with explicit roles (`PLATFORM_OWNER`, `ORG_ADMIN`, `MARKETING_MANAGER`, `SEO_SPECIALIST`, `CONTENT_MANAGER`, `SOCIAL_MANAGER`, `APPROVER`, `EXECUTIVE_VIEWER`).
- **`RefreshToken` (`refresh_tokens`):** Stores SHA-256 hashes of issued refresh tokens with `family` tracking for automatic token reuse detection and revocation.

### 2. Digital Marketing Assets & Portfolio
- **`Brand` (`brands`):** Marketing brands under an organization with multi-market and multi-language attributes.
- **`Website` (`websites`):** Verified domain properties tied to brands and organizations with automated crawling settings and ownership links.

### 3. SEO Intelligence Engine
- **`CrawlRun` (`crawl_runs`):** Web crawler execution jobs capturing health scores (0-100), crawled page counts, and completion statuses.
- **`CrawlPage` (`crawl_pages`):** Individual page crawl results with status codes, latency, H1 hierarchy, canonical URLs, and meta robots.
- **`SeoIssue` (`seo_issues`):** Categorized technical, content, and mobile SEO defects with severity (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`), recommendations, and owner assignments.
- **`Keyword` (`keywords`):** Tracked search terms with search intent and priority.
- **`KeywordObservation` (`keyword_observations`):** Historic SERP rank tracking across locations and devices.
- **`Backlink` (`backlinks`):** Referring domains, anchor texts, and dofollow/nofollow attributes.
- **`OutreachProspect` (`outreach_prospects`):** Link-building outreach CRM pipeline.

### 4. Content Marketing & Approvals
- **`ContentItem` (`content_items`):** Marketing articles, blogs, and landing pages with rich briefs and Markdown bodies.
- **`ContentVersion` (`content_versions`):** Immutable version snapshots tracking change history across revisions.
- **`Approval` (`approvals`):** Multi-stage governance engine managing `PENDING`, `APPROVED`, `REJECTED`, and `CHANGES_REQUESTED` state transitions.

### 5. Campaigns, Social & Analytics
- **`Campaign` (`campaigns`):** Multi-channel marketing campaigns tracking budget in micros, channel attribution, and date ranges.
- **`SocialPost` (`social_posts`):** Multi-platform social copy, image attachments, and publishing schedules.
- **`Task` (`tasks`):** Operational Kanban tasks linked to SEO issues, content drafts, or campaigns.
- **`Recommendation` (`recommendations`):** AI-generated optimization suggestions with impact hypotheses and confidence metrics.
- **`Integration` (`integrations`):** OAuth connection credentials (AES-256 encrypted) for GSC, GA4, and Google Ads.
- **`AdAccount` & `AdDailyMetric`:** Read-only paid advertising metrics (impressions, clicks, cost in micros, conversions, ROAS).
- **`AnalyticsDaily`:** Daily aggregated web traffic metrics.
- **`AuditLog` (`audit_logs`):** Append-only security and operational audit trail.
