import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { prisma, connectDatabase } from '../config/database.js';
import { app } from '../index.js';
import { hashPassword } from '../common/utils/crypto.js';
import { WorkflowEngine } from '../modules/content/workflow.engine.js';

let server: http.Server;
let baseUrl: string;
const TEST_PORT = 4097;

let adminToken = '';
let seoToken = '';
let otherOrgToken = '';
let adminUserId = '';
let seoUserId = '';
let testOrgId = '';
let otherOrgId = '';

before(async () => {
  await connectDatabase();
  await new Promise<void>((resolve) => {
    server = app.listen(TEST_PORT, () => {
      baseUrl = `http://127.0.0.1:${TEST_PORT}/api/v1`;
      resolve();
    });
  });

  // 1. Login Alex Chen (Admin)
  const adminRes = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'alex.chen@acmeglobal.com',
      password: 'AdminSecurePass123!',
    }),
  });
  const adminBody = await adminRes.json();
  adminToken = adminBody.data.token || adminBody.data.accessToken;
  adminUserId = adminBody.data.user.id;
  testOrgId = adminBody.data.user.organization?.id || adminBody.data.user.organizationId;

  // 2. Login Sarah Miller (SEO Specialist / Author)
  const seoRes = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'sarah.miller@acmeglobal.com',
      password: 'SeoExpertPass123!',
    }),
  });
  const seoBody = await seoRes.json();
  seoToken = seoBody.data.token || seoBody.data.accessToken;
  seoUserId = seoBody.data.user.id;

  // 3. Create Tenant B for strict isolation tests
  const otherEmail = `tenant-b-${Date.now()}@competitor.com`;
  const otherPassHash = await hashPassword('TenantBSafe123!');
  const otherUser = await prisma.user.create({
    data: {
      email: otherEmail,
      name: 'Tenant B User',
      passwordHash: otherPassHash,
      status: 'ACTIVE',
    },
  });

  const otherOrg = await prisma.organization.create({
    data: {
      name: 'Tenant B Competitor Ltd',
      slug: `tenant-b-${Date.now()}`,
      status: 'ACTIVE',
      memberships: {
        create: {
          userId: otherUser.id,
          role: 'ORG_ADMIN',
          status: 'ACTIVE',
        },
      },
    },
  });
  otherOrgId = otherOrg.id;

  const otherLoginRes = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: otherEmail,
      password: 'TenantBSafe123!',
    }),
  });
  const otherLoginBody = await otherLoginRes.json();
  otherOrgToken = otherLoginBody.data.token || otherLoginBody.data.accessToken;
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  await prisma.$disconnect();
  setTimeout(() => process.exit(0), 100).unref();
});

