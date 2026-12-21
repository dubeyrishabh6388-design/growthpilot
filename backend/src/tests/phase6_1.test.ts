import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../config/database.js';
import { BacklinkRepository } from '../repositories/backlink.repository.js';
import { parseBacklinkCsv } from '../modules/backlinks/backlinks.controller.js';
import { verifyBacklinkOnSource } from '../workers/backlink.worker.js';
import { DataForSeoBacklinkAdapter } from '../services/dataforseo-backlink.adapter.js';
import http from 'node:http';

describe('Phase 6.1 — Backlink Intelligence Implementation', () => {
  const orgAId = 'org-growthpilot-demo-01';
  let orgBId: string;
  let websiteAId: string;
  let websiteBId: string;
  let testServer: http.Server;
  let testServerPort: number;

  before(async () => {
    // 1. Get or create Organization A's website
    const siteA = await prisma.website.findFirst({
      where: { organizationId: orgAId },
    });
    if (siteA) {
      websiteAId = siteA.id;
    } else {
      const newSite = await prisma.website.create({
        data: {
          organizationId: orgAId,
          domain: 'growthpilot-test-a.com',
          url: 'https://growthpilot-test-a.com',
          status: 'ACTIVE',
        },
      });
      websiteAId = newSite.id;
    }

    // 2. Setup Organization B
    const orgB = await prisma.organization.upsert({
      where: { slug: 'org-tenant-b-backlinks' },
      update: {},
      create: {
        name: 'Tenant B Backlink Corp',
        slug: 'org-tenant-b-backlinks',
      },
    });
    orgBId = orgB.id;

    const siteB = await prisma.website.upsert({
      where: {
        organizationId_domain: {
          organizationId: orgBId,
          domain: 'tenant-b-site.com',
        },
      },
      update: {},
      create: {
        organizationId: orgBId,
        domain: 'tenant-b-site.com',
        url: 'https://tenant-b-site.com',
        status: 'ACTIVE',
      },
    });
    websiteBId = siteB.id;

    // 3. Start local mock HTTP server for verification tests
    await new Promise<void>((resolve) => {
      testServer = http.createServer((req, res) => {
        const url = req.url || '/';

        if (url === '/active-link') {
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(`
            <!DOCTYPE html>
            <html>
              <body>
                <header><h1>News Article</h1></header>
                <p>Check out <a href="https://growthpilot-test-a.com/features" rel="nofollow">GrowthPilot Platform</a> for SEO.</p>
              </body>
            </html>
          `);
        } else if (url === '/removed-link') {
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(`
            <!DOCTYPE html>
            <html>
              <body>
                <h1>News Article</h1>
                <p>The link was completely removed from this version.</p>
              </body>
            </html>
          `);
        } else if (url === '/not-found') {
          res.writeHead(404, { 'Content-Type': 'text/html' });
          res.end('<h1>404 Not Found</h1>');
        } else if (url === '/rate-limited-429') {
          res.writeHead(429, { 'Content-Type': 'text/plain' });
          res.end('Too Many Requests');
        } else if (url === '/server-error-503') {
          res.writeHead(503, { 'Content-Type': 'text/plain' });
          res.end('Service Unavailable');
        } else {
          res.writeHead(404);
          res.end();
        }
      });

      testServer.listen(0, '127.0.0.1', () => {
        const addr = testServer.address() as any;
        testServerPort = addr.port;
        resolve();
      });
    });
  });

  after(async () => {
    if (testServer) {
      testServer.close();
    }
    const { closeRedisConnection } = await import('../config/redis.js');
    await closeRedisConnection();
    await prisma.$disconnect();
  });

  describe('1. Tenant Security & Cross-Tenant Isolation', () => {
    test('1.1 verifyWebsiteOwnership rejects access when website belongs to Organization A and requested by Organization B', async () => {
      await assert.rejects(
        async () => {
          await BacklinkRepository.verifyWebsiteOwnership(websiteAId, orgBId);
        },
        (err: any) => {
          assert.equal(err.statusCode, 404);
          assert.equal(err.code, 'WEBSITE_NOT_FOUND');
          return true;
        }
      );
    });

    test('1.2 Organization B cannot list backlinks for Organization A website', async () => {
      await assert.rejects(
        async () => {
          await BacklinkRepository.list({
            websiteId: websiteAId,
            organizationId: orgBId,
          });
        },
        (err: any) => {
          assert.equal(err.statusCode, 404);
          return true;
        }
      );
    });

    test('1.3 Organization B cannot get analytics for Organization A website', async () => {
      await assert.rejects(
        async () => {
          await BacklinkRepository.getAnalytics(websiteAId, orgBId);
        },
        (err: any) => {
          assert.equal(err.statusCode, 404);
          return true;
        }
      );
    });

    test('1.4 Organization B cannot import backlinks targeting Organization A website', async () => {
      await assert.rejects(
        async () => {
          await BacklinkRepository.importBatch(websiteAId, orgBId, [
            { sourceUrl: 'https://attacker.com', targetUrl: 'https://growthpilot-test-a.com' },
          ]);
        },
        (err: any) => {
          assert.equal(err.statusCode, 404);
          return true;
        }
      );
    });
  });

  describe('2. CSV Parser & Anchor Text Classification', () => {
    test('2.1 Parses CSV with standard headers and quotes accurately', () => {
      const csv = `
Source URL,Target URL,Anchor,Rel
"https://techcrunch.com/article","https://growthpilot-test-a.com/features","GrowthPilot Review","dofollow"
https://forbes.com/post,https://growthpilot-test-a.com,Click Here,nofollow
      `.trim();

      const items = parseBacklinkCsv(csv);
      assert.equal(items.length, 2);
      assert.equal(items[0].sourceUrl, 'https://techcrunch.com/article');
      assert.equal(items[0].targetUrl, 'https://growthpilot-test-a.com/features');
      assert.equal(items[0].anchorText, 'GrowthPilot Review');
      assert.deepEqual(items[0].attributes, ['dofollow']);

      assert.equal(items[1].sourceUrl, 'https://forbes.com/post');
      assert.equal(items[1].anchorText, 'Click Here');
      assert.deepEqual(items[1].attributes, ['nofollow']);
    });

    test('2.2 Accurately categorizes anchor text into BRANDED, EXACT_MATCH, GENERIC, and IMAGE_EMPTY', () => {
      const domain = 'growthpilot.com';
      const targetUrl = 'https://growthpilot.com/seo-audit';

      assert.equal(
        BacklinkRepository.categorizeAnchorText('GrowthPilot tool', domain, targetUrl, 'GrowthPilot'),
        'BRANDED'
      );
      assert.equal(
        BacklinkRepository.categorizeAnchorText('seo audit', domain, targetUrl, 'GrowthPilot'),
        'EXACT_MATCH'
      );
      assert.equal(
        BacklinkRepository.categorizeAnchorText('click here', domain, targetUrl, 'GrowthPilot'),
        'GENERIC'
      );
      assert.equal(
        BacklinkRepository.categorizeAnchorText('<img src="logo.png">', domain, targetUrl, 'GrowthPilot'),
        'IMAGE_EMPTY'
      );
      assert.equal(
        BacklinkRepository.categorizeAnchorText('', domain, targetUrl, 'GrowthPilot'),
        'IMAGE_EMPTY'
      );
    });
  });

  describe('3. Idempotent Ingestion & Duplicate Handling', () => {
    test('3.1 Re-importing identical backlink updates existing record without duplicate creation', async () => {
      const sourceUrl = `https://partner-portal.com/post-${Date.now()}`;
      const targetUrl = 'https://growthpilot-test-a.com/product';

      // 1. Initial import
      const res1 = await BacklinkRepository.importBatch(websiteAId, orgAId, [
        {
          sourceUrl,
          targetUrl,
          anchorText: 'Partner Link Initial',
          attributes: ['dofollow'],
          provider: 'CSV_IMPORT',
        },
      ]);
      assert.equal(res1.importedCount, 1);
      assert.equal(res1.updatedCount, 0);

      // 2. Re-import same link with updated anchor
      const res2 = await BacklinkRepository.importBatch(websiteAId, orgAId, [
        {
          sourceUrl,
          targetUrl,
          anchorText: 'Partner Link Updated',
          attributes: ['nofollow'],
          provider: 'CSV_IMPORT',
        },
      ]);
      assert.equal(res2.importedCount, 0);
      assert.equal(res2.updatedCount, 1);

      // Verify DB count has exactly 1 row
      const count = await prisma.backlink.count({
        where: { websiteId: websiteAId, sourceUrl, targetUrl },
      });
      assert.equal(count, 1);

      const updatedRecord = await prisma.backlink.findFirst({
        where: { websiteId: websiteAId, sourceUrl, targetUrl },
      });
      assert.equal(updatedRecord?.anchorText, 'Partner Link Updated');
      assert.equal(updatedRecord?.relAttribute, 'nofollow');
    });
  });

  describe('4. Backlink Verification Engine & State Transitions', () => {
    let testBacklinkId: string;

    before(async () => {
      const bl = await prisma.backlink.create({
        data: {
          organizationId: orgAId,
          websiteId: websiteAId,
          sourceUrl: `http://127.0.0.1:${testServerPort}/active-link`,
          sourceDomain: '127.0.0.1',
          targetUrl: 'https://growthpilot-test-a.com/features',
          anchorText: 'Initial Text',
          attributes: ['dofollow'],
          relAttribute: 'dofollow',
          status: 'ACTIVE',
        },
      });
      testBacklinkId = bl.id;
    });

    test('4.1 Confirms active backlink and updates relAttribute from source HTML', async () => {
      const sourceUrl = `http://127.0.0.1:${testServerPort}/active-link`;
      const targetUrl = 'https://growthpilot-test-a.com/features';

      const result = await verifyBacklinkOnSource(sourceUrl, targetUrl, true);
      assert.equal(result.status, 'ACTIVE');
      assert.equal(result.httpStatus, 200);
      assert.equal(result.relAttribute, 'nofollow');
      assert.equal(result.anchorText, 'GrowthPilot Platform');

      // Record verification
      const updated = await BacklinkRepository.recordVerificationResult({
        backlinkId: testBacklinkId,
        organizationId: orgAId,
        status: result.status,
        httpStatus: result.httpStatus,
        relAttribute: result.relAttribute,
        anchorText: result.anchorText,
        verificationResult: result.verificationResult,
      });

      assert.equal(updated?.status, 'ACTIVE');
      assert.equal(updated?.relAttribute, 'nofollow');
    });

    test('4.2 Detects removed backlink and transitions status to LOST with BacklinkHistory record', async () => {
      const sourceUrl = `http://127.0.0.1:${testServerPort}/removed-link`;
      const targetUrl = 'https://growthpilot-test-a.com/features';

      const result = await verifyBacklinkOnSource(sourceUrl, targetUrl, true);
      assert.equal(result.status, 'LOST');
      assert.equal(result.httpStatus, 200);

      // Record verification
      await BacklinkRepository.recordVerificationResult({
        backlinkId: testBacklinkId,
        organizationId: orgAId,
        status: result.status,
        httpStatus: result.httpStatus,
        verificationResult: result.verificationResult,
        reason: 'Target URL link was removed',
      });

      const updated = await prisma.backlink.findUnique({
        where: { id: testBacklinkId },
        include: { history: true },
      });

      assert.equal(updated?.status, 'LOST');
      assert.ok(updated?.history && updated.history.length > 0);
      const latestHistory = updated.history[updated.history.length - 1];
      assert.equal(latestHistory.previousStatus, 'ACTIVE');
      assert.equal(latestHistory.newStatus, 'LOST');
    });

    test('4.3 Transient 429 and 503 errors preserve link status and do NOT falsely mark as LOST', async () => {
      const sourceUrl429 = `http://127.0.0.1:${testServerPort}/rate-limited-429`;
      const sourceUrl503 = `http://127.0.0.1:${testServerPort}/server-error-503`;
      const targetUrl = 'https://growthpilot-test-a.com/features';

      const result429 = await verifyBacklinkOnSource(sourceUrl429, targetUrl, true);
      assert.notEqual(result429.status, 'LOST');
      assert.equal(result429.status, 'UNKNOWN');
      assert.equal(result429.httpStatus, 429);

      const result503 = await verifyBacklinkOnSource(sourceUrl503, targetUrl, true);
      assert.notEqual(result503.status, 'LOST');
      assert.equal(result503.status, 'UNKNOWN');
      assert.equal(result503.httpStatus, 503);
    });

    test('4.4 SSRF Guard blocks outbound verification to private and cloud metadata IPs', async () => {
      const metadataUrl = 'http://169.254.169.254/latest/meta-data/';
      const targetUrl = 'https://growthpilot-test-a.com/features';

      // allowLocalTest = false
      const result = await verifyBacklinkOnSource(metadataUrl, targetUrl, false);
      assert.equal(result.status, 'UNKNOWN');
      assert.ok(result.verificationResult.includes('SSRF'));
    });
  });

  describe('5. DataForSEO Provider & Analytics Aggregations', () => {
    test('5.1 DataForSEO adapter returns DATA_PROVIDER_NOT_CONFIGURED when credentials are unset', async () => {
      const adapter = new DataForSeoBacklinkAdapter('', '');
      assert.equal(adapter.isConfigured(), false);

      const res = await adapter.fetchBacklinks('example.com');
      assert.equal(res.success, false);
      assert.equal(res.code, 'DATA_PROVIDER_NOT_CONFIGURED');
      assert.deepEqual(res.items, []);
    });

    test('5.2 getAnalytics calculates totalBacklinks, referringDomains, and dofollowRatio', async () => {
      const analytics = await BacklinkRepository.getAnalytics(websiteAId, orgAId);

      assert.ok(analytics.totalBacklinks >= 1);
      assert.ok(analytics.referringDomainsCount >= 1);
      assert.ok(typeof analytics.attributesBreakdown.dofollowRatio === 'number');
      assert.ok(analytics.anchorDistribution !== undefined);
      assert.ok(Array.isArray(analytics.topAnchors));
    });
  });
});
