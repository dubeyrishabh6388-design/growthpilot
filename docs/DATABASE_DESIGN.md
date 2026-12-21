# GrowthPilot — Database Design & Schema Specification
*Entity-Relationship Architecture, Multi-Tenant Data Scoping, and Integrity Rules*

---

## 1. Relational Modeling & Multi-Tenancy Principles
- **Primary Keys:** UUID v4 across all tables for unguessable identifiers and simplified multi-region/distributed generation.
- **Tenant Scoping:** Every tenant-bound record has an explicit `organization_id` foreign key (or direct reference through a mandatory parent such as `website_id`).
- **Timestamps:** Every table contains `created_at` and `updated_at` stored in UTC (`TIMESTAMPTZ`).
- **Monetary Storage:** Stored as 64-bit integer micros (e.g. `$100.50` = `100500000`) or PostgreSQL `NUMERIC(14, 4)` to prevent floating-point calculation errors.
- **Soft Deletion & Auditability:** Mission-critical entities (`websites`, `campaigns`, `content_items`) utilize an `is_archived` / `deleted_at` pattern.

---

## 2. Core Entities & Table Definitions

### 2.1 Identity, Workspace & Access
```sql
-- 1. Organizations (Workspaces)
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    logo_url VARCHAR(1024),
    timezone VARCHAR(50) DEFAULT 'UTC' NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD' NOT NULL,
    settings JSONB DEFAULT '{}'::jsonb NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE' NOT NULL, -- ACTIVE, SUSPENDED, ARCHIVED
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Users
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(1024),
    status VARCHAR(20) DEFAULT 'ACTIVE' NOT NULL, -- ACTIVE, INACTIVE, INVITED
    preferences JSONB DEFAULT '{}'::jsonb NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 3. Memberships
CREATE TABLE memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL, -- PLATFORM_OWNER, ORG_ADMIN, MARKETING_MANAGER, SEO_SPECIALIST, etc.
    status VARCHAR(20) DEFAULT 'ACTIVE' NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    CONSTRAINT uq_org_user UNIQUE (organization_id, user_id)
);
```

### 2.2 Portfolio & Websites
```sql
-- 4. Brands
CREATE TABLE brands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    market VARCHAR(100),
    language VARCHAR(10) DEFAULT 'en',
    tags TEXT[] DEFAULT ARRAY[]::TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 5. Websites
CREATE TABLE websites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    brand_id UUID REFERENCES brands(id) ON DELETE SET NULL,
    url VARCHAR(1024) NOT NULL,
    domain VARCHAR(255) NOT NULL,
    timezone VARCHAR(50) DEFAULT 'UTC' NOT NULL,
    owner_id UUID REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'ACTIVE' NOT NULL, -- ACTIVE, ARCHIVED, VERIFYING
    verification_token VARCHAR(255),
    is_verified BOOLEAN DEFAULT FALSE NOT NULL,
    settings JSONB DEFAULT '{}'::jsonb NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    CONSTRAINT uq_org_domain UNIQUE (organization_id, domain)
);
```

