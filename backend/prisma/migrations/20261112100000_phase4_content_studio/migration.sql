-- Phase 4 Migration: Content Studio & Approval Workflow Engine
-- Safe for both existing and clean databases

-- 1. Alter content_items with Phase 4 metadata columns
ALTER TABLE "content_items" ADD COLUMN IF NOT EXISTS "brand_id" TEXT;
ALTER TABLE "content_items" ADD COLUMN IF NOT EXISTS "slug" TEXT;
ALTER TABLE "content_items" ADD COLUMN IF NOT EXISTS "target_keyword" TEXT;
ALTER TABLE "content_items" ADD COLUMN IF NOT EXISTS "secondary_keywords" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "content_items" ADD COLUMN IF NOT EXISTS "seo_title" TEXT;
ALTER TABLE "content_items" ADD COLUMN IF NOT EXISTS "meta_description" TEXT;
ALTER TABLE "content_items" ADD COLUMN IF NOT EXISTS "featured_image_url" TEXT;
ALTER TABLE "content_items" ADD COLUMN IF NOT EXISTS "word_count" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "content_items" ADD COLUMN IF NOT EXISTS "read_time_minutes" INTEGER NOT NULL DEFAULT 0;

-- 2. Create content_revisions table
CREATE TABLE IF NOT EXISTS "content_revisions" (
    "id" TEXT NOT NULL,
    "content_item_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "title_snapshot" TEXT NOT NULL,
    "body_snapshot" TEXT NOT NULL,
    "seo_title_snapshot" TEXT,
    "meta_desc_snapshot" TEXT,
    "target_keyword_snapshot" TEXT,
    "secondary_keywords_snapshot" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "slug_snapshot" TEXT,
    "featured_image_snapshot" TEXT,
    "website_id_snapshot" TEXT,
    "brand_id_snapshot" TEXT,
    "scheduled_for_snapshot" TIMESTAMP(3),
    "change_summary" TEXT,
    "word_count" INTEGER NOT NULL DEFAULT 0,
    "editor_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_revisions_pkey" PRIMARY KEY ("id")
);

-- Ensure all revision snapshot columns exist if table was previously created
ALTER TABLE "content_revisions" ADD COLUMN IF NOT EXISTS "secondary_keywords_snapshot" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "content_revisions" ADD COLUMN IF NOT EXISTS "slug_snapshot" TEXT;
ALTER TABLE "content_revisions" ADD COLUMN IF NOT EXISTS "featured_image_snapshot" TEXT;
ALTER TABLE "content_revisions" ADD COLUMN IF NOT EXISTS "website_id_snapshot" TEXT;
ALTER TABLE "content_revisions" ADD COLUMN IF NOT EXISTS "brand_id_snapshot" TEXT;
ALTER TABLE "content_revisions" ADD COLUMN IF NOT EXISTS "scheduled_for_snapshot" TIMESTAMP(3);

-- 3. Create content_comments table
CREATE TABLE IF NOT EXISTS "content_comments" (
    "id" TEXT NOT NULL,
    "content_item_id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "parent_id" TEXT,
    "content" TEXT NOT NULL,
    "revision_number" INTEGER,
    "is_resolved" BOOLEAN NOT NULL DEFAULT false,
    "resolved_by_id" TEXT,
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_comments_pkey" PRIMARY KEY ("id")
);

-- 4. Create content_approvals table
CREATE TABLE IF NOT EXISTS "content_approvals" (
    "id" TEXT NOT NULL,
    "content_item_id" TEXT NOT NULL,
    "reviewer_id" TEXT,
    "requested_by_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "decision" TEXT,
    "feedback" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "decision_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_approvals_pkey" PRIMARY KEY ("id")
);

-- 5. Create content_assignments table
CREATE TABLE IF NOT EXISTS "content_assignments" (
    "id" TEXT NOT NULL,
    "content_item_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "assigned_by_id" TEXT,
    "role" TEXT NOT NULL DEFAULT 'WRITER',
    "due_date" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_assignments_pkey" PRIMARY KEY ("id")
);

-- 6. Create content_tags table
CREATE TABLE IF NOT EXISTS "content_tags" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color_hex" TEXT NOT NULL DEFAULT '#6366F1',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_tags_pkey" PRIMARY KEY ("id")
);

-- 7. Create content_tag_relations table
CREATE TABLE IF NOT EXISTS "content_tag_relations" (
    "content_item_id" TEXT NOT NULL,
    "tag_id" TEXT NOT NULL,

    CONSTRAINT "content_tag_relations_pkey" PRIMARY KEY ("content_item_id","tag_id")
);

