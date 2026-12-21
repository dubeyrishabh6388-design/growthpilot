-- GrowthPilot Phase 6.3 Migration: Competitor Intelligence & Competitive SEO Analysis
-- Safe non-destructive creation of competitor intelligence models

-- 1. Create competitor_domains table
CREATE TABLE IF NOT EXISTS "competitor_domains" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "website_id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "first_tracked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_analyzed_at" TIMESTAMP(3),
    "metadata" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "competitor_domains_pkey" PRIMARY KEY ("id")
);

-- 2. Create competitor_keyword_rankings table
CREATE TABLE IF NOT EXISTS "competitor_keyword_rankings" (
    "id" TEXT NOT NULL,
    "competitor_domain_id" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "search_intent" TEXT,
    "search_volume" INTEGER,
    "keyword_difficulty" INTEGER,
    "cpc" DECIMAL(10,2),
    "competitor_rank" INTEGER,
    "competitor_url" TEXT,
    "user_rank" INTEGER,
    "user_url" TEXT,
    "gap_category" TEXT NOT NULL,
    "search_engine" TEXT NOT NULL DEFAULT 'google',
    "country" TEXT NOT NULL DEFAULT 'us',
    "language" TEXT NOT NULL DEFAULT 'en',
    "device" TEXT NOT NULL DEFAULT 'desktop',
    "data_source" TEXT NOT NULL DEFAULT 'DATAFORSEO_LIVE',
    "observed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "competitor_keyword_rankings_pkey" PRIMARY KEY ("id")
);

-- 3. Create competitor_content_audits table
CREATE TABLE IF NOT EXISTS "competitor_content_audits" (
    "id" TEXT NOT NULL,
    "competitor_domain_id" TEXT NOT NULL,
    "keyword" TEXT,
    "competitor_url" TEXT NOT NULL,
    "user_url" TEXT,
    "crawl_status" TEXT NOT NULL DEFAULT 'SUCCESS',
    "failure_reason" TEXT,
    "competitor_title" TEXT,
    "competitor_meta_desc" TEXT,
    "competitor_word_count" INTEGER,
    "competitor_h1_count" INTEGER,
    "competitor_h2_count" INTEGER,
    "competitor_schema_types" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "competitor_internal_links" INTEGER,
    "competitor_external_links" INTEGER,
    "user_title" TEXT,
    "user_meta_desc" TEXT,
    "user_word_count" INTEGER,
    "user_h1_count" INTEGER,
    "user_h2_count" INTEGER,
    "user_schema_types" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "user_internal_links" INTEGER,
    "user_external_links" INTEGER,
    "comparison_summary" JSONB NOT NULL DEFAULT '{}',
    "audited_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "competitor_content_audits_pkey" PRIMARY KEY ("id")
);

-- 4. Create competitor_backlink_gaps table
CREATE TABLE IF NOT EXISTS "competitor_backlink_gaps" (
    "id" TEXT NOT NULL,
    "competitor_domain_id" TEXT NOT NULL,
    "referring_domain" TEXT NOT NULL,
    "domain_authority" INTEGER,
    "competitor_links_count" INTEGER NOT NULL DEFAULT 1,
    "user_links_count" INTEGER NOT NULL DEFAULT 0,
    "target_competitor_url" TEXT,
    "data_source" TEXT NOT NULL DEFAULT 'DATAFORSEO_LIVE',
    "discovered_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "competitor_backlink_gaps_pkey" PRIMARY KEY ("id")
);

-- 5. Create competitor_opportunities table
CREATE TABLE IF NOT EXISTS "competitor_opportunities" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "website_id" TEXT NOT NULL,
    "competitor_domain_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "opportunity_score" DECIMAL(3,2) NOT NULL,
    "confidence" DECIMAL(3,2) NOT NULL DEFAULT 1.00,
    "formula_version" TEXT NOT NULL DEFAULT 'v1.0',
    "scoring_inputs" JSONB NOT NULL DEFAULT '{}',
    "evidence" JSONB NOT NULL DEFAULT '{}',
    "suggested_action" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "recommendation_id" TEXT,
    "deduplication_key" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "competitor_opportunities_pkey" PRIMARY KEY ("id")
);

-- 6. Create competitor_analysis_runs table
CREATE TABLE IF NOT EXISTS "competitor_analysis_runs" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "website_id" TEXT NOT NULL,
    "competitor_domain_id" TEXT NOT NULL,
    "analysis_type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "job_id" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "failure_reason" TEXT,
    "provider" TEXT NOT NULL DEFAULT 'DATAFORSEO',
    "provider_cost" DECIMAL(8,4),
    "provider_request_count" INTEGER NOT NULL DEFAULT 0,
    "metrics_summary" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "competitor_analysis_runs_pkey" PRIMARY KEY ("id")
);

-- 7. Add Unique Constraints and Indexes
CREATE UNIQUE INDEX IF NOT EXISTS "competitor_domains_website_id_domain_key" ON "competitor_domains"("website_id", "domain");
CREATE INDEX IF NOT EXISTS "competitor_domains_organization_id_website_id_idx" ON "competitor_domains"("organization_id", "website_id");
CREATE INDEX IF NOT EXISTS "competitor_domains_website_id_status_idx" ON "competitor_domains"("website_id", "status");

