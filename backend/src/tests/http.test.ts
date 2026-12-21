process.env.NODE_ENV = 'test';
import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { app } from '../index.js';
import { seedInitialData } from '../common/store.js';

let server: http.Server;
let baseUrl: string;
let authToken: string;

function makeRequest(path: string, options: http.RequestOptions = {}, postData?: any): Promise<{ statusCode: number; body: any }> {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const postBody = postData ? (typeof postData === 'string' ? postData : JSON.stringify(postData)) : '';
    
    const reqOptions: http.RequestOptions = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(postBody ? { 'Content-Length': String(Buffer.byteLength(postBody)) } : {}),
        ...(options.headers || {}),
      },
    };

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ statusCode: res.statusCode || 200, body: parsed });
        } catch {
          resolve({ statusCode: res.statusCode || 200, body: data });
        }
      });
    });

    req.on('error', reject);
    if (postBody) {
      req.write(postBody);
    }
    req.end();
  });
}

describe('GrowthPilot End-to-End HTTP API Integration Test Suite', () => {
  test.before(async () => {
    await seedInitialData();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  test.after(() => {
    return new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('GET /api/v1/health should return status ok', async () => {
    const res = await makeRequest('/api/v1/health');
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('POST /api/v1/auth/login should authenticate user and issue JWT token', async () => {
    const res = await makeRequest('/api/v1/auth/login', { method: 'POST' }, {
      email: 'alex.chen@acmeglobal.com',
      password: 'AdminSecurePass123!',
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.role, 'ORG_ADMIN');
    authToken = res.body.data.token;
  });

  it('GET /api/v1/auth/me with valid Bearer token should return user profile and active workspace', async () => {
    const res = await makeRequest('/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.email, 'alex.chen@acmeglobal.com');
    assert.equal(res.body.data.organization.slug, 'acme-digital');
  });

  it('GET /api/v1/analytics/overview should return blended executive KPIs and source metadata', async () => {
    const res = await makeRequest('/api/v1/analytics/overview', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(res.statusCode, 200);
    assert.ok(res.body.data.kpis.organicClicks > 0);
    assert.ok(res.body.data.kpis.totalSessions > 0);
    assert.ok(res.body.data.kpis.paidSpendUSD);
    assert.equal(res.body.data.meta.isReportingOnlyAds, true);
  });

  it('GET /api/v1/websites should return tenant-scoped portfolio websites with health scores', async () => {
    const res = await makeRequest('/api/v1/websites', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(res.statusCode, 200);
    assert.ok(res.body.data.length > 0);
    assert.equal(res.body.data[0].domain, 'acmecloud.io');
    assert.ok(res.body.data[0].healthScore >= 0);
  });

  it('POST /api/v1/websites should reject duplicate domain registration in the same organization', async () => {
    const res = await makeRequest('/api/v1/websites', {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    }, {
      url: 'https://acmecloud.io',
    });
    assert.equal(res.statusCode, 409);
    assert.equal(res.body.error.code, 'DUPLICATE_DOMAIN');
  });

  it('GET /api/v1/seo-issues should return prioritized findings with evidence and recommendations', async () => {
    const res = await makeRequest('/api/v1/seo-issues', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(res.statusCode, 200);
    assert.ok(res.body.data.length > 0);
    const critical = res.body.data.find((i: any) => i.severity === 'CRITICAL');
    assert.ok(critical);
    assert.equal(critical.ruleKey, 'BROKEN_LINK_4XX');
  });

  it('POST /api/v1/seo-issues/:id/create-task should turn an SEO finding into a remediation task', async () => {
    const issuesRes = await makeRequest('/api/v1/seo-issues', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const targetIssue = issuesRes.body.data.find((i: any) => !i.taskId) || issuesRes.body.data[0];

    const res = await makeRequest(`/api/v1/seo-issues/${targetIssue.id}/create-task`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(res.statusCode, 201);
    assert.ok(res.body.data.id);
    assert.equal(res.body.data.linkedEntityType, 'SEO_ISSUE');
    assert.equal(res.body.data.linkedEntityId, targetIssue.id);
  });

  it('GET /api/v1/analytics/paid should return Google Ads reporting-only data with strict pacing', async () => {
    const res = await makeRequest('/api/v1/analytics/paid', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(res.statusCode, 200);
    assert.ok(res.body.data.pacing);
    assert.ok(res.body.data.campaigns.length > 0);
    assert.ok(res.body.data.restrictions.includes('strictly read-only'));
  });

  it('POST /api/v1/content-items and approvals should progress through editorial lifecycle', async () => {
    // 1. Create Brief
    const createRes = await makeRequest('/api/v1/content-items', {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    }, {
      title: 'E2E Test FinOps Guide',
      type: 'BLOG_POST',
      brief: { topic: 'Testing Ingress' },
    });
    assert.equal(createRes.statusCode, 201);
    const itemId = createRes.body.data.id;
    assert.equal(createRes.body.data.status, 'DRAFT');

    // 2. Submit for review
    const submitRes = await makeRequest(`/api/v1/content-items/${itemId}/submit-review`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(submitRes.statusCode, 200);
    assert.equal(submitRes.body.data.item.status, 'IN_REVIEW');
    const approvalId = submitRes.body.data.approval.id;

    // 3. Approve
    const decideRes = await makeRequest(`/api/v1/approvals/${approvalId}/decision`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    }, {
      decision: 'APPROVED',
      comment: 'E2E Automated test signoff',
    });
    assert.equal(decideRes.statusCode, 200);
    assert.equal(decideRes.body.data.status, 'APPROVED');
  });

  it('GET /api/v1/audit-logs should record all administrative mutations', async () => {
    const res = await makeRequest('/api/v1/audit-logs', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(res.statusCode, 200);
    assert.ok(res.body.data.length > 0);
  });
});
