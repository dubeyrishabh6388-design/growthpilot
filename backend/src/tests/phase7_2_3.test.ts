import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../config/database.js';
import { encryptToken } from '../common/utils/crypto.js';
import { GoogleAnalyticsService, Ga4ReportRow } from '../services/google-analytics.service.js';
import { createSyncWorker } from '../workers/sync.worker.js';
import { addSyncJob } from '../queues/sync.queue.js';

describe('GrowthPilot Phase 7.2.3 — Google Analytics 4 (GA4) Live Ingestion & Metric Grain Engine', () => {
  let testOrg1: any;
  let testOrg2: any;
  let testUser1: any;
  let testUser2: any;
  let testWebsite1: any;
  let testWebsite2: any;
  let testGa4Integration1: any;

  before(async () => {
    // 1. Create isolated test organizations
    testOrg1 = await prisma.organization.create({
      data: {
        name: `Phase 7.2.3 Org 1 - ${Date.now()}`,
        slug: `phase723-org1-${Date.now()}`,
      },
    });

    testOrg2 = await prisma.organization.create({
      data: {
        name: `Phase 7.2.3 Org 2 - ${Date.now()}`,
        slug: `phase723-org2-${Date.now()}`,
      },
    });

    // 2. Create users & memberships
    testUser1 = await prisma.user.create({
      data: {
        email: `ga4-admin1-${Date.now()}@acmeglobal.test`,
        passwordHash: '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890abcdefghijklmnopqr',
        name: 'GA4 Admin 1',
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
        email: `ga4-admin2-${Date.now()}@competitor.test`,
        passwordHash: '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890abcdefghijklmnopqr',
        name: 'GA4 Admin 2',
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
        domain: `acmega4-${Date.now()}.com`,
        url: `https://acmega4-${Date.now()}.com`,
        settings: {},
      },
    });

    testWebsite2 = await prisma.website.create({
      data: {
        organizationId: testOrg2.id,
        domain: `competitorga4-${Date.now()}.com`,
        url: `https://competitorga4-${Date.now()}.com`,
        settings: {},
      },
    });

    // 4. Create GA4 integration for Org 1 with encrypted mock credentials
    const credentialsEnvelope = {
      accessToken: 'mock_ga4_access_token_phase723',
      refreshToken: 'mock_ga4_refresh_token_phase723',
      tokenExpiresAt: new Date(Date.now() + 3600000).toISOString(),
      scopes: ['https://www.googleapis.com/auth/analytics.readonly'],
      provider: 'GA4',
    };

    testGa4Integration1 = await prisma.integration.create({
      data: {
        organizationId: testOrg1.id,
        provider: 'GA4',
        status: 'CONNECTED',
        externalAccountId: 'ga4-prop-392018402',
        displayName: 'Google Analytics 4 (Production)',
        scopes: ['https://www.googleapis.com/auth/analytics.readonly'],
        encryptedCredentials: encryptToken(JSON.stringify(credentialsEnvelope)),
        lastSyncedAt: new Date(),
      },
    });
  });

  after(async () => {
    // Clean up test data
    try {
      if (testWebsite1) {
        await prisma.analyticsDaily.deleteMany({ where: { websiteId: testWebsite1.id } });
        await prisma.website.delete({ where: { id: testWebsite1.id } }).catch(() => {});
      }
      if (testWebsite2) {
        await prisma.analyticsDaily.deleteMany({ where: { websiteId: testWebsite2.id } });
        await prisma.website.delete({ where: { id: testWebsite2.id } }).catch(() => {});
      }
      if (testGa4Integration1) {
        await prisma.syncRun.deleteMany({ where: { integrationId: testGa4Integration1.id } });
        await prisma.integration.delete({ where: { id: testGa4Integration1.id } }).catch(() => {});
      }
      if (testOrg1) {
        await prisma.auditLog.deleteMany({ where: { organizationId: testOrg1.id } });
        await prisma.membership.deleteMany({ where: { organizationId: testOrg1.id } });
        await prisma.organization.delete({ where: { id: testOrg1.id } }).catch(() => {});
      }
      if (testOrg2) {
        await prisma.auditLog.deleteMany({ where: { organizationId: testOrg2.id } });
        await prisma.membership.deleteMany({ where: { organizationId: testOrg2.id } });
        await prisma.organization.delete({ where: { id: testOrg2.id } }).catch(() => {});
      }
      if (testUser1) {
        await prisma.user.delete({ where: { id: testUser1.id } }).catch(() => {});
      }
      if (testUser2) {
        await prisma.user.delete({ where: { id: testUser2.id } }).catch(() => {});
      }
    } catch (cleanupErr) {
      console.warn('Cleanup error:', cleanupErr);
    }
  });

  // TEST 1: Schema unique constraint check for GA4 source
  test('Test 1: Schema Integrity - AnalyticsDaily unique constraint supports GA4 idempotency', async () => {
    const testDate = new Date('2026-11-10T00:00:00.000Z');
    const row1 = await prisma.analyticsDaily.create({
      data: {
        websiteId: testWebsite1.id,
        source: 'GA4',
        date: testDate,
        dimensions: { channel: 'Organic Search' },
        dimensionsHash: 'test_hash_unique_ga4',
        metrics: { sessions: 150, users: 120 },
      },
    });

    assert.ok(row1.id);
    assert.strictEqual(row1.source, 'GA4');
    assert.strictEqual(row1.dimensionsHash, 'test_hash_unique_ga4');

    // Attempting duplicate create should throw unique constraint violation
    await assert.rejects(
      async () => {
        await prisma.analyticsDaily.create({
          data: {
            websiteId: testWebsite1.id,
            source: 'GA4',
            date: testDate,
            dimensions: { channel: 'Organic Search' },
            dimensionsHash: 'test_hash_unique_ga4',
            metrics: { sessions: 999 },
          },
        });
      },
      (err: any) => err.code === 'P2002' // Prisma unique constraint violation code
    );

    // Clean up test row
    await prisma.analyticsDaily.delete({ where: { id: row1.id } });
  });

  // TEST 2: Dimension Hashing
  test('Test 2: Dimension Hashing - GA4 computeDimensionsHash generates consistent 32-char hex & summary key', () => {
    const emptyHash = GoogleAnalyticsService.computeDimensionsHash({});
    assert.strictEqual(emptyHash, 'summary');

    const dimA = { channel: 'Organic Search', page: '/pricing', country: 'US', device: 'desktop' };
    const dimB = { device: 'desktop', country: 'US', page: '/pricing', channel: 'Organic Search' };

    const hashA = GoogleAnalyticsService.computeDimensionsHash(dimA);
    const hashB = GoogleAnalyticsService.computeDimensionsHash(dimB);

    assert.strictEqual(hashA.length, 32);
    assert.strictEqual(hashA, hashB, 'Hashes must be identical regardless of property insertion order');

    const dimC = { channel: 'Paid Search', page: '/pricing', country: 'US', device: 'desktop' };
    const hashC = GoogleAnalyticsService.computeDimensionsHash(dimC);
    assert.notStrictEqual(hashA, hashC, 'Different dimension values must yield distinct hashes');
  });

  // TEST 3: Date Window Logic
  test('Test 3: Date Window Logic - GA4 calculateDateWindow correctly computes [T-3, T-1] sliding window and [T-90, T-1] backfill', () => {
    const slidingWindow = GoogleAnalyticsService.calculateDateWindow(false);
    assert.ok(slidingWindow.startDate);
    assert.ok(slidingWindow.endDate);

    const startSliding = new Date(slidingWindow.startDate);
    const endSliding = new Date(slidingWindow.endDate);
    const slidingDiffDays = Math.round((endSliding.getTime() - startSliding.getTime()) / (1000 * 60 * 60 * 24));
    assert.strictEqual(slidingDiffDays, 2, '3-day sliding window from T-3 to T-1 span');

    const backfillWindow = GoogleAnalyticsService.calculateDateWindow(true);
    const startBackfill = new Date(backfillWindow.startDate);
    const endBackfill = new Date(backfillWindow.endDate);
    const backfillDiffDays = Math.round((endBackfill.getTime() - startBackfill.getTime()) / (1000 * 60 * 60 * 24));
    assert.strictEqual(backfillDiffDays, 89, '90-day backfill window from T-90 to T-1 span');
  });

  // TEST 4: Property Discovery
  test('Test 4: Property Discovery - listProperties returns verified GA4 properties', async () => {
    const properties = await GoogleAnalyticsService.listProperties({
      organizationId: testOrg1.id,
      mockPropertiesForTesting: [
        {
          propertyId: '392018402',
          displayName: 'Acme Global Web (GA4)',
          accountName: 'Acme Corporate Analytics',
          propertyType: 'PROPERTY_TYPE_ORDINARY',
        },
        {
          propertyId: '392018403',
          displayName: 'Acme Mobile App (GA4)',
          accountName: 'Acme Corporate Analytics',
          propertyType: 'PROPERTY_TYPE_ORDINARY',
        },
      ],
    });

    assert.strictEqual(properties.length, 2);
    assert.strictEqual(properties[0].propertyId, '392018402');
    assert.strictEqual(properties[0].displayName, 'Acme Global Web (GA4)');
    assert.strictEqual(properties[0].accountName, 'Acme Corporate Analytics');
  });

  // TEST 5: Property Binding
  test('Test 5: Property Binding - bindWebsiteProperty binds GA4 property to Website settings with audit logging', async () => {
    const updated = await GoogleAnalyticsService.bindWebsiteProperty({
      organizationId: testOrg1.id,
      websiteId: testWebsite1.id,
      propertyId: '392018402',
      propertyName: 'Acme Global Web (GA4)',
    });

    const settings = updated.settings as any;
    assert.strictEqual(settings.ga4PropertyId, '392018402');
    assert.strictEqual(settings.ga4PropertyName, 'Acme Global Web (GA4)');
    assert.ok(settings.ga4BoundAt);

    // Verify audit log entry
    const auditLogs = await prisma.auditLog.findMany({
      where: {
        organizationId: testOrg1.id,
        entityType: 'WEBSITE',
        entityId: testWebsite1.id,
      },
    });
    assert.ok(auditLogs.length > 0);
  });

  // TEST 6: Tenant Isolation
  test('Test 6: Tenant Isolation - bindWebsiteProperty rejects attempts to bind across organization boundary', async () => {
    await assert.rejects(
      async () => {
        // Attempting to bind testWebsite2 (owned by Org 2) using Org 1 credentials
        await GoogleAnalyticsService.bindWebsiteProperty({
          organizationId: testOrg1.id,
          websiteId: testWebsite2.id,
          propertyId: '392018402',
          propertyName: 'Hijack Attempt',
        });
      },
      (err: any) => err.message.includes('WEBSITE_NOT_FOUND')
    );
  });

  // TEST 7: Query Engine Date Parsing
  test('Test 7: Query Engine - parseGa4Date normalizes GA4 raw YYYYMMDD date strings', () => {
    assert.strictEqual(GoogleAnalyticsService.parseGa4Date('20261110'), '2026-11-10');
    assert.strictEqual(GoogleAnalyticsService.parseGa4Date('2026-11-10'), '2026-11-10');
    assert.strictEqual(GoogleAnalyticsService.parseGa4Date('20250105'), '2025-01-05');
  });

  // TEST 8: Data Ingestion & Upsert
  test('Test 8: Data Ingestion & Upsert - syncGa4Data ingests GA4 metrics into AnalyticsDaily with summary and breakdown rows', async () => {
    const mockRows: Ga4ReportRow[] = [
      {
        date: '2026-11-10',
        channel: 'Organic Search',
        pagePath: '/pricing',
        country: 'United States',
        deviceCategory: 'desktop',
        sessions: 250,
        totalUsers: 210,
        engagedSessions: 180,
        bounceRate: 0.28,
        screenPageViews: 520,
        conversions: 15,
        revenue: 120.50,
      },
      {
        date: '2026-11-10',
        channel: 'Paid Search',
        pagePath: '/features',
        country: 'United Kingdom',
        deviceCategory: 'mobile',
        sessions: 150,
        totalUsers: 130,
        engagedSessions: 100,
        bounceRate: 0.33,
        screenPageViews: 310,
        conversions: 8,
        revenue: 250.00,
      },
      {
        date: '2026-11-11',
        channel: 'Direct',
        pagePath: '/',
        country: 'United States',
        deviceCategory: 'desktop',
        sessions: 400,
        totalUsers: 320,
        engagedSessions: 290,
        bounceRate: 0.25,
        screenPageViews: 850,
        conversions: 22,
        revenue: 0,
      },
    ];

    const result = await GoogleAnalyticsService.syncGa4Data({
      organizationId: testOrg1.id,
      websiteId: testWebsite1.id,
      startDate: '2026-11-10',
      endDate: '2026-11-11',
      mockRowsForTesting: mockRows,
    });

    assert.strictEqual(result.websiteId, testWebsite1.id);
    assert.strictEqual(result.propertyId, '392018402');
    assert.strictEqual(result.summaryRecordsCount, 2, 'Two distinct dates: 2026-11-10 and 2026-11-11');
    assert.strictEqual(result.breakdownRecordsCount, 3, 'Three granular breakdown rows');
    assert.strictEqual(result.totalSessions, 800, 'Sum of all sessions (250 + 150 + 400)');
    assert.strictEqual(result.totalPageViews, 1680, 'Sum of pageviews (520 + 310 + 850)');
    assert.strictEqual(result.totalConversions, 45, 'Sum of conversions (15 + 8 + 22)');

    // Verify database rows exist
    const dbSummaries = await prisma.analyticsDaily.findMany({
      where: {
        websiteId: testWebsite1.id,
        source: 'GA4',
        dimensionsHash: 'summary',
      },
      orderBy: { date: 'asc' },
    });

    assert.strictEqual(dbSummaries.length, 2);
    const day1Metrics = dbSummaries[0].metrics as any;
    assert.strictEqual(day1Metrics.sessions, 400); // 250 + 150
    assert.strictEqual(day1Metrics.conversions, 23); // 15 + 8
    assert.strictEqual(day1Metrics.revenue, 370.50); // 120.50 + 250.00
  });

  // TEST 9: Idempotency Verification
  test('Test 9: Idempotency - repeated syncGa4Data updates existing records without duplicate key errors', async () => {
    const updatedRows: Ga4ReportRow[] = [
      {
        date: '2026-11-10',
        channel: 'Organic Search',
        pagePath: '/pricing',
        country: 'United States',
        deviceCategory: 'desktop',
        sessions: 300, // Updated from 250
        totalUsers: 250,
        engagedSessions: 220,
        bounceRate: 0.25,
        screenPageViews: 600,
        conversions: 18,
        revenue: 150.00,
      },
    ];

    const result = await GoogleAnalyticsService.syncGa4Data({
      organizationId: testOrg1.id,
      websiteId: testWebsite1.id,
      startDate: '2026-11-10',
      endDate: '2026-11-10',
      mockRowsForTesting: updatedRows,
    });

    assert.ok(result.recordsUpserted >= 2);

    const summaries = await prisma.analyticsDaily.findMany({
      where: {
        websiteId: testWebsite1.id,
        source: 'GA4',
        date: new Date('2026-11-10T00:00:00.000Z'),
        dimensionsHash: 'summary',
      },
    });

    assert.strictEqual(summaries.length, 1, 'Only one root summary record must exist for the date');
    const metrics = summaries[0].metrics as any;
    assert.strictEqual(metrics.sessions, 300, 'Metrics must reflect updated upsert value');
  });

  // TEST 10: Missing Property Error Handling
  test('Test 10: Error Handling - syncGa4Data rejects sync when website has no GA4 property bound', async () => {
    // Unbind property
    await prisma.website.update({
      where: { id: testWebsite1.id },
      data: { settings: {} },
    });

    await assert.rejects(
      async () => {
        await GoogleAnalyticsService.syncGa4Data({
          organizationId: testOrg1.id,
          websiteId: testWebsite1.id,
        });
      },
      (err: any) => err.message.includes('GA4_PROPERTY_NOT_BOUND')
    );

    // Re-bind property for subsequent tests
    await GoogleAnalyticsService.bindWebsiteProperty({
      organizationId: testOrg1.id,
      websiteId: testWebsite1.id,
      propertyId: '392018402',
      propertyName: 'Acme Global Web (GA4)',
    });
  });

  // TEST 11: Missing Integration Error Handling
  test('Test 11: Error Handling - syncGa4Data rejects sync when GA4 integration does not exist for organization', async () => {
    await assert.rejects(
      async () => {
        await GoogleAnalyticsService.syncGa4Data({
          organizationId: testOrg2.id, // Org 2 has no GA4 integration
          websiteId: testWebsite2.id,
        });
      },
      (err: any) => err.message.includes('GA4_INTEGRATION_NOT_FOUND')
    );
  });

  // TEST 12: BullMQ SyncWorker Execution
  test('Test 12: BullMQ SyncWorker - processes GA4 sync job and executes GoogleAnalyticsService ingestion', async () => {
    const syncRun = await prisma.syncRun.create({
      data: {
        integrationId: testGa4Integration1.id,
        resource: 'GA4_INCREMENTAL_3D',
        status: 'PENDING',
        recordsSynced: 0,
        startedAt: new Date(),
      },
    });

    const worker = createSyncWorker();

    try {
      const job = await addSyncJob({
        syncRunId: syncRun.id,
        integrationId: testGa4Integration1.id,
        organizationId: testOrg1.id,
        provider: 'GA4',
        resource: 'GA4_INCREMENTAL_3D',
        websiteId: testWebsite1.id,
      });

      assert.ok(job.id);

      // Wait for BullMQ worker to process job
      const completed = await job.waitUntilFinished(worker.opts.connection as any, 10000);
      assert.strictEqual(completed.status, 'COMPLETED');
      assert.strictEqual(completed.syncRunId, syncRun.id);

      const updatedSyncRun = await prisma.syncRun.findUnique({
        where: { id: syncRun.id },
      });
      assert.strictEqual(updatedSyncRun?.status, 'COMPLETED');
      assert.ok((updatedSyncRun?.recordsSynced ?? 0) >= 0);
    } finally {
      await worker.close();
    }
  });
});
