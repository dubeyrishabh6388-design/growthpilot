-- GrowthPilot Phase 6.2 Migration: Evidence-Based AI Recommendations Engine
-- Safe non-destructive extension of recommendations model

-- 1. Add Phase 6.2 columns to recommendations
ALTER TABLE "recommendations" ADD COLUMN IF NOT EXISTS "title" TEXT NOT NULL DEFAULT '';
ALTER TABLE "recommendations" ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'SEO';
ALTER TABLE "recommendations" ADD COLUMN IF NOT EXISTS "dismissed_reason" TEXT;
ALTER TABLE "recommendations" ADD COLUMN IF NOT EXISTS "decision_date" TIMESTAMP(3);
ALTER TABLE "recommendations" ADD COLUMN IF NOT EXISTS "accepted_task_id" TEXT;
ALTER TABLE "recommendations" ADD COLUMN IF NOT EXISTS "deduplication_key" TEXT;
ALTER TABLE "recommendations" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- 2. Safe Backfill for legacy records
-- Backfill title from suggested_action (up to 70 chars) if empty
UPDATE "recommendations"
SET "title" = SUBSTRING("suggested_action" FROM 1 FOR 70)
WHERE "title" = '' OR "title" IS NULL;

-- Backfill category based on type if still default
UPDATE "recommendations"
SET "category" = 'TECHNICAL_SEO'
WHERE "type" = 'SEO_IMPROVEMENT' AND ("category" = 'SEO' OR "category" IS NULL);

-- 3. Add foreign key relation from recommendations to tasks
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'recommendations_accepted_task_id_fkey'
    ) THEN
        ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_accepted_task_id_fkey"
        FOREIGN KEY ("accepted_task_id") REFERENCES "tasks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- 4. Create compound performance and deduplication indexes
CREATE INDEX IF NOT EXISTS "recommendations_organization_id_status_idx" ON "recommendations"("organization_id", "status");
CREATE INDEX IF NOT EXISTS "recommendations_organization_id_website_id_status_idx" ON "recommendations"("organization_id", "website_id", "status");
CREATE INDEX IF NOT EXISTS "recommendations_organization_id_category_idx" ON "recommendations"("organization_id", "category");
CREATE INDEX IF NOT EXISTS "recommendations_deduplication_key_idx" ON "recommendations"("deduplication_key");