### 2.3 Technical SEO Crawler & Findings
```sql
-- 6. Crawl Runs
CREATE TABLE crawl_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    website_id UUID NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
    config JSONB NOT NULL, -- { max_depth: 3, page_cap: 1000, allowed_paths: [] }
    status VARCHAR(20) DEFAULT 'QUEUED' NOT NULL, -- QUEUED, RUNNING, COMPLETED, CANCELLED, FAILED
    pages_crawled INTEGER DEFAULT 0 NOT NULL,
    pages_with_issues INTEGER DEFAULT 0 NOT NULL,
    health_score INTEGER, -- 0-100 calculated score
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 7. Crawl Pages
CREATE TABLE crawl_pages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    crawl_run_id UUID NOT NULL REFERENCES crawl_runs(id) ON DELETE CASCADE,
    url VARCHAR(2048) NOT NULL,
    status_code INTEGER NOT NULL,
    load_time_ms INTEGER,
    title VARCHAR(1024),
    meta_description TEXT,
    canonical_url VARCHAR(2048),
    h1_headings TEXT[],
    meta_robots VARCHAR(255),
    inlinks_count INTEGER DEFAULT 0,
    outlinks_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 8. SEO Issues
CREATE TABLE seo_issues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    website_id UUID NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
    rule_key VARCHAR(100) NOT NULL, -- BROKEN_LINK_4XX, MISSING_TITLE, MULTIPLE_H1, CANONICAL_MISMATCH
    url VARCHAR(2048) NOT NULL,
    severity VARCHAR(20) NOT NULL, -- CRITICAL, HIGH, MEDIUM, LOW
    evidence JSONB DEFAULT '{}'::jsonb NOT NULL,
    recommendation TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'OPEN' NOT NULL, -- OPEN, IN_PROGRESS, RESOLVED, IGNORED
    first_seen_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    last_seen_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    owner_id UUID REFERENCES users(id),
    due_date TIMESTAMPTZ,
    task_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

### 2.4 Integrations & Background Sync Runs
```sql
-- 9. Integrations
CREATE TABLE integrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL, -- GSC, GA4, GOOGLE_ADS, LINKEDIN, META, etc.
    external_account_id VARCHAR(255),
    display_name VARCHAR(255),
    scopes TEXT[] DEFAULT ARRAY[]::TEXT[],
    encrypted_credentials TEXT NOT NULL, -- AES-256-GCM encrypted tokens
    status VARCHAR(20) DEFAULT 'CONNECTED' NOT NULL, -- CONNECTED, EXPIRED, ERROR, DISCONNECTED
    last_synced_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 10. Sync Runs
