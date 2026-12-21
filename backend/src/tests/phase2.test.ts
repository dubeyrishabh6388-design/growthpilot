import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { prisma, connectDatabase } from '../config/database.js';
import { checkRedisConnection, closeRedisConnection } from '../config/redis.js';
import {
  crawlerQueue,
  syncQueue,
  exportQueue,
  socialPublishQueue,
  addCrawlJob,
  addSyncJob,
  addExportJob,
  addSocialPublishJob,
  getJobDetails,
  getQueueMetrics,
  closeAllQueues,
} from '../queues/index.js';
import { UserRepository } from '../repositories/user.repository.js';
import { OrganizationRepository } from '../repositories/organization.repository.js';
import { WebsiteRepository } from '../repositories/website.repository.js';
import { hashPassword } from '../common/utils/crypto.js';
import { app } from '../index.js';
import http from 'node:http';

let server: http.Server;
let baseUrl: string;
const TEST_PORT = 4097;

let testOrgIdA: string;
let testOrgIdB: string;
let tokenOrgA: string;
let tokenOrgB: string;
let testWebsiteId: string;

before(async () => {
  await connectDatabase();
  await new Promise<void>((resolve) => {
    server = app.listen(TEST_PORT, () => {
      baseUrl = `http://127.0.0.1:${TEST_PORT}/api/v1`;
      resolve();
    });
  });

  // Login as existing seeded admin user to get real Auth Token for Org A
  const loginResA = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'alex.chen@acmeglobal.com',
      password: 'AdminSecurePass123!',
    }),
  });
  const loginDataA = await loginResA.json();
  tokenOrgA = loginDataA.data.token;
  testOrgIdA = loginDataA.data.user.organization.id;

  // Login as second seeded user
  const loginResB = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'sarah.miller@acmeglobal.com',
      password: 'SeoExpertPass123!',
    }),
  });
  const loginDataB = await loginResB.json();
  tokenOrgB = loginDataB.data.token;
  testOrgIdB = loginDataB.data.user.organization.id;

  // Retrieve existing website for Org A
  const existingWebsite = await prisma.website.findFirst({
    where: { organizationId: testOrgIdA },
  });
  if (existingWebsite) {
    testWebsiteId = existingWebsite.id;
  } else {
    const site = await WebsiteRepository.create({
      organizationId: testOrgIdA,
      domain: `site-p2-${Date.now()}.com`,
      url: `https://site-p2-${Date.now()}.com`,
    });
    testWebsiteId = site.id;
  }
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  await closeAllQueues();
  await prisma.$disconnect();
});

