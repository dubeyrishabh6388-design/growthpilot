-- GrowthPilot Phase 7.2.2 Migration: GSC Real Analytics & Idempotency
-- AlterTable analytics_daily
ALTER TABLE "analytics_daily" ADD COLUMN IF NOT EXISTS "dimensions_hash" TEXT NOT NULL DEFAULT '';

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "analytics_daily_website_id_source_date_dimensions_hash_key" ON "analytics_daily"("website_id", "source", "date", "dimensions_hash");