CREATE TABLE sync_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    integration_id UUID NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
    resource VARCHAR(100) NOT NULL,
    status VARCHAR(20) DEFAULT 'RUNNING' NOT NULL, -- RUNNING, SUCCEEDED, PARTIAL, FAILED, CANCELLED
    records_synced INTEGER DEFAULT 0,
    error_code VARCHAR(100),
    error_details JSONB,
    started_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    completed_at TIMESTAMPTZ
);
```

### 2.5 Keywords & Backlinks
```sql
-- 11. Keywords
CREATE TABLE keywords (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    website_id UUID NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
    keyword VARCHAR(255) NOT NULL,
    target_url VARCHAR(2048),
    search_intent VARCHAR(50), -- INFORMATIONAL, NAVIGATIONAL, COMMERCIAL, TRANSACTIONAL
    priority VARCHAR(20) DEFAULT 'MEDIUM' NOT NULL, -- HIGH, MEDIUM, LOW
    tags TEXT[] DEFAULT ARRAY[]::TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 12. Keyword Observations
CREATE TABLE keyword_observations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    keyword_id UUID NOT NULL REFERENCES keywords(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL,
    date DATE NOT NULL,
    location VARCHAR(50) DEFAULT 'US',
    device VARCHAR(20) DEFAULT 'DESKTOP',
    rank INTEGER,
    result_url VARCHAR(2048),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    CONSTRAINT uq_kw_obs UNIQUE (keyword_id, date, location, device)
);

-- 13. Backlinks
CREATE TABLE backlinks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    website_id UUID NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
    source_url VARCHAR(2048) NOT NULL,
    source_domain VARCHAR(255) NOT NULL,
    target_url VARCHAR(2048) NOT NULL,
    anchor_text TEXT,
    attributes TEXT[] DEFAULT ARRAY['dofollow']::TEXT[],
    provider VARCHAR(50) DEFAULT 'CSV_IMPORT' NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE' NOT NULL, -- ACTIVE, LOST, REDIRECTED, UNKNOWN
    first_seen_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    last_seen_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 14. Outreach Prospects
CREATE TABLE outreach_prospects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    website_id UUID NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
    domain VARCHAR(255) NOT NULL,
    contact_name VARCHAR(255),
    contact_email VARCHAR(255),
    stage VARCHAR(50) DEFAULT 'IDENTIFIED' NOT NULL, -- IDENTIFIED, CONTACTED, IN_DISCUSSION, PLACED, REJECTED
    owner_id UUID REFERENCES users(id),
    next_action_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

### 2.6 Content Marketing & Social Media
```sql
-- 15. Content Items
CREATE TABLE content_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    website_id UUID REFERENCES websites(id) ON DELETE SET NULL,
    campaign_id UUID, -- References campaigns
    type VARCHAR(50) DEFAULT 'BLOG_POST' NOT NULL,
    title VARCHAR(512) NOT NULL,
    brief JSONB DEFAULT '{}'::jsonb NOT NULL,
    body_markdown TEXT DEFAULT '' NOT NULL,
    status VARCHAR(30) DEFAULT 'DRAFT' NOT NULL, -- DRAFT, IN_REVIEW, CHANGES_REQUESTED, APPROVED, SCHEDULED, PUBLISHED, ARCHIVED
    owner_id UUID REFERENCES users(id),
    version INTEGER DEFAULT 1 NOT NULL,
    scheduled_for TIMESTAMPTZ,
    published_at TIMESTAMPTZ,
    published_url VARCHAR(2048),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 16. Content Versions
CREATE TABLE content_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_item_id UUID NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
    version INTEGER NOT NULL,
    content_snapshot TEXT NOT NULL,
    editor_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 17. Social Accounts
CREATE TABLE social_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    integration_id UUID NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
    platform VARCHAR(50) NOT NULL, -- LINKEDIN, META, TWITTER, YOUTUBE, PINTEREST
    external_account_id VARCHAR(255) NOT NULL,
    display_name VARCHAR(255) NOT NULL,
    capabilities JSONB DEFAULT '{}'::jsonb NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 18. Social Posts
CREATE TABLE social_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    campaign_id UUID,
    content TEXT NOT NULL,
    media_urls TEXT[] DEFAULT ARRAY[]::TEXT[],
    status VARCHAR(30) DEFAULT 'DRAFT' NOT NULL, -- DRAFT, PENDING_APPROVAL, APPROVED, SCHEDULED, PUBLISHED, FAILED
    scheduled_at TIMESTAMPTZ,
    published_at TIMESTAMPTZ,
    owner_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 19. Social Post Targets
CREATE TABLE social_post_targets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,
    social_account_id UUID NOT NULL REFERENCES social_accounts(id) ON DELETE CASCADE,
    provider_post_id VARCHAR(255),
    status VARCHAR(20) DEFAULT 'SCHEDULED' NOT NULL,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

### 2.7 Paid Advertising & Normalized Analytics
```sql
-- 20. Ad Accounts
CREATE TABLE ad_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    integration_id UUID NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
    external_customer_id VARCHAR(100) NOT NULL,
    name VARCHAR(255) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD' NOT NULL,
    timezone VARCHAR(50) DEFAULT 'UTC' NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE' NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 21. Ad Daily Metrics (Strictly Reporting-Only)
CREATE TABLE ad_daily_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ad_account_id UUID NOT NULL REFERENCES ad_accounts(id) ON DELETE CASCADE,
    campaign_id VARCHAR(100) NOT NULL,
    campaign_name VARCHAR(255) NOT NULL,
    date DATE NOT NULL,
    impressions BIGINT DEFAULT 0 NOT NULL,
    clicks BIGINT DEFAULT 0 NOT NULL,
    cost_micros BIGINT DEFAULT 0 NOT NULL,
    conversions NUMERIC(12, 4) DEFAULT 0 NOT NULL,
    conversion_value_micros BIGINT DEFAULT 0 NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    CONSTRAINT uq_ad_daily UNIQUE (ad_account_id, campaign_id, date)
);

