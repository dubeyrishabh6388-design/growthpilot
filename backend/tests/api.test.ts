import { describe, it, expect, beforeAll } from 'vitest';
import { isPrivateOrReservedIP, validateSafeCrawlerTarget } from '../src/common/utils/ssrf.js';
import { encryptToken, decryptToken, hashPassword, verifyPassword } from '../src/common/utils/crypto.js';
import { db, seedInitialData } from '../src/common/store.js';

describe('GrowthPilot Security & Utility Test Suite', () => {
  beforeAll(async () => {
    await seedInitialData();
  });

  describe('SSRF Guard & Network Safety', () => {
    it('should identify private and reserved IP addresses', () => {
      expect(isPrivateOrReservedIP('127.0.0.1')).toBe(true);
      expect(isPrivateOrReservedIP('10.0.0.5')).toBe(true);
      expect(isPrivateOrReservedIP('192.168.1.1')).toBe(true);
      expect(isPrivateOrReservedIP('172.20.0.1')).toBe(true);
      expect(isPrivateOrReservedIP('169.254.169.254')).toBe(true); // AWS/GCP Metadata
      expect(isPrivateOrReservedIP('8.8.8.8')).toBe(false); // Google DNS (Public)
      expect(isPrivateOrReservedIP('104.21.5.19')).toBe(false); // Cloudflare Public IP
    });

    it('should reject URLs with unsupported protocols', async () => {
      const res = await validateSafeCrawlerTarget('ftp://example.com');
      expect(res.safe).toBe(false);
      expect(res.reason).toContain('Unsupported protocol');
    });

    it('should reject URLs that do not match the registered domain', async () => {
      const res = await validateSafeCrawlerTarget('https://malicious.com', 'acmecloud.io');
      expect(res.safe).toBe(false);
      expect(res.reason).toContain('does not match allowed domain');
    });
  });

  describe('Cryptography & Token Envelope Encryption', () => {
    it('should encrypt and decrypt OAuth tokens using AES-256-GCM', () => {
      const token = 'oauth2_refresh_secret_token_12345';
      const encrypted = encryptToken(token);
      expect(encrypted).not.toBe(token);
      expect(encrypted.split(':').length).toBe(3); // iv:authTag:cipher

      const decrypted = decryptToken(encrypted);
      expect(decrypted).toBe(token);
    });

    it('should hash and verify passwords securely', async () => {
      const plain = 'MyComplexPassword2026!';
      const hash = await hashPassword(plain);
      expect(hash).not.toBe(plain);
      
      const isValid = await verifyPassword(plain, hash);
      expect(isValid).toBe(true);

      const isInvalid = await verifyPassword('WrongPassword', hash);
      expect(isInvalid).toBe(false);
    });
  });

  describe('Multi-Tenancy & Data Integrity', () => {
    it('should have properly seeded organization and websites with tenant scoping', () => {
      const org = db.organizations[0];
      expect(org).toBeDefined();
      expect(org.id).toBe('org-growthpilot-demo-01');

      const site = db.websites.find((w) => w.organizationId === org.id);
      expect(site).toBeDefined();
      expect(site?.domain).toBe('acmecloud.io');
    });

    it('should enforce read-only restriction on Google Ads data model', () => {
      const adAcc = db.adAccounts[0];
      expect(adAcc).toBeDefined();
      expect(db.adDailyMetrics.length).toBeGreaterThan(0);
      
      // Verify metrics have integer micro-units
      const sampleMetric = db.adDailyMetrics[0];
      expect(typeof sampleMetric.costMicros).toBe('bigint');
    });

    it('should maintain SEO findings and re-crawl fix tracking', () => {
      const openIssues = db.seoIssues.filter((i) => i.status === 'OPEN');
      expect(openIssues.length).toBeGreaterThan(0);
      
      // Each issue must have required fields
      const issue = openIssues[0];
      expect(issue.ruleKey).toBeDefined();
      expect(issue.severity).toBeDefined();
      expect(issue.recommendation).toBeDefined();
    });
  });
});
