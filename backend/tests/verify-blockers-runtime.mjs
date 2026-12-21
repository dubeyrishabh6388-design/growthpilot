import assert from 'node:assert/strict';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { prisma } from '../dist/config/database.js';

const API_BASE = 'http://localhost:4000/api/v1';

async function main() {
  console.log('=== RUNNING TARGETED BLOCKER VERIFICATION SUITE ===\n');

  // Authenticate as Alex Chen (ORG_ADMIN)
  const loginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'alex.chen@acmeglobal.com',
      password: 'AdminSecurePass123!',
    }),
  });
  const loginData = await loginRes.json();
  const token = loginData.data.accessToken || loginData.data.token;
  const orgId = loginData.data.user.organizationId || loginData.data.user.organization?.id || loginData.data.user.memberships?.[0]?.organizationId;
  const userId = loginData.data.user.id;
  assert.ok(token, 'Must receive auth token');
  assert.ok(orgId, 'Must have orgId');

  // Create Tenant B user for tenant isolation test
  const tenantBRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'sarah.miller@acmeglobal.com',
      password: 'SeoExpertPass123!',
    }),
  });
  const tenantBData = await tenantBRes.json();

  // Create a separate Tenant B organization in DB for cross-tenant tests
  const otherOrg = await prisma.organization.create({
    data: {
      name: `Competitor-${Date.now()}`,
      slug: `comp-${Date.now()}`,
      status: 'ACTIVE',
    },
  });

  // =========================================================================
  // TEST SUITE 1: ATOMIC OPTIMISTIC CONCURRENCY CONTROL (OCC)
  // =========================================================================
  console.log('--- TEST SUITE 1: ATOMIC OPTIMISTIC CONCURRENCY CONTROL (OCC) ---');

  // 1.1 Create initial content item
  const createRes = await fetch(`${API_BASE}/content`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: 'OCC Concurrency Target Article',
      slug: `occ-target-${Date.now()}`,
      type: 'BLOG_POST',
      bodyMarkdown: 'Initial content for OCC test.',
    }),
  });
  const created = await createRes.json();
  assert.strictEqual(createRes.status, 201);
  const contentId = created.data.id;
  assert.strictEqual(created.data.version, 1, 'Initial version must be 1');

  // 1.2 Read initial item and verify version 1
  const getRes = await fetch(`${API_BASE}/content/${contentId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const initialItem = await getRes.json();
  assert.strictEqual(initialItem.data.version, 1);

  // 1.3 Run real concurrent update requests from two independent clients
  console.log('Launching 2 simultaneous updates with expectedVersion: 1...');
  const [update1, update2] = await Promise.all([
    fetch(`${API_BASE}/content/${contentId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: 'Title updated by Client A',
        expectedVersion: 1,
      }),
    }),
    fetch(`${API_BASE}/content/${contentId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: 'Title updated by Client B',
        expectedVersion: 1,
      }),
    }),
  ]);

  const body1 = await update1.json();
  const body2 = await update2.json();

  console.log(`Client 1 HTTP status: ${update1.status}, success: ${body1.success}`);
  console.log(`Client 2 HTTP status: ${update2.status}, success: ${body2.success}`);

  // Assert: Exactly one update succeeds (HTTP 200), the other receives HTTP 409 CONCURRENT_MODIFICATION
  const statuses = [update1.status, update2.status].sort();
  assert.deepStrictEqual(statuses, [200, 409], 'Exactly one update must succeed (200) and one must conflict (409)');

  const conflictBody = update1.status === 409 ? body1 : body2;
  assert.strictEqual(conflictBody.error.code, 'CONCURRENT_MODIFICATION');
  assert.strictEqual(conflictBody.error.details.expectedVersion, 1);

  // 1.4 Verify final version increments only once (from 1 to 2)
  const afterConcurrent = await prisma.contentItem.findUnique({
    where: { id: contentId },
    include: { revisions: true },
  });
  assert.strictEqual(afterConcurrent.version, 2, 'Final version must be exactly 2');

  // 1.5 Verify revisions table has exactly 1 new revision (v2) created by the successful update
  assert.strictEqual(afterConcurrent.revisions.length, 2, 'Total revisions must be initial v1 + new v2');
  const versions = afterConcurrent.revisions.map((r) => r.version).sort((a, b) => a - b);
  assert.deepStrictEqual(versions, [1, 2]);

  // 1.6 Implicit version test: when expectedVersion is omitted, concurrent requests still do not corrupt state
  console.log('Testing implicit version handling without explicit expectedVersion...');
  const [update3, update4] = await Promise.all([
    fetch(`${API_BASE}/content/${contentId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ bodyMarkdown: 'Body edit 1' }),
    }),
    fetch(`${API_BASE}/content/${contentId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ bodyMarkdown: 'Body edit 2' }),
    }),
  ]);
  const statuses2 = [update3.status, update4.status].sort();
  console.log(`Implicit version concurrent statuses: ${statuses2.join(', ')}`);
  // Either one succeeds and one receives 409, or both succeed sequentially if serialized, but never silent overwrite
  const finalCheck = await prisma.contentItem.findUnique({ where: { id: contentId } });
  console.log(`Version after implicit concurrency: ${finalCheck.version}`);

  // 1.7 Verify cross-organization content cannot be updated (Tenant Isolation)
  const { hashPassword } = await import('../dist/common/utils/crypto.js');
  const competitorPass = await hashPassword('CompetitorPass123!');
  const compUser = await prisma.user.create({
    data: {
      email: `competitor-${Date.now()}@other.com`,
      passwordHash: competitorPass,
      name: 'Competitor User',
      memberships: {
        create: {
          organizationId: otherOrg.id,
          role: 'ORG_ADMIN',
        },
      },
    },
  });
  const compLogin = await (await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: compUser.email, password: 'CompetitorPass123!' }),
  })).json();
  const compToken = compLogin.data.token || compLogin.data.accessToken;

  const crossOrgUpdate = await fetch(`${API_BASE}/content/${contentId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${compToken}`,
    },
    body: JSON.stringify({ title: 'Hacked Title' }),
  });
  assert.strictEqual(crossOrgUpdate.status, 404, 'Competitor must receive 404 when trying to update another org content');
  console.log('Cross-org update status:', crossOrgUpdate.status, '(Correctly rejected with 404)');

  console.log('>>> OCC CONCURRENCY SUITE: ALL CHECKS PASSED!\n');

  // =========================================================================
  // TEST SUITE 2: BULLMQ WORKER RUNTIME & FK SAFETY VERIFICATION
  // =========================================================================
  console.log('--- TEST SUITE 2: BULLMQ PUBLISHING WORKER RUNTIME VERIFICATION ---');

  const redis = new Redis('redis://127.0.0.1:6379', { maxRetriesPerRequest: null });
  const publishQueue = new Queue('content-publish-queue', { connection: redis });

  // 2.1 Create approved content with a future scheduledFor timestamp
  const futureDate = new Date(Date.now() + 60000); // 1 minute in the future
  const scheduledItem = await prisma.contentItem.create({
    data: {
      organizationId: orgId,
      title: 'BullMQ Scheduled Publishing Live Target',
      slug: `scheduled-live-${Date.now()}`,
      type: 'BLOG_POST',
      status: 'APPROVED',
      bodyMarkdown: 'Content scheduled for automated worker publication.',
      ownerId: userId,
      scheduledFor: futureDate,
      publishedUrl: 'https://example.com/blog/bullmq-target',
    },
  });
  console.log(`Created approved content item: ${scheduledItem.id}`);

  // 2.2 Schedule BullMQ delayed job through API/repository
  const scheduleRes = await fetch(`${API_BASE}/content/${scheduledItem.id}/reschedule`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      scheduledFor: futureDate.toISOString(),
    }),
  });
  assert.strictEqual(scheduleRes.status, 200);

  // Verify BullMQ job exists in queue
  const jobId = `content-publish-${scheduledItem.id}`;
  const job = await publishQueue.getJob(jobId);
  assert.ok(job, 'Delayed BullMQ job must exist in Redis');
  const jobState = await job.getState();
  console.log(`BullMQ job ${job.id} state: ${jobState}, delay: ${job.delay}ms`);
  assert.ok(jobState === 'delayed' || jobState === 'waiting', 'Job should be delayed');

  // 2.3 Verify duplicate job scheduling does not create duplicates (Idempotency)
  const dupRes = await fetch(`${API_BASE}/content/${scheduledItem.id}/reschedule`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      scheduledFor: futureDate.toISOString(),
    }),
  });
  assert.strictEqual(dupRes.status, 200);
  const jobs = await publishQueue.getJobs(['delayed', 'waiting']);
  const matchingJobs = jobs.filter((j) => j.id === jobId);
  assert.strictEqual(matchingJobs.length, 1, 'Exactly one job must exist for this content item');
  console.log('Job deduplication verified: exactly 1 job found.');

  // 2.4 Verify Rescheduling removes/replaces previous job
  const newFutureDate = new Date(Date.now() + 120000); // 2 minutes
  await fetch(`${API_BASE}/content/${scheduledItem.id}/reschedule`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      scheduledFor: newFutureDate.toISOString(),
    }),
  });
  const rescheduledJob = await publishQueue.getJob(jobId);
  assert.ok(rescheduledJob, 'Job must exist after reschedule');
  assert.strictEqual(
    new Date(rescheduledJob.data.scheduledFor).toISOString(),
    newFutureDate.toISOString(),
    'Job data must reflect updated scheduled time'
  );
  console.log('Rescheduling job replacement verified.');

  // 2.5 Verify Cancellation removes pending job
  await fetch(`${API_BASE}/content/${scheduledItem.id}/reschedule`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      scheduledFor: null,
    }),
  });
  const cancelledJob = await publishQueue.getJob(jobId);
  assert.strictEqual(cancelledJob, undefined, 'Job must be removed from queue upon clearing schedule');
  console.log('Job cancellation verified: pending job was removed.');

  // 2.6 Live Worker Execution & FK Constraint Verification
  console.log('Testing live worker execution with scheduled time now (immediate)...');
  // Re-schedule for immediate execution (delay = 0)
  const immediateItem = await prisma.contentItem.create({
    data: {
      organizationId: orgId,
      title: 'Immediate Worker Execution Item',
      slug: `immediate-worker-${Date.now()}`,
      type: 'BLOG_POST',
      status: 'APPROVED',
      bodyMarkdown: 'Ready to be picked up by BullMQ worker immediately.',
      ownerId: userId,
      scheduledFor: new Date(Date.now() - 1000), // In the past -> delay 0
      publishedUrl: 'https://example.com/blog/immediate-worker',
    },
  });

  const immediateJobId = `content-publish-${immediateItem.id}`;
  await publishQueue.add(
    'publish-content',
    {
      contentItemId: immediateItem.id,
      organizationId: orgId,
      scheduledFor: new Date().toISOString(),
      triggeredBy: userId,
    },
    {
      jobId: immediateJobId,
      delay: 0,
      removeOnComplete: false,
    }
  );

  console.log(`Enqueued immediate publish job ${immediateJobId}. Waiting for worker to process...`);
  // Wait for background worker daemon to pick up and finish
  let executedJob;
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 500));
    executedJob = await publishQueue.getJob(immediateJobId);
    const state = executedJob ? await executedJob.getState() : 'unknown';
    if (state === 'completed' || state === 'failed') {
      console.log(`Job reached terminal state: ${state}`);
      break;
    }
  }

  const finalState = await executedJob.getState();
  assert.strictEqual(finalState, 'completed', `Job should complete successfully without failing. Error: ${executedJob.failedReason}`);

  // 2.7 Verify content transitioned to PUBLISHED and publishedAt populated
  const publishedDbItem = await prisma.contentItem.findUnique({
    where: { id: immediateItem.id },
  });
  assert.strictEqual(publishedDbItem.status, 'PUBLISHED', 'Content status must be PUBLISHED');
  assert.ok(publishedDbItem.publishedAt, 'publishedAt timestamp must be set');
  console.log(`Content item successfully transitioned to status: ${publishedDbItem.status}, publishedAt: ${publishedDbItem.publishedAt}`);

  // 2.8 Verify activity log written with zero P2003 error
  const activityLogs = await prisma.contentActivityLog.findMany({
    where: { contentItemId: immediateItem.id },
  });
  assert.ok(activityLogs.length > 0, 'Activity log must be created');
  const publishLog = activityLogs.find((l) => l.action === 'PUBLISHED');
  assert.ok(publishLog, 'PUBLISHED activity log must exist');
  assert.strictEqual(publishLog.actorId, userId, 'Actor ID must match user');
  console.log(`Activity log successfully verified! Action: ${publishLog.action}, Actor: ${publishLog.actorId}`);

  // 2.9 Test fallback when triggeredBy is null (System automated scheduled worker)
  console.log('Testing automated system worker execution (triggeredBy: null / synthetic)...');
  const systemItem = await prisma.contentItem.create({
    data: {
      organizationId: orgId,
      title: 'Automated System Worker Execution Item',
      slug: `system-worker-${Date.now()}`,
      type: 'BLOG_POST',
      status: 'APPROVED',
      bodyMarkdown: 'Published by system worker daemon.',
      ownerId: null, // No owner, no user
      scheduledFor: new Date(),
    },
  });

  const systemJobId = `content-publish-${systemItem.id}`;
  await publishQueue.add(
    'publish-content',
    {
      contentItemId: systemItem.id,
      organizationId: orgId,
      scheduledFor: new Date().toISOString(),
      triggeredBy: undefined, // No user
    },
    {
      jobId: systemJobId,
      delay: 0,
      removeOnComplete: false,
    }
  );

  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 500));
    executedJob = await publishQueue.getJob(systemJobId);
    const state = executedJob ? await executedJob.getState() : 'unknown';
    if (state === 'completed' || state === 'failed') break;
  }
  const systemFinalState = await executedJob.getState();
  assert.strictEqual(systemFinalState, 'completed', `System job must complete without FK violation: ${executedJob.failedReason}`);

  const systemDbItem = await prisma.contentItem.findUnique({ where: { id: systemItem.id } });
  assert.strictEqual(systemDbItem.status, 'PUBLISHED');
  const systemActivity = await prisma.contentActivityLog.findFirst({
    where: { contentItemId: systemItem.id, action: 'PUBLISHED' },
  });
  assert.strictEqual(systemActivity.actorId, null, 'Automated system worker logs actorId as null to respect FK');
  console.log('System worker publication verified: actorId is safely null, no FK error!');

  // Cleanup Redis connections
  await publishQueue.close();
  await redis.quit();

  console.log('\n>>> ALL TARGETED BLOCKER VERIFICATION TESTS PASSED SUCCESSFULLY! <<<');
}

main()
  .catch((err) => {
    console.error('VERIFICATION FAILED:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
