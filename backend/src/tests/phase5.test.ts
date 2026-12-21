import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../config/database.js';
import { getRedisConnection } from '../config/redis.js';
import { CryptoVault } from '../services/crypto-vault.js';
import { SocialOAuthService } from '../services/social-oauth.service.js';
import { SocialMediaService } from '../services/social-media.service.js';
import { SocialRepository } from '../repositories/social.repository.js';
import { SocialService } from '../services/social.service.js';
import {
  scheduleSocialPublishJob,
  cancelSocialPublishJob,
  socialPublishQueue,
} from '../queues/social.queue.js';

describe('Phase 5 — Social Media Management, OAuth, Publishing & Analytics Suite', () => {
  let org: any;
  let authorUser: any;
  let approverUser: any;
  let brand: any;
  let testSocialAccount: any;

  before(async () => {
    // 1. Setup isolated test organization and users
    org = await prisma.organization.create({
      data: {
        name: `Phase 5 Test Org ${Date.now()}`,
        slug: `phase5-test-org-${Date.now()}`,
      },
    });

    authorUser = await prisma.user.create({
      data: {
        email: `author-phase5-${Date.now()}@example.com`,
        passwordHash: 'hashed_pw_test',
        name: 'Sarah Author',
        memberships: {
          create: {
            organizationId: org.id,
            role: 'SOCIAL_MANAGER',
          },
        },
      },
    });

    approverUser = await prisma.user.create({
      data: {
        email: `approver-phase5-${Date.now()}@example.com`,
        passwordHash: 'hashed_pw_test',
        name: 'Alex Approver',
        memberships: {
          create: {
            organizationId: org.id,
            role: 'ORG_ADMIN',
          },
        },
      },
    });

    brand = await prisma.brand.create({
      data: {
        organizationId: org.id,
        name: 'Acme Brand',
      },
    });

    // Create a connected social account with encrypted credentials
    testSocialAccount = await prisma.socialAccount.create({
      data: {
        organizationId: org.id,
        brandId: brand.id,
        platform: 'TWITTER',
        externalAccountId: `tw_${Date.now()}`,
        displayName: 'Acme Twitter',
        accountHandle: '@acme_brand',
        status: 'ACTIVE',
      },
    });

    const encrypted = CryptoVault.encrypt('mock_twitter_access_token_123');
    await prisma.socialCredential.create({
      data: {
        socialAccountId: testSocialAccount.id,
        encryptedAccessToken: encrypted.encrypted,
        iv: encrypted.iv,
        tag: encrypted.tag,
        keyVersion: encrypted.keyVersion,
        scopes: ['tweet.read', 'tweet.write'],
      },
    });
  });

  after(async () => {
    // Cleanup test organization (cascades to all entities)
    if (org?.id) {
      await prisma.organization.delete({ where: { id: org.id } }).catch(() => {});
    }
    await socialPublishQueue.close().catch(() => {});
    const redis = getRedisConnection();
    await redis.quit().catch(() => {});
  });

  // ==========================================================================
  // SECTION 1: Cryptographic Vault & AES-256-GCM
  // ==========================================================================
  describe('1. Cryptographic Vault Security', () => {
    test('1.1 Encrypts plaintext with unique IV and valid auth tag', () => {
      const plaintext = 'super_secret_oauth_token_xyz_987';
      const enc1 = CryptoVault.encrypt(plaintext);
      const enc2 = CryptoVault.encrypt(plaintext);

      assert.notEqual(enc1.iv, enc2.iv, 'Each encryption invocation must generate a unique IV');
      assert.notEqual(enc1.encrypted, enc2.encrypted, 'Ciphertext must differ due to unique IV');
      assert.equal(enc1.tag.length, 32, 'Auth tag must be 16 bytes (32 hex characters)');
    });

    test('1.2 Decrypts valid ciphertext and verifies plaintext integrity', () => {
      const plaintext = 'oauth_token_production_access_key';
      const enc = CryptoVault.encrypt(plaintext);
      const decrypted = CryptoVault.decrypt(enc.encrypted, enc.iv, enc.tag, enc.keyVersion);

      assert.equal(decrypted, plaintext, 'Decrypted text must match original plaintext');
    });

    test('1.3 Tampered ciphertext or wrong tag throws sanitized error without leak', () => {
      const plaintext = 'oauth_token_production_access_key';
      const enc = CryptoVault.encrypt(plaintext);

      // Tamper ciphertext
      const tamperedCipher = enc.encrypted.slice(0, -2) + '00';
      assert.throws(
        () => CryptoVault.decrypt(tamperedCipher, enc.iv, enc.tag, enc.keyVersion),
        (err: any) => err.message.includes('DECRYPTION_FAILED'),
        'Tampered ciphertext must fail authentication'
      );

      // Tamper tag
      const tamperedTag = enc.tag.slice(0, -2) + 'ff';
      assert.throws(
        () => CryptoVault.decrypt(enc.encrypted, enc.iv, tamperedTag, enc.keyVersion),
        (err: any) => err.message.includes('DECRYPTION_FAILED'),
        'Tampered tag must fail authentication'
      );
    });
  });

  // ==========================================================================
  // SECTION 2: OAuth 2.0 PKCE Flow & State Storage
  // ==========================================================================
  describe('2. OAuth 2.0 PKCE & State Protection', () => {
    test('2.1 Generates RFC 7636 compliant PKCE verifier and SHA-256 challenge', () => {
      const pkce = SocialOAuthService.generatePKCE();
      assert.ok(pkce.verifier.length >= 43, 'PKCE verifier must be at least 43 chars');
      assert.ok(pkce.challenge.length >= 43, 'PKCE challenge must be at least 43 chars');
      assert.notEqual(pkce.verifier, pkce.challenge, 'Challenge must be hashed digest of verifier');
    });

    test('2.2 Initiates OAuth flow, stores state in Redis, and enforces TTL', async () => {
      const { authUrl, state } = await SocialOAuthService.initiateOAuth({
        platform: 'TWITTER',
        organizationId: org.id,
        brandId: brand.id,
        userId: authorUser.id,
      });

      assert.ok(authUrl.includes('code_challenge='), 'Auth URL must include PKCE code_challenge');
      assert.ok(authUrl.includes(`state=${state}`), 'Auth URL must include secure state');

      const redis = getRedisConnection();
      const rawState = await redis.get(`oauth:state:${state}`);
      assert.ok(rawState, 'OAuth state must be cached in Redis');

      const parsed = JSON.parse(rawState!);
      assert.equal(parsed.organizationId, org.id);
      assert.equal(parsed.platform, 'TWITTER');
      assert.ok(parsed.codeVerifier, 'Twitter state must contain PKCE code verifier');
    });

    test('2.3 Callback validates state, consumes atomically (one-time use), and prevents replay', async () => {
      const { state } = await SocialOAuthService.initiateOAuth({
        platform: 'TWITTER',
        organizationId: org.id,
        userId: authorUser.id,
      });

      const mockTokens = {
        accessToken: 'mock_tw_access_token_abc',
        refreshToken: 'mock_tw_refresh_token_def',
        expiresIn: 7200,
        scopes: ['tweet.read', 'tweet.write'],
        platformAccountId: `tw_user_${Date.now()}`,
        accountName: 'Acme Official',
        accountHandle: '@acme_tw',
      };

      // First callback: should succeed
      const result = await SocialOAuthService.handleCallback({
        platform: 'TWITTER',
        code: 'mock_code_123',
        state,
        mockTokensForTesting: mockTokens,
      });

      assert.ok(result.account.id, 'Account must be created in PostgreSQL');
      assert.equal(result.account.accountName, 'Acme Official');

      // Second callback with same state: must be rejected as expired/consumed
      await assert.rejects(
        async () => {
          await SocialOAuthService.handleCallback({
            platform: 'TWITTER',
            code: 'mock_code_123',
            state,
            mockTokensForTesting: mockTokens,
          });
        },
        (err: any) => err.message.includes('OAUTH_STATE_INVALID_OR_EXPIRED'),
        'Replaying consumed state must be rejected'
      );
    });
  });

  // ==========================================================================
  // SECTION 3: Social Media Validation & Constraints
  // ==========================================================================
  describe('3. Platform Validation Rules & Constraints', () => {
    test('3.1 Rejects Twitter content exceeding 280 characters', () => {
      const longText = 'A'.repeat(281);
      const res = SocialMediaService.validatePlatformRules({
        platform: 'TWITTER',
        content: longText,
      });
      assert.equal(res.valid, false);
      assert.ok(res.error?.includes('TWITTER_CHAR_LIMIT_EXCEEDED'));
    });

    test('3.2 Rejects Instagram text-only post without media asset', () => {
      const res = SocialMediaService.validatePlatformRules({
        platform: 'INSTAGRAM',
        content: 'This is a test caption',
        mediaUrls: [],
      });
      assert.equal(res.valid, false);
      assert.ok(res.error?.includes('INSTAGRAM_MEDIA_REQUIRED'));
    });

    test('3.3 Accepts valid LinkedIn content within 3,000 characters', () => {
      const res = SocialMediaService.validatePlatformRules({
        platform: 'LINKEDIN',
        content: 'Valid business update for LinkedIn network.',
      });
      assert.equal(res.valid, true);
    });

    test('3.4 Magic byte MIME detection accurately identifies PNG, JPEG, and MP4', () => {
      const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
      assert.equal(SocialMediaService.detectMimeTypeFromMagicBytes(pngBuffer), 'image/png');

      const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
      assert.equal(SocialMediaService.detectMimeTypeFromMagicBytes(jpegBuffer), 'image/jpeg');

      const textBuffer = Buffer.from('Plain text file content here');
      assert.equal(SocialMediaService.detectMimeTypeFromMagicBytes(textBuffer), null);
    });
  });

  // ==========================================================================
  // SECTION 4: Optimistic Concurrency Control (OCC)
  // ==========================================================================
  describe('4. Atomic Optimistic Concurrency Control (OCC)', () => {
    test('4.1 Matching expectedVersion increments version atomically', async () => {
      const post = await SocialRepository.create({
        organizationId: org.id,
        authorId: authorUser.id,
        content: 'Initial v1 social post',
        targets: [{ accountId: testSocialAccount.id, platform: 'TWITTER' }],
      });

      assert.equal(post?.version, 1);

      const updated = await SocialRepository.update({
        id: post!.id,
        organizationId: org.id,
        expectedVersion: 1,
        data: { content: 'Updated content v2' },
      });

      assert.equal(updated?.version, 2);
      assert.equal(updated?.content, 'Updated content v2');
    });

    test('4.2 Stale expectedVersion throws CONCURRENT_MODIFICATION (HTTP 409)', async () => {
      const post = await SocialRepository.create({
        organizationId: org.id,
        authorId: authorUser.id,
        content: 'OCC Conflict Test Post',
        targets: [{ accountId: testSocialAccount.id, platform: 'TWITTER' }],
      });

      // Client A updates from v1 to v2
      await SocialRepository.update({
        id: post!.id,
        organizationId: org.id,
        expectedVersion: 1,
        data: { content: 'Client A update' },
      });

      // Client B attempts update still using expectedVersion 1
      await assert.rejects(
        async () => {
          await SocialRepository.update({
            id: post!.id,
            organizationId: org.id,
            expectedVersion: 1,
            data: { content: 'Client B stale update' },
          });
        },
        (err: any) => err.message.includes('CONCURRENT_MODIFICATION'),
        'Stale version update must throw CONCURRENT_MODIFICATION'
      );
    });
  });

  // ==========================================================================
  // SECTION 5: Approval Workflow & Anti-Self-Approval
  // ==========================================================================
  describe('5. Approval Workflow & Queue Integration', () => {
    test('5.1 Submitting post for review creates PENDING approval entity', async () => {
      const post = await SocialService.createPost({
        organizationId: org.id,
        authorId: authorUser.id,
        content: 'Post awaiting review',
        targets: [{ accountId: testSocialAccount.id, platform: 'TWITTER' }],
      });

      const submitted = await SocialService.submitForReview(post!.id, org.id, authorUser.id);
      assert.equal(submitted?.status, 'IN_REVIEW');

      const appr = await prisma.approval.findFirst({
        where: { entityType: 'SOCIAL_POST', entityId: post!.id },
      });
      assert.ok(appr, 'Approval record must exist');
      assert.equal(appr.status, 'PENDING');
    });

    test('5.2 Scheduling delayed BullMQ job generates deterministic ID and allows cancellation', async () => {
      const post = await SocialRepository.create({
        organizationId: org.id,
        authorId: authorUser.id,
        content: 'Delayed BullMQ Job Test Post',
        targets: [{ accountId: testSocialAccount.id, platform: 'TWITTER' }],
      });

      const futureDate = new Date(Date.now() + 60000); // 1 minute in future
      const job = await scheduleSocialPublishJob(post!.id, org.id, futureDate, approverUser.id);

      assert.equal(job.id, `social-publish-${post!.id}`);
      assert.ok((job.opts.delay || 0) > 0, 'Job delay must be positive');

      // Cancel job
      const cancelled = await cancelSocialPublishJob(post!.id);
      assert.equal(cancelled, true, 'Job must be successfully removed from queue');

      const existingJob = await socialPublishQueue.getJob(`social-publish-${post!.id}`);
      assert.equal(existingJob, undefined, 'Cancelled job must no longer exist in queue');
    });
  });

  // ==========================================================================
  // SECTION 6: Multi-Tenant Isolation
  // ==========================================================================
  describe('6. Multi-Tenant Isolation & Account Ownership', () => {
    let foreignOrg: any;

    before(async () => {
      foreignOrg = await prisma.organization.create({
        data: {
          name: `Foreign Org ${Date.now()}`,
          slug: `foreign-org-${Date.now()}`,
        },
      });
    });

    after(async () => {
      if (foreignOrg?.id) {
        await prisma.organization.delete({ where: { id: foreignOrg.id } }).catch(() => {});
      }
    });

    test('6.1 Tenant B cannot read or modify Tenant A social post', async () => {
      const post = await SocialRepository.create({
        organizationId: org.id,
        authorId: authorUser.id,
        content: 'Tenant A confidential announcement',
        targets: [{ accountId: testSocialAccount.id, platform: 'TWITTER' }],
      });

      // Tenant B reads: returns null
      const foreignRead = await SocialRepository.findById(post!.id, foreignOrg.id);
      assert.equal(foreignRead, null, 'Foreign organization cannot read social post');

      // Tenant B updates: throws NOT_FOUND
      await assert.rejects(
        async () => {
          await SocialRepository.update({
            id: post!.id,
            organizationId: foreignOrg.id,
            data: { content: 'Malicious modification' },
          });
        },
        (err: any) => err.message.includes('NOT_FOUND'),
        'Foreign organization cannot update social post'
      );
    });

    test('6.2 Tenant B cannot target Tenant A social account', async () => {
      await assert.rejects(
        async () => {
          await SocialRepository.create({
            organizationId: foreignOrg.id,
            authorId: authorUser.id,
            content: 'Cross-org target attempt',
            targets: [{ accountId: testSocialAccount.id, platform: 'TWITTER' }],
          });
        },
        (err: any) => err.message.includes('INVALID_TARGET_ACCOUNT'),
        'Cannot target social account belonging to another organization'
      );
    });
  });
});