-- 22. Analytics Daily (GA4 / GSC Normalized Facts)
CREATE TABLE analytics_daily (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    website_id UUID NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
    source VARCHAR(50) NOT NULL, -- GSC, GA4
    date DATE NOT NULL,
    dimensions JSONB DEFAULT '{}'::jsonb NOT NULL, -- { page, query, channel, country, device }
    metrics JSONB DEFAULT '{}'::jsonb NOT NULL,    -- { clicks, impressions, ctr, position, sessions, users, revenue }
    source_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX idx_analytics_query ON analytics_daily(website_id, source, date);
```

### 2.8 Campaigns, Tasks, Approvals & Recommendations
```sql
-- 23. Campaigns
CREATE TABLE campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    channel VARCHAR(50) NOT NULL, -- MULTI_CHANNEL, SEO, CONTENT, PAID_ADS, SOCIAL
    goal TEXT,
    budget_micros BIGINT DEFAULT 0,
    currency VARCHAR(3) DEFAULT 'USD' NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    status VARCHAR(20) DEFAULT 'PLANNED' NOT NULL, -- PLANNED, ACTIVE, PAUSED, COMPLETED
    owner_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 24. Tasks
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    title VARCHAR(512) NOT NULL,
    description TEXT,
    status VARCHAR(30) DEFAULT 'TODO' NOT NULL, -- BACKLOG, TODO, IN_PROGRESS, BLOCKED, IN_REVIEW, DONE, CANCELLED
    priority VARCHAR(20) DEFAULT 'MEDIUM' NOT NULL, -- URGENT, HIGH, MEDIUM, LOW
    owner_id UUID REFERENCES users(id),
    assignee_id UUID REFERENCES users(id),
    due_at TIMESTAMPTZ,
    labels TEXT[] DEFAULT ARRAY[]::TEXT[],
    linked_entity_type VARCHAR(50), -- SEO_ISSUE, CONTENT_ITEM, CAMPAIGN
    linked_entity_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 25. Approvals
CREATE TABLE approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type VARCHAR(50) NOT NULL, -- CONTENT_ITEM, SOCIAL_POST, AD_RECOMMENDATION
    entity_id UUID NOT NULL,
    reviewer_id UUID REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'PENDING' NOT NULL, -- PENDING, APPROVED, REJECTED, CHANGES_REQUESTED
    decision_at TIMESTAMPTZ,
    comment TEXT,
    version INTEGER DEFAULT 1 NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 26. Recommendations
CREATE TABLE recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    website_id UUID REFERENCES websites(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- SEO_IMPROVEMENT, AD_PACING, CONTENT_GAP, KEYWORD_OPPORTUNITY
    impact_hypothesis TEXT NOT NULL,
    effort VARCHAR(20) NOT NULL, -- LOW, MEDIUM, HIGH
    confidence NUMERIC(3, 2) NOT NULL, -- 0.00 to 1.00
    evidence JSONB DEFAULT '{}'::jsonb NOT NULL,
    suggested_action TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING' NOT NULL, -- PENDING, ACCEPTED, DISMISSED
    owner_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 27. Reports & Runs
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    template_type VARCHAR(50) NOT NULL, -- EXECUTIVE, SEO, PAID_MEDIA, FULL_AUDIT
    filters JSONB DEFAULT '{}'::jsonb NOT NULL,
    schedule VARCHAR(100), -- Cron string e.g. "0 9 * * 1"
    status VARCHAR(20) DEFAULT 'ACTIVE' NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE report_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'GENERATING' NOT NULL, -- GENERATING, COMPLETED, FAILED
    file_path VARCHAR(1024),
    file_format VARCHAR(10) NOT NULL, -- PDF, CSV
    generated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 28. Audit Logs
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    outcome VARCHAR(20) DEFAULT 'SUCCESS' NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
    occurred_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX idx_audit_org_occurred ON audit_logs(organization_id, occurred_at DESC);
```