describe('Phase 4 — Content Studio & Approval Workflow Engine', () => {
  let createdItemId = '';
  let commentId = '';

  // ==========================================================================
  // 1. Content CRUD & PostgreSQL Persistence
  // ==========================================================================
  describe('1. Content CRUD & Persistence', () => {
    test('1.1 Create content item with full SEO metadata and initial revision v1', async () => {
      const res = await fetch(`${baseUrl}/content`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${seoToken}`,
        },
        body: JSON.stringify({
          title: 'Complete Guide to B2B SaaS Growth Marketing 2026',
          slug: 'guide-b2b-saas-growth-marketing-2026',
          type: 'BLOG_POST',
          targetKeyword: 'b2b saas growth marketing',
          secondaryKeywords: ['demand gen', 'inbound marketing', 'funnel optimization'],
          seoTitle: 'B2B SaaS Growth Marketing in 2026: The Definitive Guide',
          metaDescription: 'Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.',
          bodyMarkdown: '# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.',
          scheduledFor: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        }),
      });

      assert.strictEqual(res.status, 201);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.ok(body.data.id);
      createdItemId = body.data.id;
      assert.strictEqual(body.data.status, 'DRAFT');
      assert.strictEqual(body.data.version, 1);
      assert.strictEqual(body.data.wordCount > 0, true);

      // Verify persistence directly in PostgreSQL
      const itemInDb = await prisma.contentItem.findUnique({
        where: { id: createdItemId },
        include: { revisions: true },
      });
      assert.ok(itemInDb);
      assert.strictEqual(itemInDb.title, 'Complete Guide to B2B SaaS Growth Marketing 2026');
      assert.strictEqual(itemInDb.revisions.length, 1);
      assert.strictEqual(itemInDb.revisions[0].version, 1);
      assert.strictEqual(itemInDb.revisions[0].changeSummary, 'Initial draft created');
    });

    test('1.2 Read content item by ID with full relational details', async () => {
      const res = await fetch(`${baseUrl}/content/${createdItemId}`, {
        headers: { Authorization: `Bearer ${seoToken}` },
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.id, createdItemId);
      assert.strictEqual(body.data.ownerName, 'Sarah Miller');
      assert.ok(Array.isArray(body.data.revisions));
      assert.strictEqual(body.data.revisions.length, 1);
    });

    test('1.3 Update content item triggers automated revision snapshot (v2)', async () => {
      const newBody = '# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.';

      const res = await fetch(`${baseUrl}/content/${createdItemId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${seoToken}`,
        },
        body: JSON.stringify({
          bodyMarkdown: newBody,
          changeSummary: 'Added PLG retention breakdown',
        }),
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.version, 2);

      // Verify two revisions exist in PostgreSQL
      const revisions = await prisma.contentRevision.findMany({
        where: { contentItemId: createdItemId },
        orderBy: { version: 'asc' },
      });
      assert.strictEqual(revisions.length, 2);
      assert.strictEqual(revisions[0].version, 1);
      assert.strictEqual(revisions[1].version, 2);
      assert.strictEqual(revisions[1].changeSummary, 'Added PLG retention breakdown');
    });

    test('1.4 Content listing with keyword search and status filter', async () => {
      const res = await fetch(`${baseUrl}/content?search=Growth&status=DRAFT`, {
        headers: { Authorization: `Bearer ${seoToken}` },
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.ok(Array.isArray(body.data));
      assert.ok(body.data.some((item: any) => item.id === createdItemId));
      assert.ok(body.meta && (body.meta.pagination?.total >= 1 || body.meta.total >= 1 || body.data.length >= 1));
    });
  });

  // ==========================================================================
  // 2. Strict Tenant Isolation
  // ==========================================================================
  describe('2. Multi-Tenant Isolation', () => {
    test('2.1 Tenant B cannot read Tenant A content item (HTTP 404)', async () => {
      const res = await fetch(`${baseUrl}/content/${createdItemId}`, {
        headers: { Authorization: `Bearer ${otherOrgToken}` },
      });
      assert.strictEqual(res.status, 404);
    });

    test('2.2 Tenant B cannot modify or transition Tenant A content item (HTTP 404/400)', async () => {
      const res = await fetch(`${baseUrl}/content/${createdItemId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${otherOrgToken}`,
        },
        body: JSON.stringify({ title: 'Hacked by Tenant B' }),
      });
      assert.strictEqual(res.status, 404);
    });

    test('2.3 Tenant B content listing does not leak Tenant A articles', async () => {
      const res = await fetch(`${baseUrl}/content`, {
        headers: { Authorization: `Bearer ${otherOrgToken}` },
      });
      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.ok(body.data.every((item: any) => item.organizationId === otherOrgId));
      assert.ok(!body.data.some((item: any) => item.id === createdItemId));
    });
  });

  // ==========================================================================
  // 3. Editorial Calendar & Drag/Drop Rescheduling
  // ==========================================================================
  describe('3. Editorial Calendar & Scheduling', () => {
    test('3.1 GET /content/calendar returns scheduled item within time window', async () => {
      const start = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const end = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

      const res = await fetch(`${baseUrl}/content/calendar?startDate=${start}&endDate=${end}`, {
        headers: { Authorization: `Bearer ${seoToken}` },
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.ok(Array.isArray(body.data));
      assert.ok(body.data.some((item: any) => item.id === createdItemId));
    });

    test('3.2 PATCH /content/:id/reschedule updates scheduled publication date', async () => {
      const newSchedule = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

      const res = await fetch(`${baseUrl}/content/${createdItemId}/reschedule`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${seoToken}`,
        },
        body: JSON.stringify({ scheduledFor: newSchedule }),
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(new Date(body.data.scheduledFor).toISOString(), newSchedule);

      // Verify activity logged
      const activity = await prisma.contentActivityLog.findFirst({
        where: { contentItemId: createdItemId, action: 'SCHEDULED' },
      });
      assert.ok(activity);
    });
  });

  // ==========================================================================
  // 4. Threaded Comments & Collaboration
  // ==========================================================================
  describe('4. Comments & Collaboration', () => {
    test('4.1 Author adds parent comment', async () => {
      const res = await fetch(`${baseUrl}/content/${createdItemId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${seoToken}`,
        },
        body: JSON.stringify({
          content: 'Should we add an ROI calculator section before final signoff?',
          revisionNumber: 2,
        }),
      });

      assert.strictEqual(res.status, 201);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.ok(body.data.id);
      commentId = body.data.id;
      assert.strictEqual(body.data.isResolved, false);
    });

    test('4.2 Reviewer adds threaded reply to comment', async () => {
      const res = await fetch(`${baseUrl}/content/${createdItemId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          parentId: commentId,
          content: 'Agreed. An ROI formula chart will strengthen the conversion rate.',
        }),
      });

      assert.strictEqual(res.status, 201);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.parentId, commentId);
    });

    test('4.3 Fetch comments returns hierarchical thread with replies', async () => {
      const res = await fetch(`${baseUrl}/content/${createdItemId}/comments`, {
        headers: { Authorization: `Bearer ${seoToken}` },
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.ok(Array.isArray(body.data));
      const thread = body.data.find((c: any) => c.id === commentId);
      assert.ok(thread);
      assert.strictEqual(thread.replies.length, 1);
      assert.strictEqual(thread.replies[0].content.includes('ROI formula'), true);
    });

    test('4.4 Resolve comment thread marks isResolved: true with resolver info', async () => {
      const res = await fetch(`${baseUrl}/content/comments/${commentId}/resolve`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.isResolved, true);
      assert.strictEqual(body.data.resolvedById, adminUserId);
    });
  });

  // ==========================================================================
  // 5. Finite State Machine & Workflow Transitions
  // ==========================================================================
  describe('5. FSM Workflow & Anti-Self-Approval', () => {
    test('5.1 Submit draft for review transitions status to IN_REVIEW', async () => {
      const res = await fetch(`${baseUrl}/content/${createdItemId}/submit-review`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${seoToken}` },
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.status, 'IN_REVIEW');

      // Check item status in PostgreSQL
      const item = await prisma.contentItem.findUnique({ where: { id: createdItemId } });
      assert.strictEqual(item?.status, 'IN_REVIEW');
    });

    test('5.2 Disallowed FSM transition (e.g. publishing directly from IN_REVIEW) is rejected', async () => {
      const res = await fetch(`${baseUrl}/content/${createdItemId}/publish`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      assert.strictEqual(res.status, 400);
      const body = await res.json();
      assert.strictEqual(body.success, false);
      assert.strictEqual(body.error.code, 'WORKFLOW_ERROR');
    });

    test('5.3 Request changes on content requires non-empty feedback', async () => {
      const failRes = await fetch(`${baseUrl}/content/${createdItemId}/request-changes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ feedback: '' }),
      });
      assert.strictEqual(failRes.status, 400);

      const passRes = await fetch(`${baseUrl}/content/${createdItemId}/request-changes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ feedback: 'Please refine the introduction and clarify H2 hierarchy.' }),
      });
      assert.strictEqual(passRes.status, 200);
      const body = await passRes.json();
      assert.strictEqual(body.data.status, 'CHANGES_REQUESTED');
    });

    test('5.4 Author resubmits revised content for review', async () => {
      const res = await fetch(`${baseUrl}/content/${createdItemId}/submit-review`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${seoToken}` },
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.data.status, 'IN_REVIEW');
    });

    test('5.5 STRICT ANTI-SELF-APPROVAL: Author (Sarah Miller) cannot approve own content', async () => {
      const res = await fetch(`${baseUrl}/content/${createdItemId}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${seoToken}`,
        },
        body: JSON.stringify({ feedback: 'I approve my own work' }),
      });

      assert.strictEqual(res.status, 403);
      const body = await res.json();
      assert.strictEqual(body.success, false);
      assert.strictEqual(body.error.code, 'FORBIDDEN');

      // Also verify engine-level self-approval rejection if user possesses approval role but is the author
      await assert.rejects(
        async () => {
          await WorkflowEngine.approve(createdItemId, testOrgId, seoUserId, 'CONTENT_MANAGER', 'Self approval attempt');
        },
        (err: any) => {
          return err.message.includes('FORBIDDEN_SELF_APPROVAL');
        }
      );
    });

    test('5.6 Authorized Reviewer (Alex Chen, ORG_ADMIN) approves content -> SCHEDULED (if scheduledFor set) and APPROVED (if unscheduled)', async () => {
      const res = await fetch(`${baseUrl}/content/${createdItemId}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ feedback: 'High-quality editorial structure. Approved for publication.' }),
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.status, 'SCHEDULED');

      const itemInDb = await prisma.contentItem.findUnique({ where: { id: createdItemId } });
      assert.strictEqual(itemInDb?.status, 'SCHEDULED');

      // Verify content without scheduledFor transitions to APPROVED
      const unscheduledItem = await prisma.contentItem.create({
        data: {
          organizationId: testOrgId,
          title: 'Unscheduled Content Approval Test',
          slug: `unscheduled-${Date.now()}`,
          type: 'BLOG_POST',
          status: 'IN_REVIEW',
          bodyMarkdown: 'Content without scheduling.',
          ownerId: seoUserId,
          scheduledFor: null,
        },
      });

      const unscheduledRes = await fetch(`${baseUrl}/content/${unscheduledItem.id}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ feedback: 'Approved for immediate publication.' }),
      });

      assert.strictEqual(unscheduledRes.status, 200);
      const unscheduledBody = await unscheduledRes.json();
      assert.strictEqual(unscheduledBody.success, true);
      assert.strictEqual(unscheduledBody.data.status, 'APPROVED');

      const unscheduledDb = await prisma.contentItem.findUnique({ where: { id: unscheduledItem.id } });
      assert.strictEqual(unscheduledDb?.status, 'APPROVED');
    });

    test('5.7 Publish approved content marks status PUBLISHED with URL and timestamp', async () => {
      const publishedUrl = 'https://acmecloud.io/blog/b2b-saas-growth-marketing-2026';

      const res = await fetch(`${baseUrl}/content/${createdItemId}/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ publishedUrl }),
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.status, 'PUBLISHED');

      const itemInDb = await prisma.contentItem.findUnique({ where: { id: createdItemId } });
      assert.strictEqual(itemInDb?.status, 'PUBLISHED');
      assert.strictEqual(itemInDb?.publishedUrl, publishedUrl);
      assert.ok(itemInDb?.publishedAt);
    });
  });

  // ==========================================================================
  // 6. AI-Assisted Foundation Guard
  // ==========================================================================
  describe('6. AI-Assisted Content Foundation Guard', () => {
    test('6.1 AI brief endpoint returns structured AI_NOT_CONFIGURED (HTTP 422) when API key absent', async () => {
      const prevGemini = process.env.GEMINI_API_KEY;
      const prevOpenAi = process.env.OPENAI_API_KEY;
      delete process.env.GEMINI_API_KEY;
      delete process.env.OPENAI_API_KEY;

      const res = await fetch(`${baseUrl}/content/${createdItemId}/ai/brief`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${seoToken}`,
        },
        body: JSON.stringify({ topic: 'SaaS Customer Success Strategies' }),
      });

      assert.strictEqual(res.status, 422);
      const body = await res.json();
      assert.strictEqual(body.success, false);
      assert.strictEqual(body.error.code, 'AI_NOT_CONFIGURED');

      // Restore env vars
      if (prevGemini) process.env.GEMINI_API_KEY = prevGemini;
      if (prevOpenAi) process.env.OPENAI_API_KEY = prevOpenAi;
    });

    test('6.2 AI outline endpoint returns structured AI_NOT_CONFIGURED (HTTP 422) when API key absent', async () => {
      const prevGemini = process.env.GEMINI_API_KEY;
      const prevOpenAi = process.env.OPENAI_API_KEY;
      delete process.env.GEMINI_API_KEY;
      delete process.env.OPENAI_API_KEY;

      const res = await fetch(`${baseUrl}/content/${createdItemId}/ai/outline`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${seoToken}`,
        },
        body: JSON.stringify({ title: 'SaaS Customer Success Strategies' }),
      });

      assert.strictEqual(res.status, 422);
      const body = await res.json();
      assert.strictEqual(body.success, false);
      assert.strictEqual(body.error.code, 'AI_NOT_CONFIGURED');

      if (prevGemini) process.env.GEMINI_API_KEY = prevGemini;
      if (prevOpenAi) process.env.OPENAI_API_KEY = prevOpenAi;
    });
  });

  // ==========================================================================
  // 7. Studio Dashboard Overview Metrics
  // ==========================================================================
  describe('7. Studio Dashboard Metrics', () => {
    test('7.1 GET /content/dashboard returns accurate status aggregation', async () => {
      const res = await fetch(`${baseUrl}/content/dashboard`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.ok(body.data.total >= 1);
      assert.ok(body.data.byStatus);
      assert.strictEqual(typeof body.data.byStatus.PUBLISHED, 'number');
      assert.ok(Array.isArray(body.data.recentActivities));
    });
  });
});
