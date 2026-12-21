import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

export async function seedDemoPreview() {
  console.log('[DemoPreview] Seeding rich demo data across all modules...');

  const orgId = 'org-growthpilot-demo-01';
  const adminUserId = 'user-admin-01';
  const seoUserId = 'user-seo-01';

  // Ensure Organization exists
  await prisma.organization.upsert({
    where: { id: orgId },
    update: {},
    create: {
      id: orgId,
      name: 'GrowthPilot Intelligence',
      slug: 'growthpilot-intelligence',
      timezone: 'Asia/Kolkata',
      currency: 'USD',
      status: 'ACTIVE',
    },
  });

  // 1. Websites Portfolio (3 Websites)
  let mainSite = await prisma.website.findFirst({
    where: { domain: 'mywplan.com' },
  });

  if (!mainSite) {
    mainSite = await prisma.website.create({
      data: {
        id: crypto.randomUUID(),
        organizationId: orgId,
        url: 'https://www.mywplan.com/',
        domain: 'mywplan.com',
        timezone: 'UTC',
        ownerId: adminUserId,
        status: 'ACTIVE',
        isVerified: true,
        verificationToken: 'gp-verify-mywplan',
      },
    });
  }

  const site2 = await prisma.website.upsert({
    where: { id: 'site-growthexample-02' },
    update: {},
    create: {
      id: 'site-growthexample-02',
      organizationId: orgId,
      url: 'https://growthexample.io/',
      domain: 'growthexample.io',
      timezone: 'UTC',
      ownerId: adminUserId,
      status: 'ACTIVE',
      isVerified: true,
      verificationToken: 'gp-verify-growthexample',
    },
  });

  const site3 = await prisma.website.upsert({
    where: { id: 'site-saasbenchmark-03' },
    update: {},
    create: {
      id: 'site-saasbenchmark-03',
      organizationId: orgId,
      url: 'https://saasbenchmark.com/',
      domain: 'saasbenchmark.com',
      timezone: 'UTC',
      ownerId: adminUserId,
      status: 'ACTIVE',
      isVerified: true,
      verificationToken: 'gp-verify-saasbenchmark',
    },
  });

  const mainSiteId = mainSite.id;

  // 2. Integrations (GSC, GA4, Google Ads)
  await prisma.integration.upsert({
    where: { id: 'int-gsc-preview' },
    update: { status: 'CONNECTED' },
    create: {
      id: 'int-gsc-preview',
      organizationId: orgId,
      provider: 'GSC',
      externalAccountId: 'sc-domain:mywplan.com',
      displayName: 'Google Search Console (mywplan.com)',
      scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
      encryptedCredentials: 'enc_mock_token_gsc',
      status: 'CONNECTED',
      lastSyncedAt: new Date(),
    },
  });

  await prisma.integration.upsert({
    where: { id: 'int-ga4-preview' },
    update: { status: 'CONNECTED' },
    create: {
      id: 'int-ga4-preview',
      organizationId: orgId,
      provider: 'GA4',
      externalAccountId: 'properties/301482910',
      displayName: 'Google Analytics 4 (Production)',
      scopes: ['https://www.googleapis.com/auth/analytics.readonly'],
      encryptedCredentials: 'enc_mock_token_ga4',
      status: 'CONNECTED',
      lastSyncedAt: new Date(),
    },
  });

  const adsInt = await prisma.integration.upsert({
    where: { id: 'int-googleads-preview' },
    update: { status: 'CONNECTED' },
    create: {
      id: 'int-googleads-preview',
      organizationId: orgId,
      provider: 'GOOGLE_ADS',
      externalAccountId: 'customers/829-102-4412',
      displayName: 'Google Ads (Production Search & PMax)',
      scopes: ['https://www.googleapis.com/auth/adwords'],
      encryptedCredentials: 'enc_mock_token_ads',
      status: 'CONNECTED',
      lastSyncedAt: new Date(),
    },
  });

  // 3. Ad Account & Ad Daily Metrics (Last 14 days)
  const adAcc = await prisma.adAccount.upsert({
    where: { id: 'adacc-preview-01' },
    update: {},
    create: {
      id: 'adacc-preview-01',
      integrationId: adsInt.id,
      externalCustomerId: '829-102-4412',
      name: 'Acme Cloud & MyWPlan Performance Ads',
      currency: 'USD',
      status: 'ACTIVE',
    },
  });

  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);

    const impressions = BigInt(12000 + Math.floor(Math.sin(i) * 2000) + i * 250);
    const clicks = BigInt(520 + Math.floor(Math.cos(i) * 90) + i * 15);
    const costMicros = BigInt(Math.floor(450 + Math.random() * 80) * 1000000); // ~$450-$530/day
    const conversions = 38 + Math.floor(Math.random() * 12);
    const conversionValueMicros = BigInt(Math.floor(1850 + Math.random() * 300) * 1000000); // ~$1850-$2150/day

    await prisma.adDailyMetric.upsert({
      where: {
        adAccountId_campaignId_date: {
          adAccountId: adAcc.id,
          campaignId: 'camp-pmax-01',
          date: d,
        },
      },
      update: { impressions, clicks, costMicros, conversions, conversionValueMicros },
      create: {
        adAccountId: adAcc.id,
        campaignId: 'camp-pmax-01',
        campaignName: 'PMax - High-Intent Organic Lift',
        date: d,
        impressions,
        clicks,
        costMicros,
        conversions,
        conversionValueMicros,
      },
    });
  }

  // 4. Analytics Daily (GSC & GA4 - Last 14 days)
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);

    const clicks = 850 + Math.floor(Math.sin(i) * 150) + i * 30;
    const impressions = 24000 + Math.floor(Math.cos(i) * 3500) + i * 800;
    const ctr = (clicks / impressions);
    const position = 4.2 - (i * 0.08);

    const gscHash = `gsc-summary-${i}`;
    await prisma.analyticsDaily.upsert({
      where: {
        websiteId_source_date_dimensionsHash: {
          websiteId: mainSiteId,
          source: 'GSC',
          date: d,
          dimensionsHash: gscHash,
        },
      },
      update: {
        metrics: { clicks, impressions, ctr, position: Number(position.toFixed(1)) },
      },
      create: {
        websiteId: mainSiteId,
        source: 'GSC',
        date: d,
        dimensionsHash: gscHash,
        dimensions: { page: '/', query: 'growth marketing automation platform' },
        metrics: { clicks, impressions, ctr, position: Number(position.toFixed(1)) },
      },
    });

    const sessions = 1200 + Math.floor(Math.sin(i) * 200) + i * 40;
    const conversions = 74 + Math.floor(Math.cos(i) * 15);
    const ga4Hash = `ga4-summary-${i}`;

    await prisma.analyticsDaily.upsert({
      where: {
        websiteId_source_date_dimensionsHash: {
          websiteId: mainSiteId,
          source: 'GA4',
          date: d,
          dimensionsHash: ga4Hash,
        },
      },
      update: {
        metrics: { sessions, users: Math.floor(sessions * 0.82), conversions, bounceRate: 0.34 },
      },
      create: {
        websiteId: mainSiteId,
        source: 'GA4',
        date: d,
        dimensionsHash: ga4Hash,
        dimensions: { channel: 'Organic Search' },
        metrics: { sessions, users: Math.floor(sessions * 0.82), conversions, bounceRate: 0.34 },
      },
    });
  }

  // 5. Crawl Run & Pages
  const crawl = await prisma.crawlRun.upsert({
    where: { id: 'crawl-preview-01' },
    update: { pagesCrawled: 156, pagesWithIssues: 12, healthScore: 92, status: 'COMPLETED' },
    create: {
      id: 'crawl-preview-01',
      websiteId: mainSiteId,
      status: 'COMPLETED',
      pagesCrawled: 156,
      pagesWithIssues: 12,
      healthScore: 92,
      startedAt: new Date(Date.now() - 3600000 * 2),
      completedAt: new Date(Date.now() - 3600000 * 1.8),
      config: { maxDepth: 4, pageCap: 300, allowedPaths: [] },
    },
  });

  // Crawl Pages
  const crawlPagesData = [
    { id: 'cp-01', url: 'https://www.mywplan.com/', statusCode: 200, loadTimeMs: 240, title: 'MyWPlan — Next-Gen Strategic Planning & Execution', inlinksCount: 88, outlinksCount: 34 },
    { id: 'cp-02', url: 'https://www.mywplan.com/pricing', statusCode: 200, loadTimeMs: 310, title: 'Transparent Pricing Plans | MyWPlan', inlinksCount: 42, outlinksCount: 18 },
    { id: 'cp-03', url: 'https://www.mywplan.com/features', statusCode: 200, loadTimeMs: 290, title: 'Powerful Feature Suite for Autonomous Marketing', inlinksCount: 65, outlinksCount: 22 },
    { id: 'cp-04', url: 'https://www.mywplan.com/blog/saas-growth-playbook', statusCode: 200, loadTimeMs: 340, title: 'The Ultimate B2B SaaS Growth Playbook for 2026', inlinksCount: 24, outlinksCount: 15 },
    { id: 'cp-05', url: 'https://www.mywplan.com/docs/api-reference', statusCode: 200, loadTimeMs: 195, title: 'GrowthPilot & MyWPlan Developer API Reference', inlinksCount: 18, outlinksCount: 9 },
  ];

  for (const cp of crawlPagesData) {
    await prisma.crawlPage.upsert({
      where: { id: cp.id },
      update: {},
      create: {
        id: cp.id,
        crawlRunId: crawl.id,
        url: cp.url,
        statusCode: cp.statusCode,
        loadTimeMs: cp.loadTimeMs,
        title: cp.title,
        metaDescription: 'Strategic intelligence platform documentation and landing pages.',
        canonicalUrl: cp.url,
        inlinksCount: cp.inlinksCount,
        outlinksCount: cp.outlinksCount,
      },
    });
  }

  // 6. SEO Issues (Diverse Severities)
  const issuesData = [
    {
      id: 'issue-demo-01',
      ruleKey: 'BROKEN_LINK_4XX',
      url: 'https://www.mywplan.com/resources/legacy-whitepaper',
      severity: 'CRITICAL',
      status: 'OPEN',
      evidence: { statusCode: 404, referringPages: ['/blog', '/pricing'] },
      recommendation: 'Configure permanent 301 redirect to /blog/saas-growth-playbook to preserve link equity.',
    },
    {
      id: 'issue-demo-02',
      ruleKey: 'MISSING_H1',
      url: 'https://www.mywplan.com/features/analytics-studio',
      severity: 'HIGH',
      status: 'OPEN',
      evidence: { h1Count: 0 },
      recommendation: 'Inject semantic <h1> tag containing primary keyword: "Real-time Marketing Analytics Studio".',
    },
    {
      id: 'issue-demo-03',
      ruleKey: 'LARGE_IMAGE_ASSET',
      url: 'https://www.mywplan.com/assets/hero-banner.png',
      severity: 'MEDIUM',
      status: 'OPEN',
      evidence: { originalSizeKb: 2840, format: 'PNG' },
      recommendation: 'Convert hero image to modern AVIF/WebP format to reduce payload by ~82%.',
    },
    {
      id: 'issue-demo-04',
      ruleKey: 'DUPLICATE_META_DESCRIPTION',
      url: 'https://www.mywplan.com/solutions/enterprise',
      severity: 'LOW',
      status: 'OPEN',
      evidence: { duplicateWith: '/solutions/scale' },
      recommendation: 'Draft unique, value-oriented 155-character meta descriptions for both landing pages.',
    },
  ];

  for (const iss of issuesData) {
    await prisma.seoIssue.upsert({
      where: { id: iss.id },
      update: {},
      create: {
        id: iss.id,
        websiteId: mainSiteId,
        ruleKey: iss.ruleKey,
        url: iss.url,
        severity: iss.severity as any,
        status: iss.status as any,
        evidence: iss.evidence,
        recommendation: iss.recommendation,
        ownerId: seoUserId,
      },
    });
  }

  // 7. SEO Keywords
  const keywordsList = [
    { keyword: 'growth marketing automation', searchIntent: 'COMMERCIAL', searchVolume: 8400, difficulty: 48, userRank: 3 },
    { keyword: 'b2b saas seo analytics', searchIntent: 'INFORMATIONAL', searchVolume: 5200, difficulty: 56, userRank: 5 },
    { keyword: 'autonomous marketing pilot', searchIntent: 'COMMERCIAL', searchVolume: 2900, difficulty: 38, userRank: 1 },
    { keyword: 'content operations platform', searchIntent: 'TRANSACTIONAL', searchVolume: 6100, difficulty: 64, userRank: 8 },
    { keyword: 'enterprise organic search audit', searchIntent: 'NAVIGATIONAL', searchVolume: 4300, difficulty: 42, userRank: 4 },
  ];

  for (let i = 0; i < keywordsList.length; i++) {
    const kw = keywordsList[i];
    await prisma.keyword.upsert({
      where: { id: `kw-demo-${i + 1}` },
      update: {},
      create: {
        id: `kw-demo-${i + 1}`,
        websiteId: mainSiteId,
        keyword: kw.keyword,
        targetUrl: 'https://www.mywplan.com/',
        searchIntent: kw.searchIntent as any,
        priority: 'HIGH',
        tags: ['Core Product', 'Tier-1'],
      },
    });
  }

  // 8. Backlinks & Outreach Prospects
  const backlinksData = [
    { id: 'bl-demo-01', sourceDomain: 'techcrunch.com', sourceUrl: 'https://techcrunch.com/2026/08/top-marketing-ai-startups', targetUrl: 'https://www.mywplan.com/', anchorText: 'MyWPlan autonomous growth platform', relAttribute: 'dofollow', attributes: ['dofollow'], anchorCategory: 'BRANDED' },
    { id: 'bl-demo-02', sourceDomain: 'searchenginejournal.com', sourceUrl: 'https://searchenginejournal.com/modern-crawl-health-audits', targetUrl: 'https://www.mywplan.com/features', anchorText: 'modern real-time crawler', relAttribute: 'dofollow', attributes: ['dofollow'], anchorCategory: 'EXACT_MATCH' },
    { id: 'bl-demo-03', sourceDomain: 'forbes.com', sourceUrl: 'https://forbes.com/business/innovations-in-b2b-saas', targetUrl: 'https://www.mywplan.com/', anchorText: 'GrowthPilot intelligence engine', relAttribute: 'nofollow', attributes: ['nofollow'], anchorCategory: 'BRANDED' },
    { id: 'bl-demo-04', sourceDomain: 'github.com', sourceUrl: 'https://github.com/growthpilot/awesome-marketing-tools', targetUrl: 'https://www.mywplan.com/docs', anchorText: 'documentation & API specs', relAttribute: 'dofollow', attributes: ['dofollow'], anchorCategory: 'GENERIC' },
    { id: 'bl-demo-05', sourceDomain: 'dev.to', sourceUrl: 'https://dev.to/engineering/building-high-throughput-crawlers', targetUrl: 'https://www.mywplan.com/blog', anchorText: 'read full benchmark analysis', relAttribute: 'dofollow', attributes: ['dofollow'], anchorCategory: 'PARTIAL_MATCH' },
  ];

  for (const bl of backlinksData) {
    await prisma.backlink.upsert({
      where: { id: bl.id },
      update: {},
      create: {
        id: bl.id,
        organizationId: orgId,
        websiteId: mainSiteId,
        sourceDomain: bl.sourceDomain,
        sourceUrl: bl.sourceUrl,
        targetUrl: bl.targetUrl,
        anchorText: bl.anchorText,
        relAttribute: bl.relAttribute,
        attributes: bl.attributes,
        anchorCategory: bl.anchorCategory,
        status: 'ACTIVE',
        provider: 'CSV_IMPORT',
      },
    });
  }

  // 9. Competitors & Competitor Gap Intelligence
  const comp1 = await prisma.competitorDomain.upsert({
    where: { websiteId_domain: { websiteId: mainSiteId, domain: 'coursera.org' } },
    update: {},
    create: {
      organizationId: orgId,
      websiteId: mainSiteId,
      domain: 'coursera.org',
      name: 'Coursera Global',
      status: 'ACTIVE',
    },
  });

  const comp2 = await prisma.competitorDomain.upsert({
    where: { websiteId_domain: { websiteId: mainSiteId, domain: 'udemy.com' } },
    update: {},
    create: {
      organizationId: orgId,
      websiteId: mainSiteId,
      domain: 'udemy.com',
      name: 'Udemy Learning',
      status: 'ACTIVE',
    },
  });

  // Competitor Keyword Rankings
  const compKwRankings = [
    { competitorDomainId: comp1.id, keyword: 'digital marketing certification', searchIntent: 'COMMERCIAL', searchVolume: 24500, keywordDifficulty: 62, competitorRank: 2, userRank: 7, gapCategory: 'RANKING_OPPORTUNITY' },
    { competitorDomainId: comp1.id, keyword: 'executive mba data analytics', searchIntent: 'INFORMATIONAL', searchVolume: 18200, keywordDifficulty: 74, competitorRank: 1, userRank: null, gapCategory: 'MISSING_KEYWORD' },
    { competitorDomainId: comp2.id, keyword: 'practical computer courses online', searchIntent: 'TRANSACTIONAL', searchVolume: 12000, keywordDifficulty: 41, competitorRank: 3, userRank: 2, gapCategory: 'COMPETITOR_ADVANTAGE' },
  ];

  for (let i = 0; i < compKwRankings.length; i++) {
    const ck = compKwRankings[i];
    await prisma.competitorKeywordRanking.upsert({
      where: { id: `ckr-demo-${i + 1}` },
      update: {},
      create: {
        id: `ckr-demo-${i + 1}`,
        competitorDomainId: ck.competitorDomainId,
        keyword: ck.keyword,
        searchIntent: ck.searchIntent,
        searchVolume: ck.searchVolume,
        keywordDifficulty: ck.keywordDifficulty,
        competitorRank: ck.competitorRank,
        userRank: ck.userRank,
        gapCategory: ck.gapCategory,
        dataSource: 'DATAFORSEO_LIVE',
      },
    });
  }

  // Competitor Content Audits
  await prisma.competitorContentAudit.upsert({
    where: { id: 'cca-demo-01' },
    update: {},
    create: {
      id: 'cca-demo-01',
      competitorDomainId: comp1.id,
      competitorUrl: 'https://coursera.org/specializations/digital-marketing',
      keyword: 'digital marketing specialization',
      competitorWordCount: 3240,
      userWordCount: 1450,
      competitorH1Count: 1,
      userH1Count: 1,
      competitorH2Count: 8,
      userH2Count: 3,
      competitorSchemaTypes: ['Course', 'EducationalOrganization', 'BreadcrumbList'],
      crawlStatus: 'SUCCESS',
    },
  });

  // Competitor Backlink Gap
  await prisma.competitorBacklinkGap.upsert({
    where: {
      competitorDomainId_referringDomain: {
        competitorDomainId: comp1.id,
        referringDomain: 'medium.com',
      },
    },
    update: {},
    create: {
      competitorDomainId: comp1.id,
      referringDomain: 'medium.com',
      domainAuthority: 89,
      competitorLinksCount: 142,
      userLinksCount: 0,
      dataSource: 'DATAFORSEO_LIVE',
    },
  });

  // Competitor Opportunities
  await prisma.competitorOpportunity.upsert({
    where: { id: 'opp-preview-01' },
    update: {},
    create: {
      id: 'opp-preview-01',
      organizationId: orgId,
      websiteId: mainSiteId,
      competitorDomainId: comp1.id,
      type: 'KEYWORD_GAP',
      title: 'Target High-Intent "Growth Marketing Certification" Keyword Cluster',
      description: 'Coursera ranks #2 for 24.5k monthly search volume queries with thin content. Creating a dedicated benchmark pillar page will easily recapture top 3 positions.',
      priority: 'HIGH',
      opportunityScore: 0.94,
      confidence: 0.96,
      suggestedAction: '1. Publish long-form landing page with interactive syllabus.\n2. Add Course and FAQ JSON-LD schemas.\n3. Build 3 targeted editorial inlinks from partner domains.',
      status: 'OPEN',
    },
  });

  // 10. Campaigns & Tasks
  await prisma.campaign.upsert({
    where: { id: 'camp-q4-acceleration' },
    update: {},
    create: {
      id: 'camp-q4-acceleration',
      organizationId: orgId,
      name: 'Q4 Enterprise Cloud Acceleration',
      channel: 'MULTI_CHANNEL',
      goal: 'LEAD_GENERATION',
      budgetMicros: BigInt(50000000000), // $50,000
      currency: 'USD',
      startDate: new Date('2026-10-01'),
      endDate: new Date('2026-12-31'),
      status: 'ACTIVE',
      ownerId: adminUserId,
    },
  });

  const tasksData = [
    { id: 'task-demo-01', title: 'Implement 301 redirect for legacy whitepaper', priority: 'URGENT', status: 'TODO', dueAt: new Date(Date.now() + 86400000 * 3), labels: ['SEO', 'Technical', 'P0'] },
    { id: 'task-demo-02', title: 'Inject semantic <h1> in features/analytics-studio', priority: 'HIGH', status: 'IN_PROGRESS', dueAt: new Date(Date.now() + 86400000 * 5), labels: ['SEO', 'On-Page'] },
    { id: 'task-demo-03', title: 'Review Q4 Content Strategy and AI Briefs', priority: 'MEDIUM', status: 'TODO', dueAt: new Date(Date.now() + 86400000 * 7), labels: ['Content', 'Review'] },
    { id: 'task-demo-04', title: 'Authorize GA4 Real-time Conversion Stream', priority: 'LOW', status: 'DONE', dueAt: new Date(Date.now() - 86400000 * 2), labels: ['Analytics', 'Telemetry'] },
  ];

  for (const t of tasksData) {
    await prisma.task.upsert({
      where: { id: t.id },
      update: {},
      create: {
        id: t.id,
        organizationId: orgId,
        title: t.title,
        description: `Autonomous task generated from system diagnostics and operational sprint plans.`,
        priority: t.priority as any,
        status: t.status as any,
        dueAt: t.dueAt,
        labels: t.labels,
        ownerId: adminUserId,
        assigneeId: seoUserId,
      },
    });
  }

  // 11. AI Assistant Recommendations
  const recsData = [
    {
      id: 'rec-demo-01',
      title: 'Optimize Core Web Vitals on Pricing Tier Matrix',
      category: 'TECHNICAL_SEO',
      type: 'SEO_IMPROVEMENT',
      impactHypothesis: 'Eliminating layout shift (CLS 0.28 -> 0.04) and preloading web fonts will improve mobile conversion by ~18%.',
      effort: 'LOW',
      confidence: 0.95,
      suggestedAction: 'Apply explicit height dimensions to pricing cards and utilize font-display: swap in CSS root.',
      status: 'PENDING',
    },
    {
      id: 'rec-demo-02',
      title: 'Publish Comprehensive Article on "FinOps Multi-Cloud Egress"',
      category: 'CONTENT_GAP',
      type: 'CONTENT_GAP',
      impactHypothesis: 'Capturing uncontested commercial search intent will yield an estimated 4,200 monthly high-intent organic visitors within 30 days.',
      effort: 'MEDIUM',
      confidence: 0.91,
      suggestedAction: 'Generate AI draft outline in Studio and assign to editorial review board.',
      status: 'PENDING',
    },
  ];

  for (const r of recsData) {
    await prisma.recommendation.upsert({
      where: { id: r.id },
      update: {},
      create: {
        id: r.id,
        organizationId: orgId,
        websiteId: mainSiteId,
        title: r.title,
        category: r.category,
        type: r.type,
        impactHypothesis: r.impactHypothesis,
        effort: r.effort,
        confidence: r.confidence,
        suggestedAction: r.suggestedAction,
        status: r.status,
      },
    });
  }

  // 12. Social Accounts & Posts
  const socialAcc1 = await prisma.socialAccount.upsert({
    where: { id: 'soc-acc-linkedin' },
    update: {},
    create: {
      id: 'soc-acc-linkedin',
      organizationId: orgId,
      platform: 'LINKEDIN',
      externalAccountId: 'urn:li:organization:9948210',
      displayName: 'GrowthPilot Intelligence',
      accountHandle: '@growthpilot-hq',
      status: 'ACTIVE',
      profileImageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
    },
  });

  const socialAcc2 = await prisma.socialAccount.upsert({
    where: { id: 'soc-acc-twitter' },
    update: {},
    create: {
      id: 'soc-acc-twitter',
      organizationId: orgId,
      platform: 'TWITTER',
      externalAccountId: '14920491029',
      displayName: 'GrowthPilot AI',
      accountHandle: '@growthpilot_ai',
      status: 'ACTIVE',
      profileImageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    },
  });

  const post1 = await prisma.socialPost.upsert({
    where: { id: 'post-demo-01' },
    update: {},
    create: {
      id: 'post-demo-01',
      organizationId: orgId,
      content: '🚀 Thrilled to announce the launch of GrowthPilot 2.0! Autonomous marketing telemetry, live GSC/GA4 ingestion, and unified competitor gap audits in one seamless workspace.\n\nLearn more: https://mywplan.com',
      status: 'PUBLISHED',
      publishedAt: new Date(Date.now() - 3600000 * 24),
      ownerId: adminUserId,
    },
  });

  await prisma.socialPostMetric.upsert({
    where: { id: 'metric-post-01' },
    update: {},
    create: {
      id: 'metric-post-01',
      postId: post1.id,
      platform: 'LINKEDIN',
      impressions: 14200,
      reach: 9800,
      likes: 486,
      comments: 62,
      shares: 38,
      clicks: 840,
      engagementRate: 0.076,
    },
  });

  // 13. Reports Center
  const rep1 = await prisma.report.upsert({
    where: { id: 'rep-demo-01' },
    update: {},
    create: {
      id: 'rep-demo-01',
      organizationId: orgId,
      title: 'Executive Cross-Channel ROI & Telemetry Audit',
      templateType: 'EXECUTIVE',
      status: 'ACTIVE',
      schedule: 'MONTHLY',
    },
  });

  await prisma.reportRun.upsert({
    where: { id: 'reprun-demo-01' },
    update: {},
    create: {
      id: 'reprun-demo-01',
      reportId: rep1.id,
      status: 'COMPLETED',
      fileFormat: 'PDF',
      filePath: '/downloads/executive-report-nov-2026.pdf',
      generatedAt: new Date(Date.now() - 3600000 * 12),
    },
  });

  const rep2 = await prisma.report.upsert({
    where: { id: 'rep-demo-02' },
    update: {},
    create: {
      id: 'rep-demo-02',
      organizationId: orgId,
      title: 'Technical SEO Health & Crawler In-Depth Diagnostics',
      templateType: 'SEO',
      status: 'ACTIVE',
      schedule: 'WEEKLY',
    },
  });

  await prisma.reportRun.upsert({
    where: { id: 'reprun-demo-02' },
    update: {},
    create: {
      id: 'reprun-demo-02',
      reportId: rep2.id,
      status: 'COMPLETED',
      fileFormat: 'CSV',
      filePath: '/downloads/seo-crawler-audit-nov-2026.csv',
      generatedAt: new Date(Date.now() - 3600000 * 6),
    },
  });

  console.log('[DemoPreview] Successfully seeded all modules with rich preview data!');
}

if (require.main === module) {
  seedDemoPreview()
    .catch((err) => {
      console.error('[DemoPreview] Failed to seed:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
