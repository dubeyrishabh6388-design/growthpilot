-- BR-010/015, FR-SOC-01, RULE-01/04/05
-- Dedicated dry-run deployment only. Install in the private growthpilot schema.
-- Mirrors REEL_ORG_ID=trycorane-vm and REEL_OWNER_ID=trycorane-vm-owner.
-- A concurrent cancellation, reschedule or BullMQ claim invalidates the predicate.
CREATE OR REPLACE FUNCTION growthpilot.run_due_simulations()
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = pg_catalog AS $body$
  UPDATE growthpilot.reels AS r
  SET status = 'SIMULATED', "updatedAt" = now() AT TIME ZONE 'UTC'
  WHERE r.organization_id = 'trycorane-vm'
    AND r."dryRun" IS TRUE AND r.target = '@trycorane'
    AND r.status = 'QUEUED' AND r."scheduledAt" <= now()
    AND r.revision = r."approvedRevision"
    AND r."containerId" IS NULL AND r."providerMediaId" IS NULL AND r.permalink IS NULL
    AND EXISTS (
      SELECT 1 FROM growthpilot.memberships m
      JOIN growthpilot.users u ON u.id = m.user_id
      JOIN growthpilot.organizations o ON o.id = m.organization_id
      WHERE m.organization_id = r.organization_id AND m.user_id = r."approvedBy"
        AND m.status = 'ACTIVE' AND u.status = 'ACTIVE' AND o.status = 'ACTIVE'
        AND m.role IN ('ORG_ADMIN','MARKETING_MANAGER','APPROVER','PLATFORM_OWNER')
        AND (r."authorId" <> m.user_id OR
          (m.role = 'ORG_ADMIN' AND m.user_id = 'trycorane-vm-owner'))
    );
$body$;
REVOKE ALL ON FUNCTION growthpilot.run_due_simulations() FROM PUBLIC;
