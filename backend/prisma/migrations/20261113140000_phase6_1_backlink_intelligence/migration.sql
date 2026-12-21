-- GrowthPilot Phase 6.1 Migration: Backlink Intelligence, Tenant Security & History Tracking
-- Safe non-destructive migration preserving existing data and relational integrity

-- 1. Alter backlinks table: add organization_id
ALTER TABLE "backlinks" ADD COLUMN IF NOT EXISTS "organization_id" TEXT;

-- Backfill organization_id from websites table for any existing rows
UPDATE "backlinks" b
SET "organization_id" = w."organization_id"
FROM "websites" w
WHERE b."website_id" = w."id" AND b."organization_id" IS NULL;

-- If any backlink still has no organization_id, fallback to first active organization
UPDATE "backlinks"
SET "organization_id" = (SELECT "id" FROM "organizations" LIMIT 1)
WHERE "organization_id" IS NULL;

-- Enforce NOT NULL on organization_id
ALTER TABLE "backlinks" ALTER COLUMN "organization_id" SET NOT NULL;

-- 2. Add Phase 6.1 columns to backlinks
ALTER TABLE "backlinks" ADD COLUMN IF NOT EXISTS "anchor_category" TEXT NOT NULL DEFAULT 'GENERIC';
ALTER TABLE "backlinks" ADD COLUMN IF NOT EXISTS "rel_attribute" TEXT NOT NULL DEFAULT 'dofollow';
ALTER TABLE "backlinks" ADD COLUMN IF NOT EXISTS "http_status" INTEGER;
ALTER TABLE "backlinks" ADD COLUMN IF NOT EXISTS "verification_result" TEXT;
ALTER TABLE "backlinks" ADD COLUMN IF NOT EXISTS "last_verified_at" TIMESTAMP(3);
ALTER TABLE "backlinks" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "backlinks" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- 3. Add foreign key from backlinks to organizations
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'backlinks_organization_id_fkey'
    ) THEN
        ALTER TABLE "backlinks" ADD CONSTRAINT "backlinks_organization_id_fkey"
        FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- 4. Create unique constraint and indexes on backlinks
CREATE UNIQUE INDEX IF NOT EXISTS "backlinks_website_id_source_url_target_url_key" ON "backlinks"("website_id", "source_url", "target_url");
CREATE INDEX IF NOT EXISTS "backlinks_organization_id_website_id_status_idx" ON "backlinks"("organization_id", "website_id", "status");
CREATE INDEX IF NOT EXISTS "backlinks_website_id_source_domain_idx" ON "backlinks"("website_id", "source_domain");

-- 5. Create backlink_history table
CREATE TABLE IF NOT EXISTS "backlink_history" (
    "id" TEXT NOT NULL,
    "backlink_id" TEXT NOT NULL,
    "previous_status" TEXT NOT NULL,
    "new_status" TEXT NOT NULL,
    "http_status" INTEGER,
    "rel_attribute" TEXT,
    "anchor_text" TEXT,
    "reason" TEXT,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "backlink_history_pkey" PRIMARY KEY ("id")
);

-- Foreign key for backlink_history
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'backlink_history_backlink_id_fkey'
    ) THEN
        ALTER TABLE "backlink_history" ADD CONSTRAINT "backlink_history_backlink_id_fkey"
        FOREIGN KEY ("backlink_id") REFERENCES "backlinks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS "backlink_history_backlink_id_recorded_at_idx" ON "backlink_history"("backlink_id", "recorded_at");
