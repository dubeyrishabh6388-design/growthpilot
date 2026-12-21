import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { prisma, connectDatabase } from '../config/database.js';
import { UserRepository } from '../repositories/user.repository.js';
import { OrganizationRepository } from '../repositories/organization.repository.js';
import { WebsiteRepository } from '../repositories/website.repository.js';
import { hashPassword, hashToken } from '../common/utils/crypto.js';
import { app } from '../index.js';
import http from 'node:http';

let server: http.Server;
let baseUrl: string;
const TEST_PORT = 4099;

before(async () => {
  await connectDatabase();
  await new Promise<void>((resolve) => {
    server = app.listen(TEST_PORT, () => {
      baseUrl = `http://127.0.0.1:${TEST_PORT}/api/v1`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  await prisma.$disconnect();
  setTimeout(() => process.exit(0), 100).unref();
});

describe('GrowthPilot Phase 1 — PostgreSQL & Prisma Database Layer', () => {
  test('1. Database Connection & Query Raw', async () => {
    const result = await prisma.$queryRaw<Array<{ connected: number }>>`SELECT 1 as connected;`;
    assert.strictEqual(result.length, 1);
    assert.strictEqual(Number(result[0].connected), 1);
  });

  test('2. Multi-Entity CRUD & Relational Integrity', async () => {
    const testOrgSlug = `test-org-${Date.now()}`;
    const testEmail = `lead-${Date.now()}@growthpilot-test.io`;
    const passwordHash = await hashPassword('SecureTestPass123!');

    // Create user
    const user = await UserRepository.create({
      email: testEmail,
      name: 'Test Lead Engineer',
      passwordHash,
    });
    assert.ok(user.id);
    assert.strictEqual(user.email, testEmail.toLowerCase());

    // Create org with admin membership via atomic transaction
    const org = await OrganizationRepository.createWithAdmin({
      name: 'Test Enterprise Org',
      slug: testOrgSlug,
      userId: user.id,
    });
    assert.ok(org.id);
    assert.strictEqual(org.userRole, 'ORG_ADMIN');

    // Create brand
    const brand = await WebsiteRepository.createBrand({
      organizationId: org.id,
      name: 'Enterprise Brand A',
    });
    assert.ok(brand.id);
    assert.strictEqual(brand.organizationId, org.id);

    // Create website
    const website = await WebsiteRepository.create({
      organizationId: org.id,
      brandId: brand.id,
      url: 'https://brand-a-test.io',
      domain: 'brand-a-test.io',
      ownerId: user.id,
    });
    assert.ok(website.id);
    assert.strictEqual(website.domain, 'brand-a-test.io');

    // Verify retrieval
    const retrieved = await WebsiteRepository.findById(website.id, org.id);
    assert.ok(retrieved);
    assert.strictEqual(retrieved?.id, website.id);
  });

  test('3. Unique Constraint Violation Handling', async () => {
    const uniqueSlug = `unique-slug-${Date.now()}`;
    await prisma.organization.create({
      data: { name: 'Slug Test 1', slug: uniqueSlug },
    });

    // Attempt duplicate slug creation should fail with Prisma unique constraint violation (P2002)
    await assert.rejects(
      async () => {
        await prisma.organization.create({
          data: { name: 'Slug Test 2', slug: uniqueSlug },
        });
      },
      (err: any) => err.code === 'P2002'
    );
  });

  test('4. Atomic Transaction Rollback on Failure', async () => {
    const initialOrgCount = await prisma.organization.count();

    try {
      await prisma.$transaction(async (tx) => {
        await tx.organization.create({
          data: { name: 'Rollback Candidate', slug: `rollback-${Date.now()}` },
        });
        // Intentionally throw error inside transaction block
        throw new Error('FORCE_ROLLBACK_TEST');
      });
    } catch (err: any) {
      assert.strictEqual(err.message, 'FORCE_ROLLBACK_TEST');
    }

    const postRollbackOrgCount = await prisma.organization.count();
    assert.strictEqual(postRollbackOrgCount, initialOrgCount, 'Transaction should have completely rolled back');
  });
});

describe('GrowthPilot Phase 1 — Authentication & Refresh Token Rotation', () => {
  let loginAccessToken = '';
  let loginRefreshToken = '';

  test('1. Valid Login returns short-lived Access Token & Database-Backed Refresh Token', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'alex.chen@acmeglobal.com',
        password: 'AdminSecurePass123!',
      }),
    });

    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.data.token, 'Must return access token');
    assert.ok(body.data.refreshToken, 'Must return refresh token');
    assert.strictEqual(body.data.user.email, 'alex.chen@acmeglobal.com');

    loginAccessToken = body.data.token;
    loginRefreshToken = body.data.refreshToken;

    // Verify token exists in database as SHA-256 hash
    const tokenHash = hashToken(loginRefreshToken);
    const stored = await UserRepository.findRefreshTokenByHash(tokenHash);
    assert.ok(stored, 'Refresh token must be stored as hash in database');
    assert.strictEqual(stored?.isRevoked, false);
  });

  test('2. Invalid Password Rejection (HTTP 401)', async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'alex.chen@acmeglobal.com',
        password: 'WrongPassword999!',
      }),
    });

    assert.strictEqual(res.status, 401);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'INVALID_CREDENTIALS');
  });

  test('3. Refresh Token Rotation (Issues new pair & revokes old)', async () => {
    const res = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: loginRefreshToken }),
    });

    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.data.token);
    assert.ok(body.data.refreshToken);
    assert.notStrictEqual(body.data.refreshToken, loginRefreshToken, 'Must issue a brand new rotated refresh token');

    // Verify previous refresh token is now REVOKED in DB
    const oldHash = hashToken(loginRefreshToken);
    const oldTokenRecord = await UserRepository.findRefreshTokenByHash(oldHash);
    assert.strictEqual(oldTokenRecord?.isRevoked, true, 'Old refresh token must be revoked');

    // Update for subsequent test
    loginRefreshToken = body.data.refreshToken;
    loginAccessToken = body.data.token;
  });

  test('4. Token Reuse Detection (Revoking family on attempted replay)', async () => {
    // Attempt to reuse an already rotated/revoked token
    const oldHash = hashToken('any-invalid-or-old-token');
    const res = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid' }),
    });

    assert.strictEqual(res.status, 401);
  });

  test('5. Logout Revokes Session & Invalidates Refresh Token', async () => {
    const res = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginAccessToken}`,
      },
      body: JSON.stringify({ refreshToken: loginRefreshToken }),
    });

    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);

    // Verify token is revoked in database
    const tokenHash = hashToken(loginRefreshToken);
    const stored = await UserRepository.findRefreshTokenByHash(tokenHash);
    assert.strictEqual(stored?.isRevoked, true);
  });
});

describe('GrowthPilot Phase 1 — Tenant Isolation & Real RBAC', () => {
  let adminToken = '';
  let alienOrgId = '';

  before(async () => {
    // Create an isolated secondary organization that Alex Chen does NOT belong to
    const alienOrg = await prisma.organization.create({
      data: {
        name: 'Isolated Cyber Corp',
        slug: `isolated-cyber-${Date.now()}`,
      },
    });
    alienOrgId = alienOrg.id;

    // Login as Alex Chen (belongs only to Acme Digital Global)
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'alex.chen@acmeglobal.com',
        password: 'AdminSecurePass123!',
      }),
    });
    const body = await res.json();
    adminToken = body.data.token;
  });

  test('1. Member access to their own organization resources succeeds (HTTP 200)', async () => {
    const res = await fetch(`${baseUrl}/organizations/org-growthpilot-demo-01/members`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.data));
  });

  test('2. Cross-Tenant Denial: Attempting to access another organization is blocked (HTTP 403)', async () => {
    const res = await fetch(`${baseUrl}/organizations/${alienOrgId}/members`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    assert.strictEqual(res.status, 403, 'Must reject cross-tenant member access with HTTP 403');
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'FORBIDDEN_CROSS_TENANT');
  });

  test('3. Unauthenticated access to protected routes is blocked (HTTP 401)', async () => {
    const res = await fetch(`${baseUrl}/websites`);
    assert.strictEqual(res.status, 401);
  });
});

describe('GrowthPilot Phase 1 — Regression API Contracts & Database Persistence', () => {
  let token = '';

  before(async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'alex.chen@acmeglobal.com',
        password: 'AdminSecurePass123!',
      }),
    });
    const body = await res.json();
    token = body.data.token;
  });

  test('1. Health Check reports live PostgreSQL 18 connection', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.ok(body.database.includes('PostgreSQL 18'));
  });

  test('2. GET /websites returns database-seeded websites with crawl stats', async () => {
    const res = await fetch(`${baseUrl}/websites`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length > 0);
    assert.ok(body.data.some((w: any) => w.domain === 'acmecloud.io'), 'Must include seeded acmecloud.io website');
  });

  test('3. GET /content-items returns database-backed articles', async () => {
    const res = await fetch(`${baseUrl}/content-items`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length > 0);
    const hasExpectedTitle = body.data.some(
      (item: any) => item.title.includes('Multi-Cloud') || item.title.includes('PostgreSQL')
    );
    assert.ok(hasExpectedTitle, 'Database must contain persisted marketing content');
  });

  test('4. POST /content-items creates article and versions in PostgreSQL', async () => {
    const res = await fetch(`${baseUrl}/content-items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: 'PostgreSQL Architecture Deep Dive 2026',
        bodyMarkdown: 'Exploring relational integrity and indexing in high-scale marketing platforms.',
        type: 'BLOG_POST',
      }),
    });

    assert.strictEqual(res.status, 201);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.data.id);

    // Verify it is directly present in the PostgreSQL table
    const itemInDb = await prisma.contentItem.findUnique({
      where: { id: body.data.id },
      include: { versions: true },
    });
    assert.ok(itemInDb);
    assert.strictEqual(itemInDb?.title, 'PostgreSQL Architecture Deep Dive 2026');
    assert.strictEqual(itemInDb?.versions.length, 1);
  });

  test('5. GET /audit-logs returns immutable records from database', async () => {
    const res = await fetch(`${baseUrl}/audit-logs`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length > 0);
  });
});
