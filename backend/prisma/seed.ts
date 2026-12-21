import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export async function seedDatabase() {
  console.log('[Seed] Seeding GrowthPilot PostgreSQL database...');

  const orgId = 'org-growthpilot-demo-01';
  const adminUserId = 'user-admin-01';
  const seoUserId = 'user-seo-01';
  const brandId = 'brand-acme-cloud';
  const websiteId = 'site-acme-cloud';
  const crawlRunId = 'crawl-01';

  // 1. Organization
  await prisma.organization.upsert({
    where: { id: orgId },
    update: {},
    create: {
      id: orgId,
      name: 'Peocit Technology',
      slug: 'peocit-technology',
      logoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
      timezone: 'America/New_York',
      currency: 'USD',
      settings: { enableAi: true, defaultCrawlDepth: 3 },
      status: 'ACTIVE',
    },
  });

  // 2. Users
  const adminPasswordHash = await bcrypt.hash('AdminSecurePass123!', 10);
  const seoPasswordHash = await bcrypt.hash('SeoExpertPass123!', 10);

  await prisma.user.upsert({
    where: { id: adminUserId },
    update: { passwordHash: adminPasswordHash },
    create: {
      id: adminUserId,
      email: 'alex.chen@acmeglobal.com',
      passwordHash: adminPasswordHash,
      name: 'Alex Chen',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      status: 'ACTIVE',
      preferences: { theme: 'dark', notifications: true },
    },
  });

  await prisma.user.upsert({
    where: { id: seoUserId },
    update: { passwordHash: seoPasswordHash },
    create: {
      id: seoUserId,
      email: 'sarah.miller@acmeglobal.com',
      passwordHash: seoPasswordHash,
      name: 'Sarah Miller',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
      status: 'ACTIVE',
      preferences: { theme: 'dark', notifications: true },
    },
  });

  // 3. Memberships
  await prisma.membership.upsert({
    where: { organizationId_userId: { organizationId: orgId, userId: adminUserId } },
    update: { role: 'ORG_ADMIN' },
    create: {
      id: 'mem-admin-01',
      organizationId: orgId,
      userId: adminUserId,
      role: 'ORG_ADMIN',
      status: 'ACTIVE',
    },
  });

  await prisma.membership.upsert({
    where: { organizationId_userId: { organizationId: orgId, userId: seoUserId } },
    update: { role: 'SEO_SPECIALIST' },
    create: {
      id: 'mem-seo-01',
      organizationId: orgId,
      userId: seoUserId,
      role: 'SEO_SPECIALIST',
      status: 'ACTIVE',
    },
  });

  // 4. Brands & Websites
  await prisma.brand.upsert({
    where: { id: brandId },
    update: {},
    create: {
      id: brandId,
      organizationId: orgId,
      name: 'Acme Cloud Platform',
      market: 'North America',
      language: 'en',
      tags: ['B2B', 'SaaS', 'Cloud'],
    },
  });

  await prisma.website.upsert({
    where: { id: websiteId },
    update: {},
    create: {
      id: websiteId,
      organizationId: orgId,
      brandId: brandId,
      url: 'https://acmecloud.io',
      domain: 'acmecloud.io',
      timezone: 'America/New_York',
      ownerId: adminUserId,
      status: 'ACTIVE',
      verificationToken: 'gp-verify-9912fa8c',
      isVerified: true,
      settings: { autoCrawlWeekly: true },
    },
  });

  // 5. Crawl Run & Pages
  await prisma.crawlRun.upsert({
    where: { id: crawlRunId },
    update: {},
    create: {
      id: crawlRunId,
      websiteId: websiteId,
      config: { maxDepth: 3, pageCap: 250, allowedPaths: [] },
      status: 'COMPLETED',
      pagesCrawled: 142,
      pagesWithIssues: 18,
      healthScore: 84,
      startedAt: new Date('2026-11-10T08:00:00Z'),
      completedAt: new Date('2026-11-10T08:04:12Z'),
    },
  });

  const pageCount = await prisma.crawlPage.count({ where: { crawlRunId } });
  if (pageCount === 0) {
    await prisma.crawlPage.createMany({
      data: [
        {
          id: 'page-01',
          crawlRunId: crawlRunId,
          url: 'https://acmecloud.io/',
          statusCode: 200,
          loadTimeMs: 380,
          title: 'Acme Cloud — Autonomous Enterprise Cloud Orchestration',
          metaDescription: 'Scale your infrastructure autonomously with Acme Cloud. Trusted by Fortune 500 engineering teams.',
          canonicalUrl: 'https://acmecloud.io/',
          h1Headings: ['Enterprise Cloud Reimagined'],
          metaRobots: 'index, follow',
          inlinksCount: 45,
          outlinksCount: 22,
        },
        {
          id: 'page-02',
          crawlRunId: crawlRunId,
          url: 'https://acmecloud.io/pricing',
          statusCode: 200,
          loadTimeMs: 420,
          title: 'Pricing & Tiers | Acme Cloud',
          metaDescription: 'Predictable pricing plans for Acme Cloud.',
          canonicalUrl: 'https://acmecloud.io/pricing',
          h1Headings: ['Simple, Predictable Cloud Pricing'],
          metaRobots: 'index, follow',
          inlinksCount: 28,
          outlinksCount: 15,
        },
        {
          id: 'page-03',
          crawlRunId: crawlRunId,
          url: 'https://acmecloud.io/blog/legacy-migration-guide',
          statusCode: 404,
          loadTimeMs: 190,
          title: '404 Not Found',
          metaDescription: '',
          canonicalUrl: '',
          h1Headings: ['Page Not Found'],
          metaRobots: 'noindex',
          inlinksCount: 6,
          outlinksCount: 0,
        },
      ],
    });
  }

  // 6. SEO Issues
  await prisma.seoIssue.upsert({
    where: { id: 'issue-01' },
    update: {},
    create: {
      id: 'issue-01',
      websiteId: websiteId,
      ruleKey: 'BROKEN_LINK_4XX',
      url: 'https://acmecloud.io/blog/legacy-migration-guide',
      severity: 'CRITICAL',
      evidence: { statusCode: 404, linkedFrom: ['https://acmecloud.io/resources', 'https://acmecloud.io/blog'] },
      recommendation: 'Fix internal links pointing to this 404 URL or configure a 301 redirect to the modern migration guide.',
      status: 'OPEN',
      ownerId: seoUserId,
    },
  });

  await prisma.seoIssue.upsert({
    where: { id: 'issue-02' },
    update: {},
    create: {
      id: 'issue-02',
      websiteId: websiteId,
      ruleKey: 'MISSING_TITLE',
      url: 'https://acmecloud.io/pricing',
      severity: 'HIGH',
      evidence: { titleTagLength: 0 },
      recommendation: 'Add an informative, keyword-targeted <title> tag between 50-60 characters including brand suffix.',
      status: 'OPEN',
      ownerId: seoUserId,
    },
  });

  // 7. Keywords
  await prisma.keyword.upsert({
    where: { id: 'kw-01' },
    update: {},
    create: {
      id: 'kw-01',
      websiteId: websiteId,
      keyword: 'enterprise cloud orchestration',
      targetUrl: 'https://acmecloud.io/',
      searchIntent: 'COMMERCIAL',
      priority: 'HIGH',
      tags: ['Core Product', 'B2B'],
    },
  });

  await prisma.keyword.upsert({
    where: { id: 'kw-02' },
    update: {},
    create: {
      id: 'kw-02',
      websiteId: websiteId,
      keyword: 'kubernetes multi-cloud cost',
      targetUrl: 'https://acmecloud.io/pricing',
      searchIntent: 'INFORMATIONAL',
      priority: 'HIGH',
      tags: ['Content Pillar'],
    },
  });

  // 8. Backlinks
  await prisma.backlink.upsert({
    where: { id: 'bl-01' },
    update: {},
    create: {
      id: 'bl-01',
      websiteId: websiteId,
      sourceUrl: 'https://techcrunch.com/2026/09/15/top-cloud-scale-startups',
      sourceDomain: 'techcrunch.com',
      targetUrl: 'https://acmecloud.io/',
      anchorText: 'Acme Cloud autonomous engine',
      attributes: ['dofollow'],
      provider: 'SEMRUSH_MOCK',
      status: 'ACTIVE',
    },
  });

  // 9. Content Items & Versions
  await prisma.contentItem.upsert({
    where: { id: 'content-01' },
    update: {},
    create: {
      id: 'content-01',
      organizationId: orgId,
      websiteId: websiteId,
      type: 'BLOG_POST',
      title: 'How to Reduce Multi-Cloud Ingress Costs by 40%',
      brief: {
        topic: 'Cloud FinOps Ingress Engineering',
        audience: 'VP Engineering & Cloud Architects',
        primaryKeyword: 'multi-cloud egress cost reduction',
        targetUrl: 'https://acmecloud.io/blog/multi-cloud-cost-guide',
        outline: ['1. The Hidden Tax of Cloud Networking', '2. Architectural Patterns for Edge Caching', '3. Case Study: 40% Savings'],
      },
      bodyMarkdown: '# How to Reduce Multi-Cloud Ingress Costs by 40%\n\nModern cloud infrastructure requires strategic edge routing to minimize cross-region data transfer fees...',
      status: 'IN_REVIEW',
      ownerId: seoUserId,
      version: 2,
      scheduledFor: new Date('2026-11-25T14:00:00Z'),
    },
  });

  // 10. Campaigns
  await prisma.campaign.upsert({
    where: { id: 'camp-01' },
    update: {},
    create: {
      id: 'camp-01',
      organizationId: orgId,
      name: 'Q4 Enterprise Cloud Acceleration',
      channel: 'MULTI_CHANNEL',
      goal: 'LEAD_GENERATION',
      budgetMicros: BigInt(45000000000),
      currency: 'USD',
      startDate: new Date('2026-10-01'),
      endDate: new Date('2026-12-31'),
      status: 'ACTIVE',
      ownerId: adminUserId,
    },
  });

  // 11. Tasks
  await prisma.task.upsert({
    where: { id: 'task-seo-01' },
    update: {},
    create: {
      id: 'task-seo-01',
      organizationId: orgId,
      title: 'Fix 404 redirect for /blog/legacy-migration-guide',
      description: 'Implement a permanent 301 redirect to the modern cloud migration guide to recover link equity.',
      status: 'TODO',
      priority: 'URGENT',
      ownerId: adminUserId,
      assigneeId: seoUserId,
      dueAt: new Date('2026-11-18T00:00:00Z'),
      labels: ['SEO', 'Technical Fix', 'P0'],
      linkedEntityType: 'SEO_ISSUE',
      linkedEntityId: 'issue-01',
    },
  });

  // 12. Recommendations
  await prisma.recommendation.upsert({
    where: { id: 'rec-01' },
    update: {},
    create: {
      id: 'rec-01',
      organizationId: orgId,
      websiteId: websiteId,
      type: 'SEO_IMPROVEMENT',
      impactHypothesis: 'Adding target <title> and meta descriptions to pricing page is projected to recover 15-22% organic search impressions in 14 days.',
      effort: 'LOW',
      confidence: 0.92,
      evidence: { currentCtr: '1.2%', pageViews: 12400, missingMetadataCount: 2 },
      suggestedAction: 'Update /pricing metadata with proposed title: "Cloud Pricing & ROI Calculator | Acme Cloud"',
      status: 'PENDING',
      ownerId: seoUserId,
    },
  });

  // 13. Integrations
  await prisma.integration.upsert({
    where: { id: 'int-gsc-01' },
    update: {},
    create: {
      id: 'int-gsc-01',
      organizationId: orgId,
      provider: 'GSC',
      externalAccountId: 'sc-domain:acmecloud.io',
      displayName: 'Google Search Console (acmecloud.io)',
      scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
      encryptedCredentials: 'enc_mock_token_gsc',
      status: 'CONNECTED',
      lastSyncedAt: new Date('2026-11-12T04:00:00Z'),
    },
  });

  await prisma.integration.upsert({
    where: { id: 'int-ga4-01' },
    update: {},
    create: {
      id: 'int-ga4-01',
      organizationId: orgId,
      provider: 'GA4',
      externalAccountId: 'properties/39821092',
      displayName: 'Google Analytics 4 (Production)',
      scopes: ['https://www.googleapis.com/auth/analytics.readonly'],
      encryptedCredentials: 'enc_mock_token_ga4',
      status: 'CONNECTED',
      lastSyncedAt: new Date('2026-11-12T04:15:00Z'),
    },
  });

  // 14. Audit Logs
  await prisma.auditLog.upsert({
    where: { id: 'aud-01' },
    update: {},
    create: {
      id: 'aud-01',
      organizationId: orgId,
      actorId: adminUserId,
      action: 'ORGANIZATION_CREATED',
      entityType: 'ORGANIZATION',
      entityId: orgId,
      outcome: 'SUCCESS',
      ipAddress: '192.0.2.1',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      metadata: { orgName: 'Peocit Technology' },
      occurredAt: new Date('2026-01-01T00:00:00Z'),
    },
  });

  console.log('[Seed] Seeding completed successfully!');
}

if (require.main === module) {
  seedDatabase()
    .catch((e) => {
      console.error('[Seed] Error during seeding:', e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
