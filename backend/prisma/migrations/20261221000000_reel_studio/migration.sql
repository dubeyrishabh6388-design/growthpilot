-- BR-010 / FR-SOC-01 / RULE-01, RULE-04, RULE-05
CREATE TABLE "reels" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RENDERING',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "approvedRevision" INTEGER,
    "approvedBy" TEXT,
    "scheduledAt" TIMESTAMPTZ(3) NOT NULL,
    "deliveryKey" TEXT NOT NULL,
    "containerId" TEXT,
    "providerMediaId" TEXT,
    "permalink" TEXT,
    "dryRun" BOOLEAN NOT NULL DEFAULT true,
    "mode" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "hook" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "cta" TEXT NOT NULL,
    "caption" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "reels_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reels_organization_id_fkey" FOREIGN KEY ("organization_id")
        REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "reels_deliveryKey_key" ON "reels"("deliveryKey");
CREATE INDEX "reels_organization_id_status_idx" ON "reels"("organization_id", "status");
CREATE INDEX "reels_status_scheduledAt_idx" ON "reels"("status", "scheduledAt");