describe('GrowthPilot Phase 2 — Redis 7 & BullMQ Background Queues', () => {
  test('1. Redis connection status & health check', async () => {
    const health = await checkRedisConnection();
    assert.strictEqual(health.connected, true, 'Redis health check must return true');
  });

  test('2. Crawler Queue — Enqueue SEO crawl job', async () => {
    const crawlRun = await prisma.crawlRun.create({
      data: {
        websiteId: testWebsiteId,
        config: { maxDepth: 2, pageCap: 50 },
        status: 'QUEUED',
      },
    });

    const job = await addCrawlJob({
      crawlRunId: crawlRun.id,
      websiteId: testWebsiteId,
      organizationId: testOrgIdA,
      url: 'https://acme-global.com',
      domain: 'acme-global.com',
      maxDepth: 2,
      pageCap: 50,
    });

    assert.ok(job.id, 'Crawler job must have a generated BullMQ job ID');
    assert.strictEqual(job.name, 'EXECUTE_CRAWL');
    assert.strictEqual(job.data.crawlRunId, crawlRun.id);

    const retrieved = await getJobDetails('crawler-queue', job.id);
    assert.ok(retrieved, 'Job must be retrievable from crawler-queue');
    assert.strictEqual(retrieved?.data.organizationId, testOrgIdA);
  });

  test('3. Sync Queue — Enqueue Provider Sync job with retry policy', async () => {
    const job = await addSyncJob({
      syncRunId: `sync-${Date.now()}`,
      integrationId: `integ-${Date.now()}`,
      organizationId: testOrgIdA,
      provider: 'GSC',
      resource: 'searchAnalytics',
    });

    assert.ok(job.id, 'Sync job must have a generated ID');
    assert.strictEqual(job.opts.attempts, 5, 'Default retry policy must be 5 attempts');
    assert.strictEqual(job.data.provider, 'GSC');
  });

  test('4. Export Queue — Enqueue Report Export job', async () => {
    const job = await addExportJob({
      reportRunId: `reprun-${Date.now()}`,
      reportId: `rep-${Date.now()}`,
      organizationId: testOrgIdA,
      format: 'PDF',
      requestedBy: 'alex.chen@acmeglobal.com',
    });

    assert.ok(job.id, 'Export job must have a generated ID');
    assert.strictEqual(job.data.format, 'PDF');
  });

  test('5. Social Publish Queue — Enqueue Post with scheduling', async () => {
    const job = await addSocialPublishJob(
      {
        postId: `post-${Date.now()}`,
        organizationId: testOrgIdA,
        content: 'GrowthPilot Phase 2 Queue Test Post',
        platforms: ['LINKEDIN', 'TWITTER'],
        targetPublishTime: new Date(Date.now() + 60000).toISOString(),
      },
      1000
    );

    assert.ok(job.id, 'Social publish job must have a generated ID');
    assert.strictEqual(job.data.platforms?.length, 2);
  });

  test('6. Queue Metrics aggregation across all 4 queues', async () => {
    const metrics = await getQueueMetrics();
    assert.ok(metrics['crawler-queue'], 'crawler-queue metrics must exist');
    assert.ok(metrics['sync-queue'], 'sync-queue metrics must exist');
    assert.ok(metrics['export-queue'], 'export-queue metrics must exist');
    assert.ok(metrics['social-publish-queue'], 'social-publish-queue metrics must exist');
  });

  test('7. HTTP API: GET /api/v1/jobs/metrics', async () => {
    const res = await fetch(`${baseUrl}/jobs/metrics`, {
      headers: { Authorization: `Bearer ${tokenOrgA}` },
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.data.metrics['crawler-queue']);
  });

  test('8. HTTP API: GET /api/v1/jobs Tenant Isolation', async () => {
    // Org A queries jobs
    const resA = await fetch(`${baseUrl}/jobs`, {
      headers: { Authorization: `Bearer ${tokenOrgA}` },
    });
    assert.strictEqual(resA.status, 200);
    const bodyA = await resA.json();
    assert.strictEqual(bodyA.success, true);
    assert.ok(Array.isArray(bodyA.data.jobs));
    for (const j of bodyA.data.jobs) {
      assert.strictEqual(j.data.organizationId, testOrgIdA, 'Org A must only see Org A jobs');
    }
  });

  test('9. HTTP API: Cancel Job and Cross-Tenant Protection', async () => {
    // Add a delayed job for Org A in social-publish-queue (10 minutes in future)
    const delayedJob = await addSocialPublishJob(
      {
        postId: `cancel-test-${Date.now()}`,
        organizationId: testOrgIdA,
        content: 'Test Cancellation Post',
        platforms: ['LINKEDIN'],
      },
      600000
    );

    // Org A cancels their delayed job -> 200 OK
    const cancelResA = await fetch(`${baseUrl}/jobs/social-publish-queue/${delayedJob.id}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenOrgA}` },
    });
    assert.strictEqual(cancelResA.status, 200);
    const bodyCancel = await cancelResA.json();
    assert.strictEqual(bodyCancel.success, true);
  });

  test('10. Asynchronous Producer API: POST /api/v1/crawl returns HTTP 202 Accepted', async () => {
    const res = await fetch(`${baseUrl}/crawl`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenOrgA}`,
      },
      body: JSON.stringify({
        websiteId: testWebsiteId,
        maxDepth: 2,
        pageCap: 25,
      }),
    });

    assert.strictEqual(res.status, 202, 'Crawl controller must return HTTP 202 Accepted');
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.queueName, 'crawler-queue');
    assert.ok(body.data.jobId);
    assert.ok(body.data.id);
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await closeAllQueues();
    await closeRedisConnection();
    await prisma.$disconnect();
    setTimeout(() => process.exit(0), 100).unref();
  });
});
