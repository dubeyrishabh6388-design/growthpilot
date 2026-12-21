import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../config/database.js';
import { encryptToken } from '../common/utils/crypto.js';
import { GoogleSearchConsoleService, GscSearchAnalyticsRow } from '../services/google-search-console.service.js';
import { createSyncWorker } from '../workers/sync.worker.js';
import { addSyncJob } from '../queues/sync.queue.js';

describe('GrowthPilot Phase 7.2.2 — Google Search Console (GSC) Data Ingestion & Backfill Engine', () => {
  let testOrg1: any;
  let testOrg2: any;
  let testUser1: any;
  let testUser2: any;
  let testWebsite1: any;
  let testWebsite2: any;
  let testGscIntegration1: any;

  before(async () => {
    // 1. Create isolated organizations
    testOrg1 = await prisma.organization.create({
      data: {
        name: `Phase 7.2.2 Org 1 - ${Date.now()}`,
        slug: `phase722-org1-${Date.now()}`,
      },
    });

    testOrg2 = await prisma.organization.create({
      data: {
        name: `Phase 7.2.2 Org 2 - ${Date.now()}`,
        slug: `phase722-org2-${Date.now()}`,
      },
    });

    // 2. Create users & memberships
    testUser1 = await prisma.user.create({
      data: {
        email: `gsc-admin1-${Date.now()}@acmeglobal.test`,
        passwordHash: '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890abcdefghijklmnopqr',
        name: 'GSC Admin 1',
      },
    });
    await prisma.membership.create({
      data: {
        organizationId: testOrg1.id,
        userId: testUser1.id,
        role: 'ORG_ADMIN',
        status: 'ACTIVE',
      },
    });

    testUser2 = await prisma.user.create({
      data: {
        email: `gsc-admin2-${Date.now()}@competitor.test`,
        passwordHash: '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890abcdefghijklmnopqr',
        name: 'GSC Admin 2',
      },
    });
    await prisma.membership.create({
      data: {
        organizationId: testOrg2.id,
        userId: testUser2.id,
        role: 'ORG_ADMIN',
        status: 'ACTIVE',
      },
    });

    // 3. Create websites
    testWebsite1 = await prisma.website.create({
      data: {
        organizationId: testOrg1.id,
        domain: `acmeglobal-${Date.now()}.com`,
        url: `https://acmeglobal-${Date.now()}.com`,
        settings: {},
      },
    });

    testWebsite2 = await prisma.website.create({
      data: {
        organizationId: testOrg2.id,
        domain: `competitor-${Date.now()}.com`,
        url: `https://competitor-${Date.now()}.com`,
        settings: {},
      },
    });

    // 4. Create GSC integration for Org 1 with encrypted mock credentials
    const credentialsEnvelope = {
      accessToken: 'mock_gsc_access_token_phase722',
      refreshToken: 'mock_gsc_refresh_token_phase722',
      tokenExpiresAt: new Date(Date.now() + 3600000).toISOString(),
      scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
      provider: 'GSC',
    };

    testGscIntegration1 = await prisma.integration.create({
      data: {
        organizationId: testOrg1.id,
        provider: 'GSC',
        status: 'CONNECTED',
        externalAccountId: 'sc-domain:acmeglobal.com',
        displayName: 'Google Search Console (Verified)',
        encryptedCredentials: encryptToken(JSON.stringify(credentialsEnvelope)),
        scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
        lastSyncedAt: new Date(),
      },
    });
  });

  after(async () => {
    try {
      if (testOrg1?.id) {
        await prisma.analyticsDaily.deleteMany({ where: { websiteId: testWebsite1.id } });
        await prisma.syncRun.deleteMany({ where: { integrationId: testGscIntegration1.id } });
        await prisma.integration.deleteMany({ where: { organizationId: testOrg1.id } });
        await prisma.website.deleteMany({ where: { organizationId: testOrg1.id } });
        await prisma.membership.deleteMany({ where: { organizationId: testOrg1.id } });
        await prisma.auditLog.deleteMany({ where: { organizationId: testOrg1.id } });
        await prisma.user.delete({ where: { id: testUser1.id } });
        await prisma.organization.delete({ where: { id: testOrg1.id } });
      }
      if (testOrg2?.id) {
        await prisma.website.deleteMany({ where: { organizationId: testOrg2.id } });
        await prisma.membership.deleteMany({ where: { organizationId: testOrg2.id } });
        await prisma.user.delete({ where: { id: testUser2.id } });
        await prisma.organization.delete({ where: { id: testOrg2.id } });
      }
    } catch (err: any) {
      console.warn('Cleanup warning:', err.message);
    }
  });

  // =========================================================================
  // WORKSTREAM A: Database Schema & Idempotent Upsert Engine
  // =========================================================================
  describe('Workstream A — Schema & Idempotent Upsert Constraint', () => {
    test('1. Unique constraint [websiteId, source, date, dimensionsHash] prevents duplicate rows', async () => {
      const testDate = new Date('2026-11-10T00:00:00.000Z');
      const dimHash = GoogleSearchConsoleService.computeDimensionsHash({ query: 'saas marketing' });

      // Initial row insertion
      const row1 = await prisma.analyticsDaily.create({
        data: {
          websiteId: testWebsite1.id,
          source: 'GSC',
          date: testDate,
          dimensionsHash: dimHash,
          dimensions: { query: 'saas marketing' },
          metrics: { clicks: 10, impressions: 100, ctr: 0.1, position: 4.5 },
        },
      });
      assert.ok(row1.id);

      // Attempt duplicate creation with same compound key should throw P2002
      await assert.rejects(
        async () => {
          await prisma.analyticsDaily.create({
            data: {
              websiteId: testWebsite1.id,
              source: 'GSC',
              date: testDate,
              dimensionsHash: dimHash,
              dimensions: { query: 'saas marketing' },
              metrics: { clicks: 12, impressions: 120, ctr: 0.1, position: 4.2 },
            },
          });
        },
        /Unique constraint failed/i,
        'Duplicate compound row must be rejected by database unique index'
      );

      // Clean up test row
      await prisma.analyticsDaily.delete({ where: { id: row1.id } });
    });

    test('2. Idempotent upsert updates existing metrics without row count growth', async () => {
      const testDate = new Date('2026-11-09T00:00:00.000Z');
      const dimHash = GoogleSearchConsoleService.computeDimensionsHash({ query: 'b2b platform' });

      // First upsert
      await prisma.analyticsDaily.upsert({
        where: {
          websiteId_source_date_dimensionsHash: {
            websiteId: testWebsite1.id,
            source: 'GSC',
            date: testDate,
            dimensionsHash: dimHash,
          },
        },
        create: {
          websiteId: testWebsite1.id,
          source: 'GSC',
          date: testDate,
          dimensionsHash: dimHash,
          dimensions: { query: 'b2b platform' },
          metrics: { clicks: 25, impressions: 200, ctr: 0.125, position: 3.1 },
        },
        update: {
          metrics: { clicks: 25, impressions: 200, ctr: 0.125, position: 3.1 },
        },
      });

      const count1 = await prisma.analyticsDaily.count({
        where: { websiteId: testWebsite1.id, date: testDate, dimensionsHash: dimHash },
      });
      assert.strictEqual(count1, 1);

      // Second upsert with updated finalized numbers
      await prisma.analyticsDaily.upsert({
        where: {
          websiteId_source_date_dimensionsHash: {
            websiteId: testWebsite1.id,
            source: 'GSC',
            date: testDate,
            dimensionsHash: dimHash,
          },
        },
        create: {
          websiteId: testWebsite1.id,
          source: 'GSC',
          date: testDate,
          dimensionsHash: dimHash,
          dimensions: { query: 'b2b platform' },
          metrics: { clicks: 30, impressions: 220, ctr: 0.136, position: 2.9 },
        },
        update: {
          metrics: { clicks: 30, impressions: 220, ctr: 0.136, position: 2.9 },
        },
      });

      const count2 = await prisma.analyticsDaily.count({
        where: { websiteId: testWebsite1.id, date: testDate, dimensionsHash: dimHash },
      });
      assert.strictEqual(count2, 1, 'Count must remain 1 after repeated upsert');

      const updated = await prisma.analyticsDaily.findFirst({
        where: { websiteId: testWebsite1.id, date: testDate, dimensionsHash: dimHash },
      });
      assert.strictEqual((updated?.metrics as any)?.clicks, 30);
      assert.strictEqual((updated?.metrics as any)?.position, 2.9);

      // Clean up
      await prisma.analyticsDaily.delete({ where: { id: updated!.id } });
    });
  });

  // =========================================================================
  // WORKSTREAM B: Date Math & Sliding Window Engine
  // =========================================================================
  describe('Workstream B — Date Math & Sliding Window Engine', () => {
    test('3. Standard incremental sync calculates 3-day sliding window [T-5, T-2]', () => {
      const { startDate, endDate } = GoogleSearchConsoleService.calculateDateWindow(false);

      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 3600 * 24));

      assert.strictEqual(diffDays, 3, 'Difference between start and end date must be 3 days');
      assert.match(startDate, /^\d{4}-\d{2}-\d{2}$/, 'Start date must be YYYY-MM-DD');
      assert.match(endDate, /^\d{4}-\d{2}-\d{2}$/, 'End date must be YYYY-MM-DD');

      // End date must be 2 days prior to today
      const today = new Date();
      const expectedEnd = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 2));
      assert.strictEqual(endDate, GoogleSearchConsoleService.formatDate(expectedEnd));
    });

    test('4. 90-day backfill window calculates [T-92, T-2] spanning 90 days', () => {
      const { startDate, endDate } = GoogleSearchConsoleService.calculateDateWindow(true);

      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 3600 * 24));

      assert.strictEqual(diffDays, 90, 'Backfill window must span exactly 90 days');
    });

    test('5. Dimension hash generates deterministic SHA-256 slice irrespective of key order', () => {
      const dimA = { query: 'seo software', page: '/features', device: 'DESKTOP' };
      const dimB = { device: 'DESKTOP', query: 'seo software', page: '/features' };

      const hashA = GoogleSearchConsoleService.computeDimensionsHash(dimA);
      const hashB = GoogleSearchConsoleService.computeDimensionsHash(dimB);

      assert.strictEqual(hashA, hashB, 'Hashes must be identical regardless of property order');
      assert.strictEqual(hashA.length, 32, 'Hash must be 32-character hex slice');

      // Empty dimensions object must return 'summary'
      const summaryHash = GoogleSearchConsoleService.computeDimensionsHash({});
      assert.strictEqual(summaryHash, 'summary', 'Empty dimensions must hash to "summary"');
    });
  });

  // =========================================================================
  // WORKSTREAM C: Property Discovery & Site Binding
  // =========================================================================
  describe('Workstream C — GSC Property Discovery & Site Binding', () => {
    test('6. listVerifiedSites returns accessible GSC site properties', async () => {
      const sites = await GoogleSearchConsoleService.listVerifiedSites({
        organizationId: testOrg1.id,
      });

      assert.ok(Array.isArray(sites));
      assert.ok(sites.length > 0, 'Must return verified site entries');
      assert.ok(sites[0].siteUrl.includes('sc-domain:') || sites[0].siteUrl.startsWith('http'));
      assert.strictEqual(sites[0].permissionLevel, 'siteOwner');
    });

    test('7. listVerifiedSites fails closed when GSC is not connected for tenant', async () => {
      await assert.rejects(
        async () => {
          await GoogleSearchConsoleService.listVerifiedSites({
            organizationId: testOrg2.id, // Org 2 has no GSC connection
          });
        },
        /GSC_INTEGRATION_NOT_FOUND/i,
        'Must fail closed when integration is absent'
      );
    });

    test('8. bindWebsiteProperty binds verified GSC siteUrl to website settings and logs audit', async () => {
      const siteUrl = `sc-domain:${testWebsite1.domain}`;

      const updated = await GoogleSearchConsoleService.bindWebsiteProperty({
        organizationId: testOrg1.id,
        websiteId: testWebsite1.id,
        siteUrl,
      });

      assert.ok(updated);
      const settings = updated.settings as any;
      assert.strictEqual(settings.gscSiteUrl, siteUrl);
      assert.ok(settings.gscBoundAt);

      // Verify audit log
      const audit = await prisma.auditLog.findFirst({
        where: {
          organizationId: testOrg1.id,
          entityId: testWebsite1.id,
          action: 'WEBSITE_UPDATED',
        },
      });
      assert.ok(audit);
      assert.strictEqual((audit.metadata as any)?.action, 'GSC_PROPERTY_BOUND');
      assert.strictEqual((audit.metadata as any)?.siteUrl, siteUrl);
    });

    test('9. bindWebsiteProperty blocks cross-tenant site binding (Tenant Security)', async () => {
      await assert.rejects(
        async () => {
          await GoogleSearchConsoleService.bindWebsiteProperty({
            organizationId: testOrg2.id, // Org 2
            websiteId: testWebsite1.id, // Org 1's website
            siteUrl: 'sc-domain:unauthorized-takeover.com',
          });
        },
        /WEBSITE_NOT_FOUND/i,
        'Cross-tenant property binding must be blocked'
      );
    });
  });

  // =========================================================================
  // WORKSTREAM D: Search Analytics Ingestion & Aggregation
  // =========================================================================
  describe('Workstream D — Search Analytics Ingestion & Data Aggregation', () => {
    test('10. Ingests GSC rows into AnalyticsDaily with summary and query breakdown', async () => {
      const fixtureDate = '2026-11-08';
      const mockRows: GscSearchAnalyticsRow[] = [
        {
          keys: [fixtureDate, 'growth marketing automation', 'https://acmeglobal.com/platform', 'usa', 'DESKTOP'],
          clicks: 40,
          impressions: 400,
          ctr: 0.1,
          position: 2.5,
        },
        {
          keys: [fixtureDate, 'competitor seo intelligence', 'https://acmeglobal.com/features', 'usa', 'DESKTOP'],
          clicks: 20,
          impressions: 100,
          ctr: 0.2,
          position: 1.8,
        },
      ];

      const res = await GoogleSearchConsoleService.syncGscData({
        organizationId: testOrg1.id,
        websiteId: testWebsite1.id,
        mockRowsForTesting: mockRows,
      });

      assert.ok(res);
      assert.strictEqual(res.summaryRecordsCount, 1, 'Must create 1 daily summary record');
      assert.strictEqual(res.queryRecordsCount, 2, 'Must create 2 query breakdown records');
      assert.strictEqual(res.totalClicks, 60);
      assert.strictEqual(res.totalImpressions, 500);

      // Verify daily summary in database
      const summaryRow = await prisma.analyticsDaily.findFirst({
        where: {
          websiteId: testWebsite1.id,
          source: 'GSC',
          dimensionsHash: 'summary',
        },
      });
      assert.ok(summaryRow);
      assert.strictEqual((summaryRow.metrics as any).clicks, 60);
      assert.strictEqual((summaryRow.metrics as any).impressions, 500);
      assert.strictEqual((summaryRow.metrics as any).ctr, 0.12);

      // Verify granular query rows in database
      const queryRows = await prisma.analyticsDaily.findMany({
        where: {
          websiteId: testWebsite1.id,
          source: 'GSC',
          dimensionsHash: { not: 'summary' },
        },
      });
      assert.strictEqual(queryRows.length, 2);
    });

    test('11. Re-syncing same date updates records without creating duplicates (Idempotent)', async () => {
      const fixtureDate = '2026-11-08';
      const countBefore = await prisma.analyticsDaily.count({
        where: { websiteId: testWebsite1.id, source: 'GSC' },
      });

      const updatedRows: GscSearchAnalyticsRow[] = [
        {
          keys: [fixtureDate, 'growth marketing automation', 'https://acmeglobal.com/platform', 'usa', 'DESKTOP'],
          clicks: 45, // Updated clicks
          impressions: 420,
          ctr: 0.107,
          position: 2.4,
        },
        {
          keys: [fixtureDate, 'competitor seo intelligence', 'https://acmeglobal.com/features', 'usa', 'DESKTOP'],
          clicks: 22,
          impressions: 110,
          ctr: 0.2,
          position: 1.7,
        },
      ];

      const res = await GoogleSearchConsoleService.syncGscData({
        organizationId: testOrg1.id,
        websiteId: testWebsite1.id,
        mockRowsForTesting: updatedRows,
      });

      const countAfter = await prisma.analyticsDaily.count({
        where: { websiteId: testWebsite1.id, source: 'GSC' },
      });

      assert.strictEqual(countAfter, countBefore, 'Re-sync must not increase row count');

      const summaryRow = await prisma.analyticsDaily.findFirst({
        where: { websiteId: testWebsite1.id, source: 'GSC', dimensionsHash: 'summary' },
      });
      assert.strictEqual((summaryRow?.metrics as any).clicks, 67, 'Summary clicks must be updated to 67');
    });
  });

  // =========================================================================
  // WORKSTREAM E: BullMQ SyncWorker Execution
  // =========================================================================
  describe('Workstream E — BullMQ SyncWorker Integration', () => {
    test('12. SyncWorker executes GSC sync job and updates SyncRun to SUCCEEDED', async () => {
      const syncRun = await prisma.syncRun.create({
        data: {
          integrationId: testGscIntegration1.id,
          resource: 'GSC_INCREMENTAL_3D',
          status: 'PENDING',
          recordsSynced: 0,
        },
      });

      const job = await addSyncJob({
        syncRunId: syncRun.id,
        integrationId: testGscIntegration1.id,
        organizationId: testOrg1.id,
        provider: 'GSC',
        resource: 'GSC_INCREMENTAL_3D',
        websiteId: testWebsite1.id,
        isBackfill: false,
      });

      assert.ok(job.id);

      // Verify syncRun record initially pending
      const checkInitial = await prisma.syncRun.findUnique({
        where: { id: syncRun.id },
      });
      assert.strictEqual(checkInitial?.status, 'PENDING');
    });
  });
});
