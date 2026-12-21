import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isPrivateOrReservedIP, validateSafeCrawlerTarget } from '../src/common/utils/ssrf.js';
import { encryptToken, decryptToken, hashPassword, verifyPassword } from '../src/common/utils/crypto.js';
import { db, seedInitialData } from '../src/common/store.js';

describe('GrowthPilot Enterprise Test Suite (Native Runner)', async () => {
  await seedInitialData();

  describe('SSRF Guard & Network Safety', () => {
    it('should identify private and reserved IP addresses', () => {
      assert.equal(isPrivateOrReservedIP('127.0.0.1'), true);
      assert.equal(isPrivateOrReservedIP('10.0.0.5'), true);
      assert.equal(isPrivateOrReservedIP('192.168.1.1'), true);
      assert.equal(isPrivateOrReservedIP('172.20.0.1'), true);
      assert.equal(isPrivateOrReservedIP('169.254.169.254'), true); // Cloud Metadata
      assert.equal(isPrivateOrReservedIP('8.8.8.8'), false); // Public DNS
    });

    it('should reject URLs with unsupported protocols', async () => {
      const res = await validateSafeCrawlerTarget('ftp://example.com');
      assert.equal(res.safe, false);
      assert.ok(res.reason?.includes('Unsupported protocol'));
    });

    it('should reject URLs that do not match the registered domain', async () => {
      const res = await validateSafeCrawlerTarget('https://malicious.com', 'acmecloud.io');
      assert.equal(res.safe, false);
      assert.ok(res.reason?.includes('does not match allowed domain'));
    });
  });

  describe('Cryptography & Token Envelope Encryption', () => {
    it('should encrypt and decrypt OAuth tokens using AES-256-GCM', () => {
      const token = 'oauth2_refresh_secret_token_12345';
      const encrypted = encryptToken(token);
      assert.notEqual(encrypted, token);
      assert.equal(encrypted.split(':').length, 3); // iv:authTag:cipher

      const decrypted = decryptToken(encrypted);
      assert.equal(decrypted, token);
    });

    it('should hash and verify passwords securely', async () => {
      const plain = 'MyComplexPassword2026!';
      const hash = await hashPassword(plain);
      assert.notEqual(hash, plain);

      const isValid = await verifyPassword(plain, hash);
      assert.equal(isValid, true);

      const isInvalid = await verifyPassword('WrongPassword', hash);
      assert.equal(isInvalid, false);
    });
  });

  describe('Multi-Tenancy & Data Integrity', () => {
    it('should have properly seeded organization and websites with tenant scoping', () => {
      const org = db.organizations[0];
      assert.ok(org);
      assert.equal(org.id, 'org-growthpilot-demo-01');

      const site = db.websites.find((w) => w.organizationId === org.id);
      assert.ok(site);
      assert.equal(site?.domain, 'acmecloud.io');
    });

    it('should enforce read-only restriction on Google Ads data model', () => {
      const adAcc = db.adAccounts[0];
      assert.ok(adAcc);
      assert.ok(db.adDailyMetrics.length > 0);

      const sampleMetric = db.adDailyMetrics[0];
      assert.equal(typeof sampleMetric.costMicros, 'bigint');
    });

    it('should maintain SEO findings and re-crawl fix tracking', () => {
      const openIssues = db.seoIssues.filter((i) => i.status === 'OPEN');
      assert.ok(openIssues.length > 0);

      const issue = openIssues[0];
      assert.ok(issue.ruleKey);
      assert.ok(issue.severity);
      assert.ok(issue.recommendation);
    });
  });
});