CREATE INDEX IF NOT EXISTS "competitor_keyword_rankings_competitor_domain_id_gap_category_idx" ON "competitor_keyword_rankings"("competitor_domain_id", "gap_category");
CREATE INDEX IF NOT EXISTS "competitor_keyword_rankings_competitor_domain_id_keyword_idx" ON "competitor_keyword_rankings"("competitor_domain_id", "keyword");
CREATE INDEX IF NOT EXISTS "competitor_keyword_rankings_competitor_domain_id_observed_at_idx" ON "competitor_keyword_rankings"("competitor_domain_id", "observed_at");

CREATE INDEX IF NOT EXISTS "competitor_content_audits_competitor_domain_id_keyword_idx" ON "competitor_content_audits"("competitor_domain_id", "keyword");
CREATE INDEX IF NOT EXISTS "competitor_content_audits_competitor_domain_id_crawl_status_idx" ON "competitor_content_audits"("competitor_domain_id", "crawl_status");

CREATE UNIQUE INDEX IF NOT EXISTS "competitor_backlink_gaps_competitor_domain_id_referring_domain_key" ON "competitor_backlink_gaps"("competitor_domain_id", "referring_domain");
CREATE INDEX IF NOT EXISTS "competitor_backlink_gaps_competitor_domain_id_domain_authority_idx" ON "competitor_backlink_gaps"("competitor_domain_id", "domain_authority");

CREATE INDEX IF NOT EXISTS "competitor_opportunities_organization_id_website_id_status_idx" ON "competitor_opportunities"("organization_id", "website_id", "status");
CREATE INDEX IF NOT EXISTS "competitor_opportunities_website_id_opportunity_score_idx" ON "competitor_opportunities"("website_id", "opportunity_score");
CREATE INDEX IF NOT EXISTS "competitor_opportunities_deduplication_key_idx" ON "competitor_opportunities"("deduplication_key");

CREATE INDEX IF NOT EXISTS "competitor_analysis_runs_website_id_status_idx" ON "competitor_analysis_runs"("website_id", "status");
CREATE INDEX IF NOT EXISTS "competitor_analysis_runs_competitor_domain_id_analysis_type_idx" ON "competitor_analysis_runs"("competitor_domain_id", "analysis_type");

-- 8. Add Foreign Keys
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'competitor_domains_organization_id_fkey') THEN
        ALTER TABLE "competitor_domains" ADD CONSTRAINT "competitor_domains_organization_id_fkey"
        FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'competitor_domains_website_id_fkey') THEN
        ALTER TABLE "competitor_domains" ADD CONSTRAINT "competitor_domains_website_id_fkey"
        FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'competitor_keyword_rankings_competitor_domain_id_fkey') THEN
        ALTER TABLE "competitor_keyword_rankings" ADD CONSTRAINT "competitor_keyword_rankings_competitor_domain_id_fkey"
        FOREIGN KEY ("competitor_domain_id") REFERENCES "competitor_domains"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'competitor_content_audits_competitor_domain_id_fkey') THEN
        ALTER TABLE "competitor_content_audits" ADD CONSTRAINT "competitor_content_audits_competitor_domain_id_fkey"
        FOREIGN KEY ("competitor_domain_id") REFERENCES "competitor_domains"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'competitor_backlink_gaps_competitor_domain_id_fkey') THEN
        ALTER TABLE "competitor_backlink_gaps" ADD CONSTRAINT "competitor_backlink_gaps_competitor_domain_id_fkey"
        FOREIGN KEY ("competitor_domain_id") REFERENCES "competitor_domains"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'competitor_opportunities_organization_id_fkey') THEN
        ALTER TABLE "competitor_opportunities" ADD CONSTRAINT "competitor_opportunities_organization_id_fkey"
        FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'competitor_opportunities_website_id_fkey') THEN
        ALTER TABLE "competitor_opportunities" ADD CONSTRAINT "competitor_opportunities_website_id_fkey"
        FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'competitor_opportunities_competitor_domain_id_fkey') THEN
        ALTER TABLE "competitor_opportunities" ADD CONSTRAINT "competitor_opportunities_competitor_domain_id_fkey"
        FOREIGN KEY ("competitor_domain_id") REFERENCES "competitor_domains"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'competitor_analysis_runs_organization_id_fkey') THEN
        ALTER TABLE "competitor_analysis_runs" ADD CONSTRAINT "competitor_analysis_runs_organization_id_fkey"
        FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'competitor_analysis_runs_website_id_fkey') THEN
        ALTER TABLE "competitor_analysis_runs" ADD CONSTRAINT "competitor_analysis_runs_website_id_fkey"
        FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'competitor_analysis_runs_competitor_domain_id_fkey') THEN
        ALTER TABLE "competitor_analysis_runs" ADD CONSTRAINT "competitor_analysis_runs_competitor_domain_id_fkey"
        FOREIGN KEY ("competitor_domain_id") REFERENCES "competitor_domains"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
