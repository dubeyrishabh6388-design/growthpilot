import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { prisma } from '../config/database.js';
import { CompetitorRepository } from '../repositories/competitor.repository.js';
import { CompetitorGapService } from '../services/competitor-gap.service.js';
import { DataForSeoLabsAdapter } from '../services/dataforseo-labs.adapter.js';
import { validateSafeUrl, secureCrawlerFetch } from '../utils/secure-crawler.js';
import { addCompetitorAnalysisJob } from '../queues/competitor.queue.js';
import { processCompetitorJob } from '../workers/competitor.worker.js';
import { closeAllQueues } from '../queues/index.js';
import { closeRedisConnection } from '../config/redis.js';

describe('Phase 6.3 — Competitor Intelligence & Competitive SEO Analysis', () => {
  const orgAId = 'org-growthpilot-demo-01';
  let orgBId: string;
  let websiteAId: string;
  let websiteBId: string;
  let userIdA: string;
  let userIdB: string;
  let ssrfServer: http.Server;
  let ssrfServerPort: number;

  before(async () => {
    // 1. Get or create website for Org A
    const siteA = await prisma.website.findFirst({
      where: { organizationId: orgAId },
    });
    if (siteA) {
      websiteAId = siteA.id;
    } else {
      const created = await prisma.website.create({
        data: {
          organizationId: orgAId,
          domain: 'growthpilot-test-a.com',
          url: 'https://growthpilot-test-a.com',
          status: 'ACTIVE',
        },
      });
      websiteAId = created.id;
    }

    // 2. Create isolated Org B for Cross-Tenant tests
    const orgB = await prisma.organization.create({
      data: {
        name: 'Competitor Isolation Org B',
        slug: `comp-org-b-${Date.now()}`,
        status: 'ACTIVE',
      },
    });
    orgBId = orgB.id;

    const siteB = await prisma.website.create({
      data: {
        organizationId: orgBId,
        domain: 'competitor-b.org',
        url: 'https://competitor-b.org',
        status: 'ACTIVE',
      },
    });
    websiteBId = siteB.id;

    // Create user for Org B
    const userB = await prisma.user.create({
      data: {
        email: `comp-user-b-${Date.now()}@example.com`,
        passwordHash: 'hash',
        name: 'User B',
      },
    });
    userIdB = userB.id;

    // 3. Get user for Org A
    const userA = await prisma.user.findFirst({
      where: { memberships: { some: { organizationId: orgAId } } },
    });
    userIdA = userA ? userA.id : 'user-test-01';

    // 4. Start an HTTP server to simulate SSRF redirect traps
    await new Promise<void>((resolve) => {
      ssrfServer = http.createServer((req, res) => {
        if (req.url === '/trap-redirect-to-metadata') {
          res.writeHead(302, { Location: 'http://169.254.169.254/latest/meta-data/' });
          res.end();
        } else if (req.url === '/trap-redirect-to-loopback') {
          res.writeHead(302, { Location: 'http://127.0.0.1:4000/internal-secrets' });
          res.end();
        } else if (req.url === '/safe-mock-page') {
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(`
            <!DOCTYPE html>
            <html>
              <head>
                <title>Competitor Benchmark Page</title>
                <meta name="description" content="In-depth cloud optimization and orchestration benchmarks.">
                <script type="application/ld+json">
                  {"@context": "https://schema.org", "@type": "TechArticle", "headline": "Cloud Benchmark"}
                </script>
              </head>
              <body>
                <h1>Enterprise Cloud Benchmark</h1>
                <h2>Cost Optimization Strategies</h2>
                <h2>Security Architecture</h2>
                <p>Comprehensive analysis of cloud infrastructure performance, reliability, and cost management across multi-cloud environments.</p>
                <a href="/safe-internal-link">Internal Resource</a>
                <a href="https://external-partner.com/report">External Resource</a>
              </body>
            </html>
          `);
        } else {
          res.writeHead(404);
          res.end();
        }
      });

      ssrfServer.listen(0, '127.0.0.1', () => {
        const address = ssrfServer.address() as any;
        ssrfServerPort = address.port;
        resolve();
      });
    });
  });

  after(async () => {
    if (ssrfServer) {
      await new Promise<void>((resolve) => ssrfServer.close(() => resolve()));
    }

    // Cleanup Org B records
    try {
      await prisma.competitorDomain.deleteMany({ where: { websiteId: websiteBId } });
      await prisma.website.deleteMany({ where: { id: websiteBId } });
      await prisma.organization.deleteMany({ where: { id: orgBId } });
    } catch {
      // ignore cleanup errors
    }

    await closeAllQueues();
    await closeRedisConnection();
    await prisma.$disconnect();
  });

  // =========================================================================
  // 1. Safe Database Schema & Migration Verification
  // =========================================================================
  describe('1. Database Schema & Models Integrity', () => {
    test('1.1 Competitor models are recognized by Prisma with full relationships', async () => {
      assert.ok(prisma.competitorDomain, 'competitorDomain model exists on Prisma client');
      assert.ok(prisma.competitorKeywordRanking, 'competitorKeywordRanking model exists');
      assert.ok(prisma.competitorContentAudit, 'competitorContentAudit model exists');
      assert.ok(prisma.competitorBacklinkGap, 'competitorBacklinkGap model exists');
      assert.ok(prisma.competitorOpportunity, 'competitorOpportunity model exists');
      assert.ok(prisma.competitorAnalysisRun, 'competitorAnalysisRun model exists');
    });

    test('1.2 Compound unique constraint prevents duplicate domains for same website', async () => {
      const testDomain = `rival-unique-${Date.now()}.com`;
      const comp1 = await CompetitorRepository.addCompetitor(
        websiteAId,
        orgAId,
        { domain: testDomain, name: 'Unique Rival 1' },
        userIdA
      );
      assert.ok(comp1.id);

      // Attempting duplicate should throw
      await assert.rejects(
        async () => {
          await CompetitorRepository.addCompetitor(
            websiteAId,
            orgAId,
            { domain: testDomain, name: 'Unique Rival 2' },
            userIdA
          );
        },
        /already tracked/
      );

      // Cleanup
      await CompetitorRepository.deleteCompetitor(comp1.id, websiteAId, orgAId, userIdA);
    });
  });

  // =========================================================================
  // 2. Tenant Security & Cross-Tenant Isolation
  // =========================================================================
  describe('2. Multi-Tenant Security & Isolation', () => {
    let compOrgAId: string;

    before(async () => {
      const created = await CompetitorRepository.addCompetitor(
        websiteAId,
        orgAId,
        { domain: `rival-isolation-${Date.now()}.com`, name: 'Org A Rival' },
        userIdA
      );
      compOrgAId = created.id;
    });

    after(async () => {
      if (compOrgAId) {
        await CompetitorRepository.deleteCompetitor(compOrgAId, websiteAId, orgAId, userIdA).catch(() => {});
      }
    });

    test('2.1 Org B cannot read Org A competitors via getCompetitors', async () => {
      await assert.rejects(
        async () => {
          await CompetitorRepository.getCompetitors(websiteAId, orgBId);
        },
        /not found or does not belong to authorized organization/
      );
    });

    test('2.2 Org B cannot get Org A competitor by ID', async () => {
      await assert.rejects(
        async () => {
          await CompetitorRepository.getCompetitorById(compOrgAId, websiteAId, orgBId);
        },
        /not found or does not belong to authorized organization/
      );
    });

    test('2.3 Org B cannot add a competitor targeting Org A website', async () => {
      await assert.rejects(
        async () => {
          await CompetitorRepository.addCompetitor(
            websiteAId,
            orgBId,
            { domain: 'unauthorized-rival.com', name: 'Unauthorized' },
            userIdB
          );
        },
        /not found or does not belong to authorized organization/
      );
    });

    test('2.4 Org B cannot delete Org A competitor', async () => {
      await assert.rejects(
        async () => {
          await CompetitorRepository.deleteCompetitor(compOrgAId, websiteAId, orgBId, userIdB);
        },
        /not found or does not belong to authorized organization/
      );
    });
  });

  // =========================================================================
  // 3. Concurrency Protection & 5-Competitor Limit
  // =========================================================================
  describe('3. Concurrency & Competitor Limits', () => {
    test('3.1 Blocks tracking target website domain as its own competitor (Self-Tracking)', async () => {
      const site = await prisma.website.findUnique({ where: { id: websiteAId } });
      assert.ok(site);

      await assert.rejects(
        async () => {
          await CompetitorRepository.addCompetitor(
            websiteAId,
            orgAId,
            { domain: site.domain, name: 'Self Competitor' },
            userIdA
          );
        },
        /Cannot track target website domain as its own competitor/
      );
    });

    test('3.2 Enforces maximum 5 active competitors limit under sequential & concurrent requests', async () => {
      // Clean any existing competitors for websiteB
      await prisma.competitorDomain.deleteMany({ where: { websiteId: websiteBId } });

      // Add 5 active competitors
      const addedIds: string[] = [];
      for (let i = 1; i <= 5; i++) {
        const comp = await CompetitorRepository.addCompetitor(
          websiteBId,
          orgBId,
          { domain: `rival-${i}-bench-${Date.now()}.com`, name: `Rival ${i}` },
          userIdB
        );
        addedIds.push(comp.id);
      }

      // 6th addition must reject
      await assert.rejects(
        async () => {
          await CompetitorRepository.addCompetitor(
            websiteBId,
            orgBId,
            { domain: `rival-6-overflow-${Date.now()}.com`, name: 'Overflow Rival 6' },
            userIdB
          );
        },
        /Maximum of 5 active competitors allowed per website/
      );

      // Concurrent test: 3 simultaneous additions must all be rejected safely
      const concurrentAttempts = [
        CompetitorRepository.addCompetitor(websiteBId, orgBId, { domain: `concurrent-1-${Date.now()}.com`, name: 'C1' }, userIdB),
        CompetitorRepository.addCompetitor(websiteBId, orgBId, { domain: `concurrent-2-${Date.now()}.com`, name: 'C2' }, userIdB),
        CompetitorRepository.addCompetitor(websiteBId, orgBId, { domain: `concurrent-3-${Date.now()}.com`, name: 'C3' }, userIdB),
      ];

      const results = await Promise.allSettled(concurrentAttempts);
      for (const res of results) {
        assert.equal(res.status, 'rejected', 'All overflow concurrent additions must reject');
        if (res.status === 'rejected') {
          assert.match(res.reason.message, /Maximum of 5 active competitors allowed/);
        }
      }

      // Cleanup
      await prisma.competitorDomain.deleteMany({ where: { websiteId: websiteBId } });
    });
  });

  // =========================================================================
  // 4. SSRF & Socket-Level IP Pinning Security
  // =========================================================================
  describe('4. SSRF & Socket-Level IP Pinning', () => {
    test('4.1 Blocks private IPv4 ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16)', async () => {
      const privateTargets = [
        'http://10.0.0.1/admin',
        'http://172.16.0.5/api',
        'http://192.168.1.100/router',
      ];

      for (const target of privateTargets) {
        const check = await validateSafeUrl(target);
        assert.equal(check.safe, false, `Must block private IP ${target}`);
        assert.match(check.reason || '', /SSRF Protection/);
      }
    });

    test('4.2 Blocks cloud metadata IP (169.254.169.254) and loopback addresses', async () => {
      const dangerousTargets = [
        'http://169.254.169.254/latest/meta-data/',
        'http://127.0.0.1:8080/metrics',
        'http://127.0.0.2:9000/db',
      ];

      for (const target of dangerousTargets) {
        const check = await validateSafeUrl(target);
        assert.equal(check.safe, false, `Must block dangerous IP ${target}`);
        assert.match(check.reason || '', /SSRF Protection/);
      }
    });

    test('4.3 Blocks IPv6 loopback (::1) and IPv4-mapped IPv6 (::ffff:127.0.0.1)', async () => {
      const ipv6Targets = [
        'http://[::1]:3000/api',
        'http://[::ffff:127.0.0.1]:80/',
        'http://[fe80::1]/link-local',
      ];

      for (const target of ipv6Targets) {
        const check = await validateSafeUrl(target);
        assert.equal(check.safe, false, `Must block IPv6 target ${target}`);
      }
    });

    test('4.4 Rejects non-HTTP protocols and embedded credentials in URLs', async () => {
      const invalidTargets = [
        'ftp://rival.com/data.csv',
        'file:///etc/passwd',
        'http://admin:secret@rival.com/dashboard',
      ];

      for (const target of invalidTargets) {
        const check = await validateSafeUrl(target);
        assert.equal(check.safe, false, `Must reject target ${target}`);
      }
    });

    test('4.5 Socket crawler intercepts redirect hops and blocks forwarding to internal IPs', async () => {
      const trapUrl = `http://127.0.0.1:${ssrfServerPort}/trap-redirect-to-metadata`;
      
      // Execute through secure crawler fetch allowing the initial test port
      const result = await secureCrawlerFetch(trapUrl, { allowLocalTest: true });
      assert.equal(result.ok, false);
      assert.match(result.error || '', /SSRF/i, 'Redirect to cloud metadata must be blocked');
    });
  });

  // =========================================================================
  // 5. External Data Provider & Data Integrity
  // =========================================================================
  describe('5. External Data Provider & Data Integrity', () => {
    test('5.1 DataForSeoLabsAdapter returns DATA_PROVIDER_NOT_CONFIGURED when credentials are missing', async () => {
      const adapter = new DataForSeoLabsAdapter('fake-unconfigured-user', '');
      assert.equal(adapter.isConfigured(), false);

      const res = await adapter.getDomainIntersection('user.com', 'rival.com');
      assert.equal(res.success, false);
      assert.equal(res.code, 'DATA_PROVIDER_NOT_CONFIGURED');
      assert.equal(res.items.length, 0);
    });

    test('5.2 When allowSyntheticFixtures is explicitly true, tags all records SYNTHETIC', async () => {
      const adapter = new DataForSeoLabsAdapter('', '');
      const res = await adapter.getDomainIntersection('acme.com', 'rival.com', { allowSyntheticFixtures: true });

      assert.equal(res.success, true);
      assert.ok(res.items.length > 0);
      for (const item of res.items) {
        assert.equal(item.dataSource, 'SYNTHETIC', 'Fixture must be labeled SYNTHETIC');
        assert.notEqual(item.keyword, '');
      }
    });

    test('5.3 Backlink intersection returns referring domains linking to rival but not user', async () => {
      const adapter = new DataForSeoLabsAdapter('', '');
      const res = await adapter.getBacklinkDomainIntersection('acme.com', 'rival.com', { allowSyntheticFixtures: true });

      assert.equal(res.success, true);
      assert.ok(res.items.length > 0);
      for (const item of res.items) {
        assert.equal(item.userLinksCount, 0, 'User links count must be 0 for gap intersection');
        assert.ok(item.competitorLinksCount >= 1, 'Competitor links count must be at least 1');
      }
    });
  });

  // =========================================================================
  // 6. Deterministic Keyword Gap Classification
  // =========================================================================
  describe('6. Deterministic Keyword Gap Classification', () => {
    test('6.1 MISSING_KEYWORD: User unranked, competitor ranks top 20', () => {
      const cat1 = CompetitorGapService.categorizeKeywordGap(null, 3);
      assert.equal(cat1, 'MISSING_KEYWORD');

      const cat2 = CompetitorGapService.categorizeKeywordGap(null, 18);
      assert.equal(cat2, 'MISSING_KEYWORD');
    });

    test('6.2 RANKING_OPPORTUNITY: Striking distance (user 11-20, rival 1-10)', () => {
      const cat = CompetitorGapService.categorizeKeywordGap(14, 2);
      assert.equal(cat, 'RANKING_OPPORTUNITY');
    });

    test('6.3 COMPETITOR_ADVANTAGE: Rival outranks user by 5+ positions', () => {
      const cat = CompetitorGapService.categorizeKeywordGap(25, 4);
      assert.equal(cat, 'COMPETITOR_ADVANTAGE');
    });

    test('6.4 SHARED_KEYWORD: Both rank on Page 1 (1-10)', () => {
      const cat = CompetitorGapService.categorizeKeywordGap(4, 7);
      assert.equal(cat, 'SHARED_KEYWORD');
    });

    test('6.5 USER_ADVANTAGE: User outranks competitor or rival is unranked', () => {
      const cat1 = CompetitorGapService.categorizeKeywordGap(2, 9);
      assert.equal(cat1, 'USER_ADVANTAGE');

      const cat2 = CompetitorGapService.categorizeKeywordGap(5, null);
      assert.equal(cat2, 'USER_ADVANTAGE');
    });
  });

  // =========================================================================
  // 7. Deterministic Opportunity Scoring Formula
  // =========================================================================
  describe('7. Deterministic Opportunity Scoring Formula', () => {
    test('7.1 Formula boundaries: Score is strictly bounded between 0.00 and 1.00', () => {
      const maxScore = CompetitorGapService.calculateOpportunityScore({
        gapCategory: 'MISSING_KEYWORD',
        competitorRank: 1,
        userRank: null,
        searchVolume: 100000,
        keywordDifficulty: 0,
      });

      assert.ok(maxScore.opportunityScore <= 1.00 && maxScore.opportunityScore >= 0.00);
      assert.equal(maxScore.priority, 'HIGH');
      assert.equal(maxScore.confidence, 1.00);

      const minScore = CompetitorGapService.calculateOpportunityScore({
        gapCategory: 'USER_ADVANTAGE',
        competitorRank: 25,
        userRank: 1,
        searchVolume: 10,
        keywordDifficulty: 100,
      });

      assert.ok(minScore.opportunityScore <= 1.00 && minScore.opportunityScore >= 0.00);
      assert.equal(minScore.priority, 'LOW');
    });

    test('7.2 Missing volume or KD is NOT silently treated as zero; confidence penalized', () => {
      const incompleteScore = CompetitorGapService.calculateOpportunityScore({
        gapCategory: 'MISSING_KEYWORD',
        competitorRank: 4,
        userRank: null,
        searchVolume: null, // missing volume
        keywordDifficulty: null, // missing KD
      });

      assert.ok(incompleteScore.opportunityScore > 0);
      assert.ok(incompleteScore.confidence < 1.00, 'Confidence must reflect missing data completeness');
      assert.equal(incompleteScore.scoringInputs.completeness.hasVolume, false);
      assert.equal(incompleteScore.scoringInputs.completeness.hasKd, false);
    });
  });

  // =========================================================================
  // 8. Queue, Worker & Recommendation Integration
  // =========================================================================
  describe('8. BullMQ Queue & Recommendation Integration', () => {
    let testCompId: string;

    before(async () => {
      const created = await CompetitorRepository.addCompetitor(
        websiteAId,
        orgAId,
        { domain: `rival-worker-${Date.now()}.com`, name: 'Worker Rival' },
        userIdA
      );
      testCompId = created.id;
    });

    after(async () => {
      if (testCompId) {
        await CompetitorRepository.deleteCompetitor(testCompId, websiteAId, orgAId, userIdA).catch(() => {});
      }
    });

    test('8.1 Enqueues competitor analysis job with daily deduplicated ID', async () => {
      const run = await CompetitorRepository.createAnalysisRun({
        organizationId: orgAId,
        websiteId: websiteAId,
        competitorDomainId: testCompId,
        analysisType: 'FULL',
      });

      const job1 = await addCompetitorAnalysisJob({
        analysisRunId: run.id,
        organizationId: orgAId,
        websiteId: websiteAId,
        competitorDomainId: testCompId,
        analysisType: 'FULL',
        allowSyntheticFixtures: true,
      });

      assert.ok(job1.id, 'Job 1 was assigned a deterministic ID');
      assert.match(job1.id!, new RegExp(`comp_analysis_${websiteAId}_${testCompId}_FULL_`));

      // Attempting to enqueue duplicate job for same site/competitor/day deduplicates
      const job2 = await addCompetitorAnalysisJob({
        analysisRunId: run.id,
        organizationId: orgAId,
        websiteId: websiteAId,
        competitorDomainId: testCompId,
        analysisType: 'FULL',
        allowSyntheticFixtures: true,
      });

      assert.equal(job1.id, job2.id, 'Duplicate daily job must share the same deterministic BullMQ jobId');
    });

    test('8.2 Worker executes analysis and populates rankings, backlink gaps, and opportunities', async () => {
      const run = await CompetitorRepository.createAnalysisRun({
        organizationId: orgAId,
        websiteId: websiteAId,
        competitorDomainId: testCompId,
        analysisType: 'FULL',
      });

      const mockJob = {
        id: `mock_job_${Date.now()}`,
        data: {
          analysisRunId: run.id,
          organizationId: orgAId,
          websiteId: websiteAId,
          competitorDomainId: testCompId,
          analysisType: 'FULL' as const,
          allowSyntheticFixtures: true,
        },
      } as any;

      const workerRes = await processCompetitorJob(mockJob);
      assert.equal(workerRes.success, true);
      assert.ok(workerRes.keywordsDiscovered > 0);
      assert.ok(workerRes.backlinkGapsFound > 0);

      // Verify analysis run completed in DB
      const updatedRun = await prisma.competitorAnalysisRun.findUnique({ where: { id: run.id } });
      assert.equal(updatedRun?.status, 'COMPLETED');
      assert.ok(updatedRun?.completedAt);

      // Verify opportunities were generated in DB
      const opps = await CompetitorRepository.getOpportunities(websiteAId, orgAId);
      assert.ok(opps.length > 0, 'Opportunities must be generated from high-value disparities');

      // Test conversion to formal Phase 6.2 Recommendation
      const topOpp = opps[0];
      const convRes = await CompetitorRepository.convertOpportunityToRecommendation(
        topOpp.id,
        websiteAId,
        orgAId,
        userIdA
      );

      assert.ok(convRes.recommendation.id);
      assert.equal(convRes.opportunity.status, 'CONVERTED_TO_RECOMMENDATION');

      // Verify Phase 6.2 recommendation exists in DB
      const rec = await prisma.recommendation.findUnique({
        where: { id: convRes.recommendation.id },
      });
      assert.ok(rec);
      assert.equal(rec?.category, 'CONTENT_GAP');
      assert.equal(rec?.status, 'PENDING');
    });
  });
});
