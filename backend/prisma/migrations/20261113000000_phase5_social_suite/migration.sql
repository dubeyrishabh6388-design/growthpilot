-- GrowthPilot Phase 5 Migration: Social Media Suite, Credential Vault, Asset Management & Analytics
-- Safe migration preserving existing data and relational integrity

-- 1. Alter social_accounts
ALTER TABLE "social_accounts" ADD COLUMN IF NOT EXISTS "organization_id" TEXT;
-- If integration_id exists, backfill organization_id from integrations table
UPDATE "social_accounts" sa
SET "organization_id" = i."organization_id"
FROM "integrations" i
WHERE sa."integration_id" = i."id" AND sa."organization_id" IS NULL;

-- Make organization_id NOT NULL
ALTER TABLE "social_accounts" ALTER COLUMN "organization_id" SET NOT NULL;
ALTER TABLE "social_accounts" ALTER COLUMN "integration_id" DROP NOT NULL;

ALTER TABLE "social_accounts" ADD COLUMN IF NOT EXISTS "brand_id" TEXT;
ALTER TABLE "social_accounts" ADD COLUMN IF NOT EXISTS "account_handle" TEXT;
ALTER TABLE "social_accounts" ADD COLUMN IF NOT EXISTS "profile_image_url" TEXT;
ALTER TABLE "social_accounts" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "social_accounts" ADD COLUMN IF NOT EXISTS "connected_by_id" TEXT;
ALTER TABLE "social_accounts" ADD COLUMN IF NOT EXISTS "token_expires_at" TIMESTAMP(3);
ALTER TABLE "social_accounts" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- 2. Alter social_posts
ALTER TABLE "social_posts" ADD COLUMN IF NOT EXISTS "brand_id" TEXT;
ALTER TABLE "social_posts" ADD COLUMN IF NOT EXISTS "author_id" TEXT;
ALTER TABLE "social_posts" ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1;

-- 3. Alter social_post_targets
ALTER TABLE "social_post_targets" ADD COLUMN IF NOT EXISTS "platform" TEXT NOT NULL DEFAULT 'TWITTER';
ALTER TABLE "social_post_targets" ADD COLUMN IF NOT EXISTS "custom_content" TEXT;
ALTER TABLE "social_post_targets" ADD COLUMN IF NOT EXISTS "published_url" TEXT;
ALTER TABLE "social_post_targets" ADD COLUMN IF NOT EXISTS "idempotency_key" TEXT;
ALTER TABLE "social_post_targets" ADD COLUMN IF NOT EXISTS "published_at" TIMESTAMP(3);

-- Populate idempotency_key for any existing target rows before making it NOT NULL and UNIQUE
UPDATE "social_post_targets"
SET "idempotency_key" = 'legacy_tgt_' || id
WHERE "idempotency_key" IS NULL;

ALTER TABLE "social_post_targets" ALTER COLUMN "idempotency_key" SET NOT NULL;

-- 4. Create social_credentials table
CREATE TABLE IF NOT EXISTS "social_credentials" (
    "id" TEXT NOT NULL,
    "social_account_id" TEXT NOT NULL,
    "encrypted_access_token" TEXT NOT NULL,
    "encrypted_refresh_token" TEXT,
    "iv" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "token_expires_at" TIMESTAMP(3),
    "scopes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "key_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "social_credentials_pkey" PRIMARY KEY ("id")
);

-- 5. Create social_media_assets table
CREATE TABLE IF NOT EXISTS "social_media_assets" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "brand_id" TEXT,
    "filename" TEXT NOT NULL,
    "original_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "storage_url" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "duration_seconds" DOUBLE PRECISION,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "social_media_assets_pkey" PRIMARY KEY ("id")
);

-- 6. Create social_post_metrics table
CREATE TABLE IF NOT EXISTS "social_post_metrics" (
    "id" TEXT NOT NULL,
    "post_id" TEXT NOT NULL,
    "target_id" TEXT,
    "platform" TEXT NOT NULL DEFAULT 'TWITTER',
    "impressions" INTEGER NOT NULL DEFAULT 0,
    "reach" INTEGER NOT NULL DEFAULT 0,
    "likes" INTEGER NOT NULL DEFAULT 0,
    "comments" INTEGER NOT NULL DEFAULT 0,
    "shares" INTEGER NOT NULL DEFAULT 0,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "engagement_rate" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "synced_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "social_post_metrics_pkey" PRIMARY KEY ("id")
);

-- 7. Indexes & Unique Constraints
CREATE UNIQUE INDEX IF NOT EXISTS "social_credentials_social_account_id_key" ON "social_credentials"("social_account_id");
CREATE INDEX IF NOT EXISTS "social_media_assets_organization_id_created_at_idx" ON "social_media_assets"("organization_id", "created_at");
CREATE INDEX IF NOT EXISTS "social_post_metrics_post_id_synced_at_idx" ON "social_post_metrics"("post_id", "synced_at");
CREATE INDEX IF NOT EXISTS "social_accounts_organization_id_status_idx" ON "social_accounts"("organization_id", "status");
CREATE UNIQUE INDEX IF NOT EXISTS "social_accounts_organization_id_platform_external_account_i_key" ON "social_accounts"("organization_id", "platform", "external_account_id");
CREATE UNIQUE INDEX IF NOT EXISTS "social_post_targets_idempotency_key_key" ON "social_post_targets"("idempotency_key");
CREATE INDEX IF NOT EXISTS "social_post_targets_post_id_status_idx" ON "social_post_targets"("post_id", "status");
CREATE INDEX IF NOT EXISTS "social_posts_organization_id_status_idx" ON "social_posts"("organization_id", "status");
CREATE INDEX IF NOT EXISTS "social_posts_scheduled_at_idx" ON "social_posts"("scheduled_at");

-- 8. Foreign Key Constraints (Safe conditional creation)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'social_accounts_organization_id_fkey') THEN
        ALTER TABLE "social_accounts" ADD CONSTRAINT "social_accounts_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'social_accounts_brand_id_fkey') THEN
        ALTER TABLE "social_accounts" ADD CONSTRAINT "social_accounts_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'social_accounts_connected_by_id_fkey') THEN
        ALTER TABLE "social_accounts" ADD CONSTRAINT "social_accounts_connected_by_id_fkey" FOREIGN KEY ("connected_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'social_credentials_social_account_id_fkey') THEN
        ALTER TABLE "social_credentials" ADD CONSTRAINT "social_credentials_social_account_id_fkey" FOREIGN KEY ("social_account_id") REFERENCES "social_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'social_posts_brand_id_fkey') THEN
        ALTER TABLE "social_posts" ADD CONSTRAINT "social_posts_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'social_posts_author_id_fkey') THEN
        ALTER TABLE "social_posts" ADD CONSTRAINT "social_posts_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'social_media_assets_organization_id_fkey') THEN
        ALTER TABLE "social_media_assets" ADD CONSTRAINT "social_media_assets_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'social_media_assets_brand_id_fkey') THEN
        ALTER TABLE "social_media_assets" ADD CONSTRAINT "social_media_assets_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'social_post_metrics_post_id_fkey') THEN
        ALTER TABLE "social_post_metrics" ADD CONSTRAINT "social_post_metrics_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "social_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'social_post_metrics_target_id_fkey') THEN
        ALTER TABLE "social_post_metrics" ADD CONSTRAINT "social_post_metrics_target_id_fkey" FOREIGN KEY ("target_id") REFERENCES "social_post_targets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
