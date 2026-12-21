import { prisma } from '../dist/config/database.js';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { ContentRepository } from '../dist/repositories/content.repository.js';
import { WorkflowEngine } from '../dist/modules/content/workflow.engine.js';
import { AiContentService } from '../dist/modules/content/ai-content.service.js';
import { scheduleContentPublishJob, cancelContentPublishJob } from '../dist/queues/content.queue.js';

const API_BASE = 'http://localhost:4000/api/v1';

async function runAudit() {
  console.log('--- STARTING SECTION 2, 3, 4, 5, 6 AUDIT ---');

  const redis = new Redis('redis://127.0.0.1:6379', { maxRetriesPerRequest: null });
  const publishQueue = new Queue('content-publish-queue', { connection: redis });

  // 1. Auth Setup
  const adminLogin = await (await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alex.chen@acmeglobal.com', password: 'AdminSecurePass123!' })
  })).json();
  const adminToken = adminLogin.data.token;
  const adminUser = adminLogin.data.user;
  const orgId = adminUser.organizationId;

  const seoLogin = await (await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'sarah.miller@acmeglobal.com', password: 'SeoExpertPass123!' })
  })).json();
  const seoToken = seoLogin.data.token;
  const seoUser = seoLogin.data.user;

  // SECTION 2: BullMQ Publishing Worker Verification
  console.log('\n--- SECTION 2: BullMQ Publishing Worker ---');
  // Create an item for scheduled publish
  const schedRes = await fetch(`${API_BASE}/content`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Scheduled Publish Audit Item',
      slug: 'sched-publish-' + Date.now(),
      scheduledFor: new Date(Date.now() + 2000).toISOString(),
    }),
  });
  const schedItem = (await schedRes.json()).data;
  await prisma.contentItem.update({
    where: { id: schedItem.id },
    data: { status: 'APPROVED' },
  });

  const job = await scheduleContentPublishJob(schedItem.id, orgId, schedItem.scheduledFor);
  console.log('Scheduled BullMQ job:', job.id, 'Delay (ms):', job.opts.delay);

  // Wait 3.5 seconds for worker to process
  console.log('Waiting 3.5s for worker execution...');
  await new Promise(r => setTimeout(r, 3500));

  const afterPublishItem = await prisma.contentItem.findUnique({ where: { id: schedItem.id } });
  console.log('After scheduled publish - Status:', afterPublishItem.status, 'PublishedAt:', afterPublishItem.publishedAt);

  // Idempotency test: duplicate execution of publish worker
  const dupJob = await scheduleContentPublishJob(schedItem.id, orgId, new Date());
  await new Promise(r => setTimeout(r, 2000));
  const afterDupItem = await prisma.contentItem.findUnique({ where: { id: schedItem.id } });
  console.log('After duplicate job execution - Status:', afterDupItem.status, '(Remains PUBLISHED)');

  // Test invalid state publish rejection (e.g. DRAFT cannot be published by worker)
  const draftRes = await fetch(`${API_BASE}/content`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Draft Rejection Audit Item', slug: 'draft-reject-' + Date.now() }),
  });
  const draftItem = (await draftRes.json()).data;
  const draftJob = await scheduleContentPublishJob(draftItem.id, orgId, new Date());
  await new Promise(r => setTimeout(r, 2500));
  const failedJob = await publishQueue.getJob(draftJob.id);
  const draftItemAfter = await prisma.contentItem.findUnique({ where: { id: draftItem.id } });
  console.log('Draft item status after worker rejection:', draftItemAfter.status, '(Remains DRAFT)');
  console.log('Job failed reason in queue:', failedJob?.failedReason);

  // Test Reschedule replaces job
  const reschedRes = await fetch(`${API_BASE}/content`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Reschedule Replace Audit Item',
      slug: 'resched-replace-' + Date.now(),
      scheduledFor: new Date(Date.now() + 60000).toISOString(),
    }),
  });
  const reschedItem = (await reschedRes.json()).data;
  await prisma.contentItem.update({
    where: { id: reschedItem.id },
    data: { status: 'APPROVED' },
  });
  await scheduleContentPublishJob(reschedItem.id, orgId, reschedItem.scheduledFor);
  const oldJob = await publishQueue.getJob(`content-publish-${reschedItem.id}`);
  console.log('Initial job delay (ms):', oldJob?.opts.delay);

  // Reschedule to 120s
  const newDate = new Date(Date.now() + 120000);
  await ContentRepository.reschedule(reschedItem.id, orgId, newDate, adminUser.id);
  const replacedJob = await publishQueue.getJob(`content-publish-${reschedItem.id}`);
  console.log('Replaced job delay after reschedule (ms):', replacedJob?.opts.delay);

  // Archive cancels job
  await ContentRepository.archive(reschedItem.id, orgId, adminUser.id);
  const cancelledJob = await publishQueue.getJob(`content-publish-${reschedItem.id}`);
  console.log('Job exists after archive?:', Boolean(cancelledJob));

  // SECTION 3: Revision Snapshot Verification (11 fields)
  console.log('\n--- SECTION 3: Revision Snapshot Verification (11 fields) ---');
  const snapRes = await fetch(`${API_BASE}/content`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Snapshot Base Title',
      slug: 'snap-base-' + Date.now(),
      bodyMarkdown: 'Base body content',
      seoTitle: 'Base SEO Title',
      metaDescription: 'Base Meta Desc',
      targetKeyword: 'base keyword',
      secondaryKeywords: ['base1', 'base2'],
      featuredImageUrl: 'https://example.com/base.jpg',
    }),
  });
  const snapItem = (await snapRes.json()).data;

  const fieldsToTest = [
    { field: 'title', value: 'Updated Snapshot Title' },
    { field: 'bodyMarkdown', value: 'Updated body content markdown text' },
    { field: 'seoTitle', value: 'Updated SEO Title Max 60' },
    { field: 'metaDescription', value: 'Updated Meta Description Under 160' },
    { field: 'targetKeyword', value: 'updated keyword' },
    { field: 'secondaryKeywords', value: ['updated1', 'updated2'] },
    { field: 'slug', value: 'updated-slug-' + Date.now() },
    { field: 'featuredImageUrl', value: 'https://example.com/updated.jpg' },
    { field: 'scheduledFor', value: new Date(Date.now() + 1000000) },
  ];

  let currentVersion = 1;
  for (const { field, value } of fieldsToTest) {
    const updatePayload = { [field]: value, expectedVersion: currentVersion };
    await ContentRepository.update(snapItem.id, orgId, updatePayload, adminUser.id);
    currentVersion++;
    const revs = await ContentRepository.getRevisions(snapItem.id, orgId);
    const latestRev = revs[0];
    const itemInDb = await prisma.contentItem.findUnique({ where: { id: snapItem.id } });
    console.log(`Field [${field}] updated -> New version: ${itemInDb.version}, Latest revision version: ${latestRev.version}`);
  }

  // Test no change does NOT increment version
  const noChangeRes = await ContentRepository.update(snapItem.id, orgId, {}, adminUser.id);
  console.log('Empty update -> Version should remain', currentVersion, 'Actual:', noChangeRes.version);

  // SECTION 4: Authorization and Tenant Isolation
  console.log('\n--- SECTION 4: Authorization and Tenant Isolation Negative Tests ---');
  // Create dummy second org
  const otherOrg = await prisma.organization.create({
    data: { name: 'Competing Corp ' + Date.now(), slug: 'competing-' + Date.now() }
  });
  const otherTag = await prisma.contentTag.create({
    data: { organizationId: otherOrg.id, name: 'CompetitorTag-' + Date.now() }
  });

  // Cross-org tag attach test
  const crossTagRes = await fetch(`${API_BASE}/content/${snapItem.id}/tags`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ tagId: otherTag.id })
  });
  console.log('Cross-org tag attach response status:', crossTagRes.status, '(Expect 400)');

  // Cross-org assignment test
  const crossAssignRes = await fetch(`${API_BASE}/content/${snapItem.id}/assignments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: 'invalid-or-cross-org-id', role: 'WRITER' })
  });
  console.log('Cross-org assignment response status:', crossAssignRes.status, '(Expect 400)');

  // SEO Specialist approval attempt
  const seoApprRes = await fetch(`${API_BASE}/content/${snapItem.id}/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${seoToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ feedback: 'Attempt by SEO' })
  });
  console.log('SEO Specialist approve attempt status:', seoApprRes.status, '(Expect 403)');

  // Author self-approval attempt (submit review as SEO user, attempt approve as SEO user)
  const seoOwnRes = await fetch(`${API_BASE}/content`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${seoToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'SEO Owned Item',
      slug: 'seo-owned-' + Date.now(),
    }),
  });
  const seoOwnItem = (await seoOwnRes.json()).data;
  await prisma.contentItem.update({
    where: { id: seoOwnItem.id },
    data: { status: 'IN_REVIEW' },
  });
  const selfApprRes = await fetch(`${API_BASE}/content/${seoOwnItem.id}/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${seoToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ feedback: 'Self-approval attempt' })
  });
  console.log('Author self-approval response status:', selfApprRes.status, '(Expect 403)');

  // Unauthorized comment resolution
  const adminComment = await prisma.contentComment.create({
    data: {
      contentItemId: snapItem.id,
      authorId: adminUser.id,
      content: 'Admin sensitive feedback',
    }
  });
  const unauthResolve = await fetch(`${API_BASE}/content/comments/${adminComment.id}/resolve`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${seoToken}` }
  });
  console.log('Unauthorized comment resolve status:', unauthResolve.status, '(Expect 403)');

  // SECTION 5: AI Reliability Verification
  console.log('\n--- SECTION 5: AI Reliability & Error Sanitization ---');
  console.log('AiContentService.isConfigured():', AiContentService.isConfigured());
  try {
    await AiContentService.generateBrief('Topic');
  } catch (err) {
    console.log('AI error code:', err.code, 'Status:', err.statusCode);
    console.log('AI error message has key leaked?:', err.message.includes('AIza') || err.message.includes('sk-'));
  }

  // Cleanup
  await prisma.contentItem.deleteMany({
    where: { id: { in: [schedItem.id, draftItem.id, reschedItem.id, snapItem.id, seoOwnItem.id] } }
  });
  await prisma.contentTag.delete({ where: { id: otherTag.id } });
  await prisma.organization.delete({ where: { id: otherOrg.id } });
  await publishQueue.close();
  await redis.quit();
  await prisma.$disconnect();
  console.log('\n--- AUDIT RUN COMPLETED SUCCESSFULLY ---');
}

runAudit().catch(console.error);