-- 8. Create content_activity_logs table
CREATE TABLE IF NOT EXISTS "content_activity_logs" (
    "id" TEXT NOT NULL,
    "content_item_id" TEXT NOT NULL,
    "actor_id" TEXT,
    "action" TEXT NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_activity_logs_pkey" PRIMARY KEY ("id")
);

-- Indexes
CREATE INDEX IF NOT EXISTS "content_items_organization_id_website_id_idx" ON "content_items"("organization_id", "website_id");
CREATE INDEX IF NOT EXISTS "content_items_organization_id_brand_id_idx" ON "content_items"("organization_id", "brand_id");
CREATE INDEX IF NOT EXISTS "content_revisions_content_item_id_version_idx" ON "content_revisions"("content_item_id", "version");
CREATE INDEX IF NOT EXISTS "content_comments_content_item_id_is_resolved_idx" ON "content_comments"("content_item_id", "is_resolved");
CREATE INDEX IF NOT EXISTS "content_approvals_content_item_id_status_idx" ON "content_approvals"("content_item_id", "status");
CREATE INDEX IF NOT EXISTS "content_assignments_content_item_id_user_id_idx" ON "content_assignments"("content_item_id", "user_id");
CREATE UNIQUE INDEX IF NOT EXISTS "content_tags_organization_id_name_key" ON "content_tags"("organization_id", "name");
CREATE INDEX IF NOT EXISTS "content_activity_logs_content_item_id_created_at_idx" ON "content_activity_logs"("content_item_id", "created_at");

-- Safe Foreign Key Constraints
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_items_brand_id_fkey') THEN
        ALTER TABLE "content_items" ADD CONSTRAINT "content_items_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_revisions_content_item_id_fkey') THEN
        ALTER TABLE "content_revisions" ADD CONSTRAINT "content_revisions_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_revisions_editor_id_fkey') THEN
        ALTER TABLE "content_revisions" ADD CONSTRAINT "content_revisions_editor_id_fkey" FOREIGN KEY ("editor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_comments_content_item_id_fkey') THEN
        ALTER TABLE "content_comments" ADD CONSTRAINT "content_comments_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_comments_author_id_fkey') THEN
        ALTER TABLE "content_comments" ADD CONSTRAINT "content_comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_comments_resolved_by_id_fkey') THEN
        ALTER TABLE "content_comments" ADD CONSTRAINT "content_comments_resolved_by_id_fkey" FOREIGN KEY ("resolved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_comments_parent_id_fkey') THEN
        ALTER TABLE "content_comments" ADD CONSTRAINT "content_comments_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "content_comments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_approvals_content_item_id_fkey') THEN
        ALTER TABLE "content_approvals" ADD CONSTRAINT "content_approvals_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_approvals_reviewer_id_fkey') THEN
        ALTER TABLE "content_approvals" ADD CONSTRAINT "content_approvals_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_approvals_requested_by_id_fkey') THEN
        ALTER TABLE "content_approvals" ADD CONSTRAINT "content_approvals_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_assignments_content_item_id_fkey') THEN
        ALTER TABLE "content_assignments" ADD CONSTRAINT "content_assignments_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_assignments_user_id_fkey') THEN
        ALTER TABLE "content_assignments" ADD CONSTRAINT "content_assignments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_assignments_assigned_by_id_fkey') THEN
        ALTER TABLE "content_assignments" ADD CONSTRAINT "content_assignments_assigned_by_id_fkey" FOREIGN KEY ("assigned_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_tags_organization_id_fkey') THEN
        ALTER TABLE "content_tags" ADD CONSTRAINT "content_tags_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_tag_relations_content_item_id_fkey') THEN
        ALTER TABLE "content_tag_relations" ADD CONSTRAINT "content_tag_relations_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_tag_relations_tag_id_fkey') THEN
        ALTER TABLE "content_tag_relations" ADD CONSTRAINT "content_tag_relations_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "content_tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_activity_logs_content_item_id_fkey') THEN
        ALTER TABLE "content_activity_logs" ADD CONSTRAINT "content_activity_logs_content_item_id_fkey" FOREIGN KEY ("content_item_id") REFERENCES "content_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'content_activity_logs_actor_id_fkey') THEN
        ALTER TABLE "content_activity_logs" ADD CONSTRAINT "content_activity_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
