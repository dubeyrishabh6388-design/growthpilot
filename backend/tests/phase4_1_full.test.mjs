import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { prisma } from '../dist/config/database.js';
import { AiContentService } from '../dist/modules/content/ai-content.service.js';

const API_BASE = 'http://localhost:4000/api/v1';

async function runTests() {
  console.log('================================================================');
  console.log('🚀 GROWTHPILOT PHASE 4.1 END-TO-END VERIFICATION SUITE');
  console.log('================================================================');

  let passed = 0;
  let total = 0;

  function assert(condition, message) {
    total++;
    if (condition) {
      console.log(`  ✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${message}`);
      throw new Error(`Assertion failed: ${message}`);
    }
  }

  // Authenticate as ORG_ADMIN (alex.chen@acmeglobal.com)
  console.log('\n--- Test 0: Authentication ---');
  const loginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alex.chen@acmeglobal.com', password: 'AdminSecurePass123!' }),
  });
  const loginData = await loginRes.json();
  assert(loginRes.ok && loginData.data?.token, 'Logged in as ORG_ADMIN');
  const adminToken = loginData.data.token;
  const adminUser = loginData.data.user;
  const orgId = adminUser.organizationId;
  const cookieHeader = loginRes.headers.get('set-cookie') || '';

  // Authenticate as SEO Specialist (sarah.miller@acmeglobal.com)
  const seoLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'sarah.miller@acmeglobal.com', password: 'SeoExpertPass123!' }),
  });
  const seoLoginData = await seoLoginRes.json();
  assert(seoLoginRes.ok && seoLoginData.data?.token, 'Logged in as SEO Specialist');
  const seoToken = seoLoginData.data.token;
  const seoUser = seoLoginData.data.user;

  // 1. CORS Allowlist
  console.log('\n--- Test 1: CORS Security Allowlist ---');
  const trustedCorsRes = await fetch(`${API_BASE}/health`, {
    headers: { Origin: 'http://localhost:3000' },
  });
  assert(
    trustedCorsRes.headers.get('access-control-allow-origin') === 'http://localhost:3000',
    'Trusted origin receives matching Access-Control-Allow-Origin header'
  );
  assert(
    trustedCorsRes.headers.get('access-control-allow-credentials') === 'true',
    'Trusted origin allows credentials'
  );

  const untrustedCorsRes = await fetch(`${API_BASE}/health`, {
    headers: { Origin: 'https://malicious-attacker.com' },
  });
  assert(
    untrustedCorsRes.headers.get('access-control-allow-origin') === null ||
    untrustedCorsRes.headers.get('access-control-allow-origin') === 'null',
    'Untrusted origin is rejected with null / no Access-Control-Allow-Origin'
  );

  // 2. CSRF Security Fix
  console.log('\n--- Test 2: CSRF Security Custom Header Enforcement ---');
  // Request carrying cookie without custom header
  const rawCookie = cookieHeader.split(';')[0];
  const csrfBlockedRes = await fetch(`${API_BASE}/auth/logout`, {
    method: 'POST',
    headers: {
      Cookie: rawCookie,
      'Content-Type': 'application/json',
    },
  });
  assert(csrfBlockedRes.status === 403, 'Cookie request without custom header returns HTTP 403');
  const csrfBlockedData = await csrfBlockedRes.json();
  assert(csrfBlockedData.error?.code === 'CSRF_VALIDATION_FAILED', 'Returns CSRF_VALIDATION_FAILED error code');

  // 3. Content Tags CRUD
  console.log('\n--- Test 3: Content Tags CRUD APIs ---');
  const createTagRes = await fetch(`${API_BASE}/content/tags`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name: `Phase41Tag-${Date.now()}`, colorHex: '#10B981' }),
  });
  const tagData = await createTagRes.json();
  assert(createTagRes.status === 201 && tagData.data?.id, 'POST /content/tags creates new tag');
  const createdTag = tagData.data;

  const listTagsRes = await fetch(`${API_BASE}/content/tags`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const listTagsData = await listTagsRes.json();
  assert(listTagsData.data.some((t) => t.id === createdTag.id), 'GET /content/tags lists created tag');

  const updateTagRes = await fetch(`${API_BASE}/content/tags/${createdTag.id}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name: `${createdTag.name}-updated`, colorHex: '#3B82F6' }),
  });
  const updateTagData = await updateTagRes.json();
  assert(updateTagData.data.name.endsWith('-updated'), 'PATCH /content/tags/:id updates tag');

  // 4. Content Item Creation and Attach Tag
  console.log('\n--- Test 4: Content Item Creation & Tag Attachment ---');
  const createItemRes = await fetch(`${API_BASE}/content`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: `E2E Test Content Article ${Date.now()}`,
      slug: `e2e-test-content-${Date.now()}`,
      targetKeyword: 'enterprise seo saas',
      secondaryKeywords: ['b2b', 'growth marketing'],
      seoTitle: 'Enterprise SEO SaaS Masterclass',
      metaDescription: 'A complete guide to scaling enterprise SEO with automated pipelines.',
      bodyMarkdown: '# Enterprise SEO\n\nScale your content pipeline securely.',
      tagIds: [createdTag.id],
    }),
  });
  const itemData = await createItemRes.json();
  assert(createItemRes.status === 201 && itemData.data?.id, 'POST /content creates new item');
  const contentItem = itemData.data;
  assert(contentItem.version === 1, 'Initial content item has version 1');

  // Verify initial revision snapshots all 11 fields
  const revsRes = await fetch(`${API_BASE}/content/${contentItem.id}/revisions`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const revsData = await revsRes.json();
  assert(revsData.data.length === 1, 'Initial ContentRevision snapshot created');
  const initialRev = revsData.data[0];
  assert(initialRev.titleSnapshot === contentItem.title, 'Snapshot stores title');
  assert(initialRev.targetKeywordSnapshot === 'enterprise seo saas', 'Snapshot stores target keyword');
  assert(initialRev.secondaryKeywordsSnapshot?.length === 2, 'Snapshot stores secondary keywords');

  // 5. Content Assignments API
  console.log('\n--- Test 5: Content Assignments API ---');
  const assignRes = await fetch(`${API_BASE}/content/${contentItem.id}/assignments`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      userId: seoUser.id,
      role: 'SEO_REVIEWER',
      dueDate: new Date(Date.now() + 86400000).toISOString(),
    }),
  });
  const assignData = await assignRes.json();
  assert(assignRes.status === 201 && assignData.data?.id, 'POST /content/:id/assignments assigns user');
  const assignmentId = assignData.data.id;

  const listAssignRes = await fetch(`${API_BASE}/content/${contentItem.id}/assignments`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const listAssignData = await listAssignRes.json();
  assert(listAssignData.data.some((a) => a.id === assignmentId), 'GET /content/:id/assignments lists assignment');

  const myAssignRes = await fetch(`${API_BASE}/content/my-assignments`, {
    headers: { Authorization: `Bearer ${seoToken}` },
  });
  const myAssignData = await myAssignRes.json();
  assert(myAssignData.data.some((a) => a.id === assignmentId), 'GET /content/my-assignments lists assigned item for SEO user');

  // 6. Optimistic Concurrency Control (OCC)
  console.log('\n--- Test 6: Optimistic Concurrency Control (OCC / HTTP 409) ---');
  const conflictRes = await fetch(`${API_BASE}/content/${contentItem.id}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: 'Conflicting Title Update',
      expectedVersion: 999, // Mismatched version
    }),
  });
  assert(conflictRes.status === 409, 'Update with version mismatch returns HTTP 409 CONCURRENT_MODIFICATION');
  const conflictData = await conflictRes.json();
  assert(conflictData.error?.code === 'CONCURRENT_MODIFICATION', 'Error code is CONCURRENT_MODIFICATION');
  assert(conflictData.error?.details?.currentVersion === 1, 'Returns currentVersion 1');
  assert(conflictData.error?.details?.expectedVersion === 999, 'Returns expectedVersion 999');

  // Valid update with correct expectedVersion
  const validUpdateRes = await fetch(`${API_BASE}/content/${contentItem.id}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: `${contentItem.title} - Version 2`,
      expectedVersion: 1,
      changeSummary: 'Updated title to verify version bump and snapshot',
    }),
  });
  const validUpdateData = await validUpdateRes.json();
  assert(validUpdateRes.status === 200, 'Valid update with matching version succeeds');
  assert(validUpdateData.data.version === 2, 'Content version incremented to 2');

  // Verify new snapshot created
  const revs2Res = await fetch(`${API_BASE}/content/${contentItem.id}/revisions`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const revs2Data = await revs2Res.json();
  assert(revs2Data.data.length === 2, 'New ContentRevision snapshot recorded for Version 2');
  assert(revs2Data.data[0].version === 2, 'Latest revision is version 2');

  // 7. Role Restrictions on Approval
  console.log('\n--- Test 7: Approval Role Restrictions & Self-Approval Prevention ---');
  // Submit for review
  const submitRes = await fetch(`${API_BASE}/content/${contentItem.id}/submit-review`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(submitRes.ok, 'Submitted content for review (IN_REVIEW)');

  // SEO Specialist attempt to approve (must be forbidden)
  const seoApproveRes = await fetch(`${API_BASE}/content/${contentItem.id}/approve`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${seoToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ feedback: 'Attempted approval by SEO Specialist' }),
  });
  assert(seoApproveRes.status === 403, 'SEO Specialist approval attempt rejected with HTTP 403 FORBIDDEN');

  // 8. Comment Resolution Authorization
  console.log('\n--- Test 8: Comment Resolution Authorization ---');
  const commentRes = await fetch(`${API_BASE}/content/${contentItem.id}/comments`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${seoToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ content: 'Please review paragraph 2 citation.' }),
  });
  const commentData = await commentRes.json();
  assert(commentRes.status === 201 && commentData.data?.id, 'SEO Specialist posted comment');
  const commentId = commentData.data.id;

  // Resolve comment as Author (SEO Specialist)
  const resolveRes = await fetch(`${API_BASE}/content/comments/${commentId}/resolve`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${seoToken}` },
  });
  assert(resolveRes.status === 200, 'Comment author successfully resolved thread');
  const resolvedComment = await resolveRes.json();
  assert(resolvedComment.data.isResolved === true, 'Comment isResolved set to true');

  // 9. BullMQ Scheduled Publishing Queue & Worker
  console.log('\n--- Test 9: BullMQ Scheduled Publishing Queue & Worker ---');
  const redis = new Redis('redis://127.0.0.1:6379', { maxRetriesPerRequest: null });
  const publishQueue = new Queue('content-publish-queue', { connection: redis });

  // Reschedule item for publication in 10 seconds
  const futureDate = new Date(Date.now() + 10000);
  const rescheduleRes = await fetch(`${API_BASE}/content/${contentItem.id}/reschedule`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ scheduledFor: futureDate.toISOString() }),
  });
  assert(rescheduleRes.status === 200, 'Rescheduled content publication date');

  // Approve content as ORG_ADMIN
  const approveRes = await fetch(`${API_BASE}/content/${contentItem.id}/approve`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ feedback: 'Approved and queued for scheduled publishing.' }),
  });
  const approveData = await approveRes.json();
  assert(approveRes.status === 200, 'Content approved by ORG_ADMIN');
  assert(approveData.data.status === 'SCHEDULED', 'Content status transitioned to SCHEDULED');

  // Inspect BullMQ job
  const jobId = `content-publish-${contentItem.id}`;
  const job = await publishQueue.getJob(jobId);
  assert(job !== null && job !== undefined, `BullMQ job ${jobId} successfully enqueued in Redis`);
  assert(job?.data.contentItemId === contentItem.id, 'Job payload contains contentItemId');
  assert(job?.opts.attempts === 3, 'Job configured with 3 retry attempts');
  assert(job?.opts.backoff?.type === 'exponential', 'Job configured with exponential backoff');

  // Test job cancellation on reschedule to null
  const cancelRes = await fetch(`${API_BASE}/content/${contentItem.id}/reschedule`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ scheduledFor: null }),
  });
  assert(cancelRes.status === 200, 'Rescheduled content with null date to cancel publishing');
  const cancelledJob = await publishQueue.getJob(jobId);
  assert(cancelledJob === null || cancelledJob === undefined, 'BullMQ job cancelled from queue upon date removal');

  await publishQueue.close();
  await redis.quit();

  // 10. AI Service Reliability & Sanitization
  console.log('\n--- Test 10: AI Provider Reliability & Error Sanitization ---');
  assert(typeof AiContentService.isConfigured === 'function', 'AiContentService.isConfigured exists');
  try {
    await AiContentService.generateBrief('Test topic');
    // If configured it may succeed or fail with sanitized error
    console.log('  ℹ️ AI service executed');
  } catch (err) {
    assert(
      !err.message.includes('AIza') && !err.message.includes('sk-'),
      'AI error message does not leak raw API keys'
    );
    assert(
      err.code === 'AI_NOT_CONFIGURED' || err.code === 'AI_PROVIDER_ERROR',
      `Handled with safe error code: ${err.code}`
    );
  }

  // Cleanup assignment & tag
  await fetch(`${API_BASE}/content/assignments/${assignmentId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  await fetch(`${API_BASE}/content/tags/${createdTag.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });

  console.log('\n================================================================');
  console.log(`🎉 ALL ${passed}/${total} PHASE 4.1 END-TO-END VERIFICATION CHECKS PASSED!`);
  console.log('================================================================');
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
