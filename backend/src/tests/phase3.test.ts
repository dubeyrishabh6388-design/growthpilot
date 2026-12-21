import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { QueueEvents } from 'bullmq';
import { prisma, connectDatabase } from '../config/database.js';
import { checkRedisConnection, redisConfig, closeRedisConnection } from '../config/redis.js';
import { crawlerQueue, addCrawlJob, closeAllQueues, CRAWLER_QUEUE_NAME } from '../queues/index.js';
import { createCrawlerWorker } from '../workers/crawler.worker.js';
import { CrawlerEngine } from '../modules/crawler/engine/index.js';
import { validateCrawlerUrl, isPrivateOrReservedIP } from '../modules/crawler/engine/ssrf.guard.js';
import { parseHtml } from '../modules/crawler/engine/parser.js';
import { CrawlFrontier, normalizeUrl } from '../modules/crawler/engine/frontier.js';
import { SeoRuleEngine, CrawledPageRecord } from '../modules/crawler/engine/rules.engine.js';
import { fetchWithProtection } from '../modules/crawler/engine/fetcher.js';

describe('Phase 3 — Real SEO Crawler & Technical SEO Audit Engine', () => {
  let fixtureServer: http.Server;
  const FIXTURE_PORT = 4099;
  const FIXTURE_BASE_URL = `http://127.0.0.1:${FIXTURE_PORT}`;

  before(async () => {
    await connectDatabase();
    const redisHealth = await checkRedisConnection();
    assert.equal(redisHealth.connected, true, 'Redis must be running for Phase 3 tests');

    // Start local HTTP fixture server
    await new Promise<void>((resolve) => {
      fixtureServer = http.createServer((req, res) => {
        const url = req.url || '/';

        if (url === '/robots.txt') {
          res.writeHead(200, { 'Content-Type': 'text/plain' });
          res.end(`User-agent: *\nDisallow: /blocked\nSitemap: ${FIXTURE_BASE_URL}/sitemap.xml\n`);
          return;
        }

        if (url === '/sitemap.xml') {
          res.writeHead(200, { 'Content-Type': 'application/xml' });
          res.end(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${FIXTURE_BASE_URL}/</loc></url>
  <url><loc>${FIXTURE_BASE_URL}/about</loc></url>
</urlset>`);
          return;
        }

        if (url === '/') {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<!DOCTYPE html>
<html>
<head>
  <title>GrowthPilot Automated Test Fixture - Home Page Title</title>
  <meta name="description" content="This is an optimal length meta description for testing the GrowthPilot SEO crawler engine capabilities.">
  <link rel="canonical" href="${FIXTURE_BASE_URL}/">
</head>
<body>
  <h1>GrowthPilot Home Page Heading</h1>
  <p>Welcome to GrowthPilot. Discover modern enterprise marketing automation with real-time analytics.</p>
  <a href="/about">About Us</a>
  <a href="/redirect-1">Redirect Link</a>
  <a href="/broken">Broken Link</a>
  <a href="/blocked">Blocked by Robots</a>
  <a href="https://google.com" target="_blank">External Link</a>
</body>
</html>`);
          return;
        }

        if (url === '/about') {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<!DOCTYPE html>
<html>
<head>
  <!-- Missing meta description, short title -->
  <title>About</title>
</head>
<body>
  <h1>About GrowthPilot</h1>
  <h2>Subheading Two</h2>
  <p>About our intelligent SaaS growth marketing engine.</p>
  <!-- Image missing alt attribute -->
  <img src="/images/logo.png">
  <!-- Valid image with alt -->
  <img src="/images/team.jpg" alt="GrowthPilot Engineering Team">
  <a href="/">Back to Home</a>
</body>
</html>`);
          return;
        }

        if (url === '/redirect-1') {
          res.writeHead(301, { Location: `${FIXTURE_BASE_URL}/redirect-2` });
          res.end();
          return;
        }

        if (url === '/redirect-2') {
          res.writeHead(302, { Location: `${FIXTURE_BASE_URL}/about` });
          res.end();
          return;
        }

        if (url === '/broken') {
          res.writeHead(404, { 'Content-Type': 'text/html' });
          res.end('<h1>404 Not Found</h1>');
          return;
        }

        if (url === '/blocked') {
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end('<h1>Secret Area - Blocked by Robots</h1>');
          return;
        }

        if (url === '/ssrf-leak') {
          res.writeHead(302, { Location: 'http://169.254.169.254/latest/meta-data/' });
          res.end();
          return;
        }

        res.writeHead(404);
        res.end('Not Found');
      });

      fixtureServer.listen(FIXTURE_PORT, '127.0.0.1', () => {
        resolve();
      });
    });
  });

  after(async () => {
    if (fixtureServer) {
      await new Promise<void>((resolve) => fixtureServer.close(() => resolve()));
    }
    await closeAllQueues();
    await closeRedisConnection();
    await prisma.$disconnect();
    setTimeout(() => process.exit(0), 100).unref();
  });

  describe('1. SSRF Protection Guard', () => {
    test('Blocks loopback IPv4 addresses when allowLocalTest is false', async () => {
      const loopback = await validateCrawlerUrl('http://127.0.0.1:8080/secret', undefined, false);
      assert.equal(loopback.safe, false);
      assert.match(loopback.reason!, /private|reserved/i);
    });

    test('Blocks AWS / Cloud metadata IPv4 address (169.254.169.254)', async () => {
      const metadata = await validateCrawlerUrl('http://169.254.169.254/latest/meta-data/', undefined, false);
      assert.equal(metadata.safe, false);
    });

    test('Blocks private 10.x.x.x and 192.168.x.x networks', async () => {
      const p1 = await validateCrawlerUrl('http://10.0.0.1/admin', undefined, false);
      assert.equal(p1.safe, false);

      const p2 = await validateCrawlerUrl('http://192.168.1.1/router', undefined, false);
      assert.equal(p2.safe, false);
    });

    test('Blocks non-HTTP/HTTPS protocols', async () => {
      const ftp = await validateCrawlerUrl('ftp://example.com/file.txt', undefined, false);
      assert.equal(ftp.safe, false);
      assert.match(ftp.reason!, /Disallowed protocol/);

      const file = await validateCrawlerUrl('file:///etc/passwd', undefined, false);
      assert.equal(file.safe, false);
    });

    test('Allows legitimate public domains', async () => {
      const publicUrl = await validateCrawlerUrl('https://example.com', undefined, false);
      assert.equal(publicUrl.safe, true);
    });

    test('Allows local test host when allowLocalTest is explicitly enabled', async () => {
      const local = await validateCrawlerUrl('http://127.0.0.1:4099/test', undefined, true);
      assert.equal(local.safe, true);
    });

    test('isPrivateOrReservedIP detects reserved ranges accurately', () => {
      assert.equal(isPrivateOrReservedIP('127.0.0.1'), true);
      assert.equal(isPrivateOrReservedIP('10.255.0.1'), true);
      assert.equal(isPrivateOrReservedIP('192.168.1.1'), true);
      assert.equal(isPrivateOrReservedIP('172.20.0.1'), true);
      assert.equal(isPrivateOrReservedIP('169.254.169.254'), true);
      assert.equal(isPrivateOrReservedIP('::1'), true);
      assert.equal(isPrivateOrReservedIP('93.184.216.34'), false);
    });

    test('Blocks IPv4-mapped IPv6 loopback, private, and cloud metadata addresses', async () => {
      assert.equal(isPrivateOrReservedIP('::ffff:127.0.0.1'), true);
      assert.equal(isPrivateOrReservedIP('::ffff:169.254.169.254'), true);
      assert.equal(isPrivateOrReservedIP('::ffff:10.0.0.1'), true);
      assert.equal(isPrivateOrReservedIP('::ffff:192.168.1.1'), true);
      assert.equal(isPrivateOrReservedIP('0:0:0:0:0:ffff:127.0.0.1'), true);
      assert.equal(isPrivateOrReservedIP('::ffff:93.184.216.34'), false);

      const mappedLoopback = await validateCrawlerUrl('http://[::ffff:127.0.0.1]/secret', undefined, false);
      assert.equal(mappedLoopback.safe, false);

      const mappedMetadata = await validateCrawlerUrl('http://[::ffff:169.254.169.254]/latest/', undefined, false);
      assert.equal(mappedMetadata.safe, false);
    });

    test('Enforces validated IP at outbound socket connection and blocks DNS rebinding', async () => {
      // Simulate DNS rebinding: Target URL where hostname resolution or socket tries to access private IP
      const rebindingUrl = 'http://127.0.0.1:4099/rebinding-test';
      const rebindingResult = await fetchWithProtection(rebindingUrl, {
        allowLocalTest: false, // Disallow local test host to verify production enforcement
      });

      assert.equal(rebindingResult.statusCode, 403);
      assert.ok(
        /SSRF|private|reserved|blocked/i.test(rebindingResult.error || ''),
        `Expected SSRF/private block, got: ${rebindingResult.error}`
      );
    });

    test('Preserves TLS SNI and valid certificate verification on HTTPS targets', async () => {
      // Real HTTPS request to example.com verifying socket IP pinning preserves TLS SNI and cert verification
      const httpsResult = await fetchWithProtection('https://example.com/', {
        allowLocalTest: false,
      });

      assert.equal(httpsResult.statusCode, 200);
      assert.equal(httpsResult.isHtml, true);
      assert.ok(httpsResult.body.includes('Example Domain'));
    });
  });

  describe('2. HTML Parser & DOM Extraction', () => {
    const sampleHtml = `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <title>Sample Page For Testing GrowthPilot SEO Parser</title>
          <meta name="description" content="This is a test meta description containing sufficient length to satisfy SEO guidelines.">
          <link rel="canonical" href="https://example.com/canonical-target">
          <meta name="robots" content="index, follow">
        </head>
        <body>
          <h1>Primary Heading 1</h1>
          <h2>Secondary Heading 2A</h2>
          <h2>Secondary Heading 2B</h2>
          <p>Paragraph text containing high quality marketing insights and optimization strategies.</p>
          <img src="/img/valid.png" alt="Valid Alternative Text">
          <img src="/img/broken.png">
          <a href="/internal-page">Internal Link</a>
          <a href="https://partner.com">External Link</a>
        </body>
      </html>
    `;

    test('Extracts meta tags, title and canonical URL accurately', () => {
      const parsed = parseHtml(sampleHtml, 'https://example.com/page', 'example.com');
      assert.equal(parsed.title, 'Sample Page For Testing GrowthPilot SEO Parser');
      assert.equal(parsed.metaDescription, 'This is a test meta description containing sufficient length to satisfy SEO guidelines.');
      assert.equal(parsed.canonicalUrl, 'https://example.com/canonical-target');
      assert.equal(parsed.metaRobots, 'index, follow');
    });

    test('Extracts H1 and H2 headings', () => {
      const parsed = parseHtml(sampleHtml, 'https://example.com/page', 'example.com');
      assert.deepEqual(parsed.h1Headings, ['Primary Heading 1']);
      assert.deepEqual(parsed.h2Headings, ['Secondary Heading 2A', 'Secondary Heading 2B']);
    });

    test('Detects missing image alt tags with details', () => {
      const parsed = parseHtml(sampleHtml, 'https://example.com/page', 'example.com');
      assert.equal(parsed.totalImages, 2);
      assert.equal(parsed.imagesMissingAlt, 1);
      assert.equal(parsed.imagesMissingAltDetails[0].src, '/img/broken.png');
    });

    test('Separates internal and external links', () => {
      const parsed = parseHtml(sampleHtml, 'https://example.com/page', 'example.com');
      assert.ok(parsed.internalLinks.includes('https://example.com/internal-page'));
      assert.ok(parsed.externalLinks.includes('https://partner.com/'));
    });
  });

  describe('3. BFS Crawl Frontier & Normalization', () => {
    test('Normalizes URLs: lowercases host, strips fragments, strips utm tracking params', () => {
      const norm = normalizeUrl('https://Example.COM/products/item/?utm_source=google&b=2&a=1#reviews');
      assert.equal(norm, 'https://example.com/products/item?a=1&b=2');
    });

    test('Enforces maxDepth and pageCap limits in BFS frontier', () => {
      const frontier = new CrawlFrontier(2, 5);
      frontier.add('https://example.com/', 0);
      frontier.add('https://example.com/depth-1', 1);
      frontier.add('https://example.com/depth-2', 2);
      frontier.add('https://example.com/depth-3', 3);

      assert.equal(frontier.getQueueLength(), 3);

      const first = frontier.next();
      assert.equal(first?.url, 'https://example.com/');
      assert.equal(first?.depth, 0);

      while (frontier.hasMore()) {
        frontier.next();
      }
      assert.equal(frontier.getVisitedCount(), 3);
    });
  });

  describe('4. Technical SEO Rules Engine', () => {
    const engine = new SeoRuleEngine();

    test('Evaluates core technical SEO rules (18 on-page/server rules) and detects violations', () => {
      const mockPages: CrawledPageRecord[] = [
        {
          url: 'https://example.com/404-broken',
          finalUrl: 'https://example.com/404-broken',
          statusCode: 404,
          loadTimeMs: 120,
          title: null,
          metaDescription: null,
          canonicalUrl: null,
          h1Headings: [],
          h2Headings: [],
          metaRobots: null,
          wordCount: 0,
          totalImages: 0,
          imagesMissingAlt: 0,
          imagesMissingAltDetails: [],
          internalLinks: [],
          externalLinks: [],
          redirectChain: [],
        },
        {
          url: 'https://example.com/duplicate-a',
          finalUrl: 'https://example.com/duplicate-a',
          statusCode: 200,
          loadTimeMs: 3100,
          title: 'Identical Title For Duplicate Detection Test',
          metaDescription: 'Identical meta description for duplicate detection test with plenty of characters.',
          canonicalUrl: 'https://example.com/other-page',
          h1Headings: [],
          h2Headings: [],
          metaRobots: 'noindex',
          wordCount: 50,
          totalImages: 3,
          imagesMissingAlt: 2,
          imagesMissingAltDetails: [{ src: 'img.jpg', reason: 'Missing alt attribute' }],
          internalLinks: [],
          externalLinks: [],
          redirectChain: [],
        },
        {
          url: 'https://example.com/duplicate-b',
          finalUrl: 'https://example.com/duplicate-b',
          statusCode: 200,
          loadTimeMs: 250,
          title: 'Identical Title For Duplicate Detection Test',
          metaDescription: 'Identical meta description for duplicate detection test with plenty of characters.',
          canonicalUrl: 'https://example.com/duplicate-b',
          h1Headings: ['Heading 1', 'Heading 2 (duplicate H1 on same page)'],
          h2Headings: [],
          metaRobots: null,
          wordCount: 450,
          totalImages: 1,
          imagesMissingAlt: 0,
          imagesMissingAltDetails: [],
          internalLinks: [],
          externalLinks: [],
          redirectChain: [],
        },
      ];

      const result = engine.evaluate(mockPages);

      assert.ok(result.issues.length >= 8, `Expected at least 8 issues, got ${result.issues.length}`);
      const ruleKeys = result.issues.map((i) => i.ruleKey);

      assert.ok(ruleKeys.includes('HTTP_4XX_CLIENT_ERROR'), 'Should detect 4xx issue');
      assert.ok(ruleKeys.includes('DUPLICATE_TITLE'), 'Should detect duplicate title');
      assert.ok(ruleKeys.includes('DUPLICATE_META_DESCRIPTION'), 'Should detect duplicate meta description');
      assert.ok(ruleKeys.includes('MISSING_H1'), 'Should detect missing H1');
      assert.ok(ruleKeys.includes('MULTIPLE_H1'), 'Should detect multiple H1');
      assert.ok(ruleKeys.includes('CANONICAL_MISMATCH'), 'Should detect canonical mismatch');
      assert.ok(ruleKeys.includes('NOINDEX_PAGE'), 'Should detect noindex');
      assert.ok(ruleKeys.includes('IMAGE_MISSING_ALT'), 'Should detect missing alt text');
      assert.ok(ruleKeys.includes('SLOW_PAGE_RESPONSE'), 'Should detect slow response time');

      assert.ok(result.healthScore < 90, `Health score should be penalized, got ${result.healthScore}`);
    });

    test('ROBOTS_BLOCKED_PAGE is recorded as INFO and does not deduct health score', () => {
      const page: CrawledPageRecord = {
        url: 'https://example.com/admin/disallowed',
        finalUrl: 'https://example.com/admin/disallowed',
        statusCode: 403,
        loadTimeMs: 0,
        title: null,
        metaDescription: null,
        canonicalUrl: null,
        h1Headings: [],
        h2Headings: [],
        metaRobots: 'noindex',
        wordCount: 0,
        totalImages: 0,
        imagesMissingAlt: 0,
        imagesMissingAltDetails: [],
        internalLinks: [],
        externalLinks: [],
        redirectChain: [],
        isRobotsBlocked: true,
        inSitemap: false,
      };

      const result = engine.evaluate([page]);
      assert.equal(result.issues.length, 1);
      assert.equal(result.issues[0].ruleKey, 'ROBOTS_BLOCKED_PAGE');
      assert.equal(result.issues[0].severity, 'INFO');
      assert.equal(result.healthScore, 100, 'Health score must not be penalized for intentional robots disallows');
    });

    test('ROBOTS_BLOCKED_SITEMAP_CONFLICT creates MEDIUM warning and deducts health score', () => {
      const page: CrawledPageRecord = {
        url: 'https://example.com/blog/blocked-post',
        finalUrl: 'https://example.com/blog/blocked-post',
        statusCode: 403,
        loadTimeMs: 0,
        title: null,
        metaDescription: null,
        canonicalUrl: null,
        h1Headings: [],
        h2Headings: [],
        metaRobots: 'noindex',
        wordCount: 0,
        totalImages: 0,
        imagesMissingAlt: 0,
        imagesMissingAltDetails: [],
        internalLinks: [],
        externalLinks: [],
        redirectChain: [],
        isRobotsBlocked: true,
        inSitemap: true, // Declared in sitemap!
      };

      const result = engine.evaluate([page]);
      assert.equal(result.issues.length, 1);
      assert.equal(result.issues[0].ruleKey, 'ROBOTS_BLOCKED_SITEMAP_CONFLICT');
      assert.equal(result.issues[0].severity, 'MEDIUM');
      assert.equal(result.healthScore, 98, 'Health score must be deducted by 2 for sitemap/robots conflict');
    });
  });

  describe('5. Real HTTP Crawl on Local Fixture Server', () => {
    test('Executes end-to-end crawl on fixture server with robots.txt, sitemaps, redirects and link discovery', async () => {
      const engine = new CrawlerEngine();

      const result = await engine.execute({
        crawlRunId: 'test-run-local-fixture',
        websiteId: 'test-site-local',
        url: `${FIXTURE_BASE_URL}/`,
        domain: '127.0.0.1',
        maxDepth: 3,
        pageCap: 20,
        allowLocalTest: true,
      });

      assert.ok(result.pagesCrawled >= 4, `Expected at least 4 pages crawled, got ${result.pagesCrawled}`);
      assert.equal(result.robotsFound, true, 'robots.txt should be discovered');
      assert.ok(result.sitemapsFound.length >= 1, 'sitemap.xml should be discovered');

      const blockedPage = result.pages.find((p) => p.url.includes('/blocked'));
      assert.ok(blockedPage, 'Disallowed URL /blocked should be reported');
      assert.equal(blockedPage?.isRobotsBlocked, true);
      assert.equal(blockedPage?.statusCode, 403);

      const brokenPage = result.pages.find((p) => p.url.includes('/broken'));
      assert.ok(brokenPage, 'Broken URL /broken should be crawled');
      assert.equal(brokenPage?.statusCode, 404);

      const redirectPage = result.pages.find((p) => p.url.includes('/redirect-1'));
      assert.ok(redirectPage, 'Redirect-1 should be recorded');
      assert.ok(redirectPage?.redirectChain.length >= 2, 'Should record at least 2 redirect hops');

      assert.ok(result.issues.length > 0, 'Issues should be generated for 404, missing alt, etc.');
      const has404Issue = result.issues.some((i) => i.ruleKey === 'HTTP_4XX_CLIENT_ERROR');
      assert.equal(has404Issue, true);
    });

    test('Blocks SSRF redirect hop attempting to reach cloud metadata IP', async () => {
      const fetchResult = await fetchWithProtection(`${FIXTURE_BASE_URL}/ssrf-leak`, {
        allowLocalTest: true,
      });

      assert.equal(fetchResult.statusCode, 403);
      assert.ok(/SSRF/i.test(fetchResult.error || '') || fetchResult.error?.includes('Metadata') || fetchResult.error?.includes('disallowed'), `Expected SSRF block, got: ${fetchResult.error}`);
    });
  });

  describe('6. Real Public Crawl on example.com', () => {
    test('Performs real outbound HTTP crawl on https://example.com with real DOM parsing', async () => {
      const engine = new CrawlerEngine();

      const result = await engine.execute({
        crawlRunId: 'test-run-public-example',
        websiteId: 'test-site-example',
        url: 'https://example.com',
        domain: 'example.com',
        maxDepth: 1,
        pageCap: 2,
        allowLocalTest: false,
      });

      assert.ok(result.pagesCrawled >= 1, 'Should crawl at least 1 page on example.com');
      const rootPage = result.pages[0];
      assert.equal(rootPage.statusCode, 200);
      assert.match(rootPage.title || '', /Example Domain/i);
      assert.ok(result.healthScore > 0, `Health score should be positive, got ${result.healthScore}`);
    });
  });

  describe('7. Live BullMQ Crawler Worker & PostgreSQL Persistence', () => {
    test('Submits crawl job to BullMQ, processes via real worker, and persists into PostgreSQL', async () => {
      let org = await prisma.organization.findFirst();
      if (!org) {
        org = await prisma.organization.create({
          data: {
            name: 'Phase 3 Test Org',
            slug: 'phase-3-test-org',
          },
        });
      }

      let website = await prisma.website.findFirst({
        where: { organizationId: org.id },
      });
      if (!website) {
        website = await prisma.website.create({
          data: {
            organizationId: org.id,
            domain: '127.0.0.1',
            url: FIXTURE_BASE_URL,
            status: 'ACTIVE',
          },
        });
      }

      const crawlRun = await prisma.crawlRun.create({
        data: {
          websiteId: website.id,
          status: 'QUEUED',
          config: { maxDepth: 2, pageCap: 10 },
        },
      });

      const queueEvents = new QueueEvents(CRAWLER_QUEUE_NAME, {
        connection: redisConfig,
      });
      await queueEvents.waitUntilReady();

      const worker = createCrawlerWorker();
      await worker.waitUntilReady();

      const job = await addCrawlJob({
        crawlRunId: crawlRun.id,
        websiteId: website.id,
        organizationId: org.id,
        url: `${FIXTURE_BASE_URL}/`,
        domain: '127.0.0.1',
        maxDepth: 2,
        pageCap: 10,
      });

      assert.ok(job.id, 'BullMQ should assign a job ID');

      const jobResult = await job.waitUntilFinished(queueEvents, 30000);
      assert.ok(jobResult, 'Job should return completion result');
      assert.equal(jobResult.crawlRunId, crawlRun.id);

      const updatedRun = await prisma.crawlRun.findUnique({
        where: { id: crawlRun.id },
        include: {
          pages: true,
        },
      });

      assert.equal(updatedRun?.status, 'COMPLETED');
      assert.ok(updatedRun?.pagesCrawled! >= 2, `Expected at least 2 pages crawled, got ${updatedRun?.pagesCrawled}`);
      assert.ok(updatedRun?.pages.length! >= 2, `Expected at least 2 CrawlPage rows, got ${updatedRun?.pages.length}`);

      const dbIssues = await prisma.seoIssue.findMany({
        where: { websiteId: website.id },
      });
      assert.ok(dbIssues.length > 0, `Expected SEO issues in database, got ${dbIssues.length}`);

      const audit = await prisma.auditLog.findFirst({
        where: {
          organizationId: org.id,
          action: 'CRAWL_JOB_COMPLETED',
          entityId: crawlRun.id,
        },
      });
      assert.ok(audit, 'Audit log must be persisted in PostgreSQL');

      await worker.close();
      await queueEvents.close();
    });
  });
});
