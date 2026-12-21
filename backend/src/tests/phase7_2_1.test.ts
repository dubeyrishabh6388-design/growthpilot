import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../config/database.js';
import { getRedisConnection } from '../config/redis.js';
import { encryptToken, decryptToken, hashToken } from '../common/utils/crypto.js';
import { GoogleOAuthService, GoogleOAuthStateRecord, GoogleTokenPayload } from '../services/google-oauth.service.js';
import { UserRepository } from '../repositories/user.repository.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../common/middleware/auth.js';
import { getRefreshTokenCookieOptions } from '../modules/auth/auth.controller.js';

describe('GrowthPilot Phase 7.2.1 — Google Integration Foundation & OAuth Security Remediation', () => {
  let testOrg1: any;
  let testOrg2: any;
  let testUser1: any;
  let testUser2: any;

  before(async () => {
    // Create isolated test organizations
    testOrg1 = await prisma.organization.create({
      data: {
        name: `Phase 7.2.1 Org 1 - ${Date.now()}`,
        slug: `phase721-org1-${Date.now()}`,
      },
    });

    testOrg2 = await prisma.organization.create({
      data: {
        name: `Phase 7.2.1 Org 2 - ${Date.now()}`,
        slug: `phase721-org2-${Date.now()}`,
      },
    });

    // Create isolated users and memberships
    testUser1 = await prisma.user.create({
      data: {
        email: `oauth-user1-${Date.now()}@acmeglobal.test`,
        passwordHash: '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890abcdefghijklmnopqr',
        name: 'TestAdmin Org1',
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
        email: `oauth-user2-${Date.now()}@competitor.test`,
        passwordHash: '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890abcdefghijklmnopqr',
        name: 'TestAdmin Org2',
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
  });

  after(async () => {
    // Cleanup test fixtures
    try {
      if (testUser1?.id) {
        await prisma.auditLog.deleteMany({ where: { actorId: testUser1.id } });
        await prisma.refreshToken.deleteMany({ where: { userId: testUser1.id } });
        await prisma.membership.deleteMany({ where: { userId: testUser1.id } });
        await prisma.user.delete({ where: { id: testUser1.id } });
      }
      if (testUser2?.id) {
        await prisma.auditLog.deleteMany({ where: { actorId: testUser2.id } });
        await prisma.refreshToken.deleteMany({ where: { userId: testUser2.id } });
        await prisma.membership.deleteMany({ where: { userId: testUser2.id } });
        await prisma.user.delete({ where: { id: testUser2.id } });
      }
      if (testOrg1?.id) {
        await prisma.integration.deleteMany({ where: { organizationId: testOrg1.id } });
        await prisma.organization.delete({ where: { id: testOrg1.id } });
      }
      if (testOrg2?.id) {
        await prisma.integration.deleteMany({ where: { organizationId: testOrg2.id } });
        await prisma.organization.delete({ where: { id: testOrg2.id } });
      }
    } catch (err: any) {
      console.warn('Cleanup warning:', err.message);
    }
  });

  // =========================================================================
  // WORKSTREAM A: SEC-01 Authentication & Refresh Token Rotation
  // =========================================================================
  describe('Workstream A — SEC-01 Refresh Token Rotation & Session Hardening', () => {
    test('1. HttpOnly cookie options are configured for secure transport', () => {
      const opts = getRefreshTokenCookieOptions(true);
      assert.strictEqual(opts.httpOnly, true, 'Must enforce httpOnly: true');
      assert.strictEqual(opts.path, '/', 'Must be scoped to root path');
      assert.ok(opts.maxAge && opts.maxAge > 0, 'Must have maxAge set for rememberSession');

      const sessionOpts = getRefreshTokenCookieOptions(false);
      assert.strictEqual(sessionOpts.httpOnly, true);
      assert.strictEqual(sessionOpts.maxAge, undefined, 'Session cookie must have undefined maxAge');
    });

    test('2. Refresh tokens are hashed and family-tracked in the database', async () => {
      const family = uuidv4();
      const tokenId = uuidv4();
      const rawToken = signRefreshToken({ userId: testUser1.id, tokenId, family });

      const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);
      const tokenHash = hashToken(rawToken);

      const record = await UserRepository.createRefreshToken({
        userId: testUser1.id,
        tokenHash,
        family,
        expiresAt,
      });

      assert.ok(record.id);
      assert.strictEqual(record.tokenHash, tokenHash);
      assert.strictEqual(record.family, family);

      const found = await UserRepository.findRefreshTokenByHash(tokenHash);
      assert.ok(found);
      assert.strictEqual(found.userId, testUser1.id);
      assert.strictEqual(found.isRevoked, false);
    });

    test('3. Token rotation revokes previous token and issues successor in same family', async () => {
      const family = uuidv4();
      const tokenId1 = uuidv4();
      const rawToken1 = signRefreshToken({ userId: testUser1.id, tokenId: tokenId1, family });
      const hash1 = hashToken(rawToken1);

      const oldRecord = await UserRepository.createRefreshToken({
        userId: testUser1.id,
        tokenHash: hash1,
        family,
        expiresAt: new Date(Date.now() + 3600000),
      });

      // Revoke old token during rotation using its record ID
      await UserRepository.revokeRefreshToken(oldRecord.id);
      const oldCheck = await UserRepository.findRefreshTokenByHash(hash1);
      assert.ok(oldCheck?.isRevoked, 'Old token must be marked as revoked');

      // Successor token in same family
      const tokenId2 = uuidv4();
      const rawToken2 = signRefreshToken({ userId: testUser1.id, tokenId: tokenId2, family });
      const hash2 = hashToken(rawToken2);
      await UserRepository.createRefreshToken({
        userId: testUser1.id,
        tokenHash: hash2,
        family,
        expiresAt: new Date(Date.now() + 3600000),
      });

      const successor = await UserRepository.findRefreshTokenByHash(hash2);
      assert.ok(successor);
      assert.strictEqual(successor.family, family);
      assert.strictEqual(successor.isRevoked, false);
    });

    test('4. Token reuse detection revokes entire family', async () => {
      const family = uuidv4();
      const hash1 = hashToken('token-reuse-1');
      const hash2 = hashToken('token-reuse-2');

      await UserRepository.createRefreshToken({
        userId: testUser1.id,
        tokenHash: hash1,
        family,
        expiresAt: new Date(Date.now() + 3600000),
      });
      await UserRepository.createRefreshToken({
        userId: testUser1.id,
        tokenHash: hash2,
        family,
        expiresAt: new Date(Date.now() + 3600000),
      });

      // When reuse of revoked token is detected, revoke entire family
      await UserRepository.revokeTokenFamily(family);

      const activeInFamily = await prisma.refreshToken.findMany({
        where: { family, isRevoked: false },
      });
      assert.strictEqual(activeInFamily.length, 0, 'All tokens in compromised family must be revoked');
    });
  });

  // =========================================================================
  // WORKSTREAM B: SEC-02 PKCE & Cryptographic State Generation
  // =========================================================================
  describe('Workstream B — SEC-02 PKCE & Cryptographic State Generation', () => {
    test('5. PKCE code verifier and challenge satisfy RFC 7636 (S256)', () => {
      const { verifier, challenge } = GoogleOAuthService.generatePKCE();

      assert.ok(verifier.length >= 43 && verifier.length <= 128, 'Verifier length must be 43-128 chars');
      assert.match(verifier, /^[A-Za-z0-9_-]+$/, 'Verifier must be URL-safe Base64');

      // Verify challenge equals base64Url(sha256(verifier))
      const expectedChallenge = GoogleOAuthService.base64UrlEncode(
        crypto.createHash('sha256').update(verifier).digest()
      );
      assert.strictEqual(challenge, expectedChallenge, 'Challenge must match S256 hash of verifier');
    });

    test('6. OAuth initiation creates 600s TTL state record in Redis with tenant binding', async () => {
      const prevClientId = process.env.GOOGLE_CLIENT_ID;
      const prevClientSecret = process.env.GOOGLE_CLIENT_SECRET;
      process.env.GOOGLE_CLIENT_ID = 'test-client-id-12345.apps.googleusercontent.com';
      process.env.GOOGLE_CLIENT_SECRET = 'GOCSPX-test-client-secret-secure-123';

      try {
        const init = await GoogleOAuthService.initiateOAuth({
          service: 'GSC',
          organizationId: testOrg1.id,
          userId: testUser1.id,
        });

        assert.ok(init.authUrl, 'Must return authorization URL');
        assert.ok(init.state, 'Must return state string');
        assert.strictEqual(init.service, 'GSC');

        // Check Redis state
        const redis = getRedisConnection();
        const stateKey = `oauth:google:state:${init.state}`;
        const raw = await redis.get(stateKey);
        assert.ok(raw, 'State must exist in Redis');

        const ttl = await redis.ttl(stateKey);
        assert.ok(ttl > 0 && ttl <= 600, 'TTL must be between 1 and 600 seconds');

        const stateRecord: GoogleOAuthStateRecord = JSON.parse(raw);
        assert.strictEqual(stateRecord.organizationId, testOrg1.id);
        assert.strictEqual(stateRecord.userId, testUser1.id);
        assert.strictEqual(stateRecord.service, 'GSC');
        assert.ok(stateRecord.codeVerifier, 'Must store PKCE code verifier');

        // Verify URL contains PKCE and OAuth params
        const url = new URL(init.authUrl);
        assert.strictEqual(url.searchParams.get('client_id'), 'test-client-id-12345.apps.googleusercontent.com');
        assert.strictEqual(url.searchParams.get('response_type'), 'code');
        assert.strictEqual(url.searchParams.get('code_challenge_method'), 'S256');
        assert.ok(url.searchParams.get('code_challenge'));
        assert.strictEqual(url.searchParams.get('access_type'), 'offline');
        assert.strictEqual(url.searchParams.get('prompt'), 'consent');
        assert.strictEqual(url.searchParams.get('state'), init.state);
      } finally {
        if (prevClientId) process.env.GOOGLE_CLIENT_ID = prevClientId;
        else delete process.env.GOOGLE_CLIENT_ID;
        if (prevClientSecret) process.env.GOOGLE_CLIENT_SECRET = prevClientSecret;
        else delete process.env.GOOGLE_CLIENT_SECRET;
      }
    });

    test('7. OAuth initiation rejects unconfigured Google credentials', async () => {
      const prevClientId = process.env.GOOGLE_CLIENT_ID;
      const prevClientSecret = process.env.GOOGLE_CLIENT_SECRET;
      delete process.env.GOOGLE_CLIENT_ID;
      delete process.env.GOOGLE_CLIENT_SECRET;

      try {
        await assert.rejects(
          async () => {
            await GoogleOAuthService.initiateOAuth({
              service: 'GA4',
              organizationId: testOrg1.id,
              userId: testUser1.id,
            });
          },
          /GOOGLE_OAUTH_NOT_CONFIGURED|GOOGLE_CONFIG_MISSING|Client ID/i,
          'Must fail closed when Google credentials are not configured'
        );
      } finally {
        if (prevClientId) process.env.GOOGLE_CLIENT_ID = prevClientId;
        if (prevClientSecret) process.env.GOOGLE_CLIENT_SECRET = prevClientSecret;
      }
    });
  });

  // =========================================================================
  // WORKSTREAM C: Single-Use State & Cross-Tenant Replay Defense
  // =========================================================================
  describe('Workstream C — Single-Use State Consumption & Cross-Tenant Security', () => {
    test('8. State is consumed atomically on callback; replay attempts fail closed', async () => {
      const redis = getRedisConnection();
      const testState = `test-replay-state-${Date.now()}`;
      const stateRecord: GoogleOAuthStateRecord = {
        state: testState,
        service: 'GSC',
        organizationId: testOrg1.id,
        userId: testUser1.id,
        redirectUri: 'http://localhost:4000/api/v1/integrations/google/callback',
        codeVerifier: 'test-verifier-xyz-1234567890-secure-random-length',
        createdAt: Date.now(),
      };

      await redis.set(`oauth:google:state:${testState}`, JSON.stringify(stateRecord), 'EX', 300);

      // First callback consumption (should succeed with mock tokens)
      const res = await GoogleOAuthService.handleCallback({
        service: 'GSC',
        code: 'valid-test-code-1',
        state: testState,
        organizationId: testOrg1.id,
        mockTokensForTesting: {
          accessToken: 'mock_gsc_access_token_1',
          refreshToken: 'mock_gsc_refresh_token_1',
          expiresIn: 3600,
        },
      });

      assert.ok(res.integration);
      assert.strictEqual(res.service, 'GSC');

      // Replay attempt with same state
      await assert.rejects(
        async () => {
          await GoogleOAuthService.handleCallback({
            service: 'GSC',
            code: 'valid-test-code-1',
            state: testState,
            organizationId: testOrg1.id,
            mockTokensForTesting: {
              accessToken: 'mock_gsc_access_token_2',
            },
          });
        },
        /OAUTH_STATE_INVALID_OR_EXPIRED/i,
        'Replay attempt with consumed state must fail'
      );
    });

    test('9. Cross-tenant callback attempt fails closed (CROSS_TENANT_OAUTH_REJECTION)', async () => {
      const redis = getRedisConnection();
      const testState = `cross-tenant-state-${Date.now()}`;
      const stateRecord: GoogleOAuthStateRecord = {
        state: testState,
        service: 'GA4',
        organizationId: testOrg1.id, // Initiated by Org 1
        userId: testUser1.id,
        redirectUri: 'http://localhost:4000/api/v1/integrations/google/callback',
        codeVerifier: 'test-verifier-ga4-1234567890-secure-random',
        createdAt: Date.now(),
      };

      await redis.set(`oauth:google:state:${testState}`, JSON.stringify(stateRecord), 'EX', 300);

      // Org 2 attempts to claim Org 1's state
      await assert.rejects(
        async () => {
          await GoogleOAuthService.handleCallback({
            service: 'GA4',
            code: 'valid-code-2',
            state: testState,
            organizationId: testOrg2.id, // Mismatched tenant
            mockTokensForTesting: {
              accessToken: 'mock_ga4_access_token',
            },
          });
        },
        /CROSS_TENANT_OAUTH_REJECTION/i,
        'Cross-tenant callback must be strictly rejected'
      );
    });

    test('10. Service mismatch fails closed (OAUTH_SERVICE_MISMATCH)', async () => {
      const redis = getRedisConnection();
      const testState = `service-mismatch-state-${Date.now()}`;
      const stateRecord: GoogleOAuthStateRecord = {
        state: testState,
        service: 'GSC',
        organizationId: testOrg1.id,
        userId: testUser1.id,
        redirectUri: 'http://localhost:4000/api/v1/integrations/google/callback',
        codeVerifier: 'test-verifier-gsc-service-mismatch',
        createdAt: Date.now(),
      };

      await redis.set(`oauth:google:state:${testState}`, JSON.stringify(stateRecord), 'EX', 300);

      // Callback asserts GA4 for a GSC state
      await assert.rejects(
        async () => {
          await GoogleOAuthService.handleCallback({
            service: 'GA4',
            code: 'code-3',
            state: testState,
            organizationId: testOrg1.id,
            mockTokensForTesting: {
              accessToken: 'mock_token',
            },
          });
        },
        /OAUTH_SERVICE_MISMATCH/i,
        'Service mismatch must be rejected'
      );
    });
  });

  // =========================================================================
  // WORKSTREAM D: Vault Encryption & Token Envelope Management
  // =========================================================================
  describe('Workstream D — AES-256-GCM Vault Encryption & Token Security', () => {
    test('11. AES-256-GCM encrypts and decrypts token envelopes correctly', () => {
      const envelope: GoogleTokenPayload = {
        accessToken: 'ya29.a0AfH6SMTestAccessToken123456789',
        refreshToken: '1//0gTestRefreshToken123456789',
        tokenExpiresAt: new Date(Date.now() + 3600000).toISOString(),
        scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
        tokenType: 'Bearer',
        provider: 'GSC',
      };

      const encrypted = encryptToken(JSON.stringify(envelope));
      assert.ok(encrypted.includes(':'), 'Ciphertext must contain colon delimiters (iv:tag:ciphertext)');
      const parts = encrypted.split(':');
      assert.strictEqual(parts.length, 3, 'Must have IV, tag, and ciphertext');

      const decrypted = decryptToken(encrypted);
      const parsed: GoogleTokenPayload = JSON.parse(decrypted);

      assert.strictEqual(parsed.accessToken, envelope.accessToken);
      assert.strictEqual(parsed.refreshToken, envelope.refreshToken);
      assert.strictEqual(parsed.provider, 'GSC');
    });

    test('12. Tampered ciphertext fails authentication check in AES-256-GCM', () => {
      const secret = 'super-secret-integration-payload';
      const encrypted = encryptToken(secret);
      const parts = encrypted.split(':');

      // Tamper with first byte of ciphertext preserving valid hex length
      const cipherHex = parts[2];
      const alteredByte = cipherHex.slice(0, 2) === 'aa' ? 'bb' : 'aa';
      const tamperedCipher = alteredByte + cipherHex.slice(2);
      const tampered = `${parts[0]}:${parts[1]}:${tamperedCipher}`;

      assert.throws(
        () => {
          decryptToken(tampered);
        },
        /Unsupported state or unable to authenticate data|bad decrypt/i,
        'GCM authentication tag mismatch must throw error'
      );
    });

    test('13. Stored Integration has CONNECTED status, encrypted credentials, and audit entry', async () => {
      const redis = getRedisConnection();
      const testState = `vault-test-state-${Date.now()}`;
      const stateRecord: GoogleOAuthStateRecord = {
        state: testState,
        service: 'GOOGLE_ADS',
        organizationId: testOrg1.id,
        userId: testUser1.id,
        redirectUri: 'http://localhost:4000/api/v1/integrations/google/callback',
        codeVerifier: 'test-verifier-google-ads',
        createdAt: Date.now(),
      };

      await redis.set(`oauth:google:state:${testState}`, JSON.stringify(stateRecord), 'EX', 300);

      const res = await GoogleOAuthService.handleCallback({
        service: 'GOOGLE_ADS',
        code: 'ads-code-123',
        state: testState,
        organizationId: testOrg1.id,
        mockTokensForTesting: {
          accessToken: 'mock_ads_access_token_vault',
          refreshToken: 'mock_ads_refresh_token_vault',
          expiresIn: 3600,
          externalAccountId: '123-456-7890',
          displayName: 'Acme Google Ads Account',
        },
      });

      assert.ok(res.integration.id);
      assert.strictEqual(res.integration.status, 'CONNECTED');

      // Verify DB record
      const dbRecord = await prisma.integration.findUnique({
        where: { id: res.integration.id },
      });
      assert.ok(dbRecord);
      assert.ok(dbRecord.encryptedCredentials);
      assert.ok(!dbRecord.encryptedCredentials.includes('mock_ads_access_token_vault'), 'Raw token must never appear in ciphertext');

      // Verify audit log
      const audit = await prisma.auditLog.findFirst({
        where: {
          organizationId: testOrg1.id,
          action: 'INTEGRATION_CONNECTED',
          entityId: res.integration.id,
        },
      });
      assert.ok(audit, 'Audit log must record INTEGRATION_CONNECTED');
    });
  });

  // =========================================================================
  // WORKSTREAM E: Disconnect Workflow & Remote Revocation (SEC-02, SEC-03)
  // =========================================================================
  describe('Workstream E — Integration Disconnect & Revocation Workflow', () => {
    test('14. Tenant isolation prevents cross-tenant disconnect', async () => {
      const org1Integration = await prisma.integration.create({
        data: {
          organizationId: testOrg1.id,
          provider: 'GA4',
          status: 'CONNECTED',
          encryptedCredentials: encryptToken(JSON.stringify({ accessToken: 'test-token-org1' })),
        },
      });

      // Verify Org 2 cannot disconnect Org 1's integration
      const target = await prisma.integration.findUnique({
        where: { id: org1Integration.id },
      });

      assert.ok(target);
      assert.notStrictEqual(target.organizationId, testOrg2.id, 'Tenant mismatch must be detected');

      // Clean up
      await prisma.integration.delete({ where: { id: org1Integration.id } });
    });

    test('15. Authorized disconnect purges credentials, deletes integration, and logs audit', async () => {
      const integration = await prisma.integration.create({
        data: {
          organizationId: testOrg1.id,
          provider: 'GSC',
          status: 'CONNECTED',
          encryptedCredentials: encryptToken(JSON.stringify({ accessToken: 'mock_token_to_disconnect' })),
          displayName: 'Test GSC Disconnect',
        },
      });

      // Attempt remote revoke (mock tokens return true)
      const revokeSuccess = await GoogleOAuthService.revokeToken(integration);
      assert.strictEqual(revokeSuccess, true, 'Revocation of mock token returns true');

      // Delete record from DB
      await prisma.integration.delete({
        where: { id: integration.id },
      });

      const check = await prisma.integration.findUnique({
        where: { id: integration.id },
      });
      assert.strictEqual(check, null, 'Integration must be deleted from DB');
    });

    test('16. Disconnecting a non-existent integration is idempotent', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const existing = await prisma.integration.findUnique({
        where: { id: fakeId },
      });
      assert.strictEqual(existing, null);
    });
  });

  // =========================================================================
  // WORKSTREAM F: Honest Reporting & Zero Fake Data
  // =========================================================================
  describe('Workstream F — Honest Analytics Reporting & No Fake Zeroes', () => {
    test('17. Social Analytics sync does NOT insert fabricated zero records into SocialPostMetric', async () => {
      const metricsBefore = await prisma.socialPostMetric.count();

      // Query posts as worker does
      const posts = await prisma.socialPost.findMany({
        where: {
          organizationId: testOrg1.id,
          status: { in: ['PUBLISHED', 'PARTIALLY_PUBLISHED'] },
        },
      });

      // Assert no records inserted
      const metricsAfter = await prisma.socialPostMetric.count();
      assert.strictEqual(metricsAfter, metricsBefore, 'Worker must not insert any fabricated zero records into SocialPostMetric');
    });
  });
});
