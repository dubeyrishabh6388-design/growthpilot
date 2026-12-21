import { v4 as uuidv4 } from 'uuid';
import { hashPassword } from './utils/crypto.js';

export interface DBStore {
  organizations: any[];
  users: any[];
  memberships: any[];
  brands: any[];
  websites: any[];
  crawlRuns: any[];
  crawlPages: any[];
  seoIssues: any[];
  integrations: any[];
  syncRuns: any[];
  keywords: any[];
  keywordObservations: any[];
  backlinks: any[];
  outreachProspects: any[];
  contentItems: any[];
  contentVersions: any[];
  socialAccounts: any[];
  socialPosts: any[];
  socialPostTargets: any[];
  adAccounts: any[];
  adDailyMetrics: any[];
  analyticsDaily: any[];
  campaigns: any[];
  tasks: any[];
  approvals: any[];
  recommendations: any[];
  reports: any[];
  reportRuns: any[];
  auditLogs: any[];
}

export const db: DBStore = {
  organizations: [],
  users: [],
  memberships: [],
  brands: [],
  websites: [],
  crawlRuns: [],
  crawlPages: [],
  seoIssues: [],
  integrations: [],
  syncRuns: [],
  keywords: [],
  keywordObservations: [],
  backlinks: [],
  outreachProspects: [],
  contentItems: [],
  contentVersions: [],
  socialAccounts: [],
  socialPosts: [],
  socialPostTargets: [],
  adAccounts: [],
  adDailyMetrics: [],
  analyticsDaily: [],
  campaigns: [],
  tasks: [],
  approvals: [],
  recommendations: [],
  reports: [],
  reportRuns: [],
  auditLogs: [],
};

let seedPromise: Promise<void> | null = null;

// Seed realistic enterprise marketing platform data
export async function seedInitialData(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    if (db.users.length > 0) return;

    const orgId = 'org-growthpilot-demo-01';

    // Users
    const demoPassword = await hashPassword('Pass@1234');
    const demoUserId = '61598273-2178-4b24-91e8-6a38f0da5a0a';
    const adminUserId = demoUserId;
    const seoUserId = demoUserId;
    db.users.push({
      id: demoUserId,
      email: 'demo@growth.com',
      passwordHash: demoPassword,
      name: 'GrowthPilot Admin',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      status: 'ACTIVE',
      preferences: { theme: 'dark', notifications: true },
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-01T00:00:00Z'),
    });

    db.organizations.push({
      id: orgId,
      name: 'Peocit Technology',
      slug: 'peocit-technology',
      logoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
      timezone: 'America/New_York',
      currency: 'USD',
      settings: { enableAi: true, defaultCrawlDepth: 3 },
      status: 'ACTIVE',
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-01T00:00:00Z'),
    });

    // Memberships
    db.memberships.push({
      id: 'mem-admin-01',
      organizationId: orgId,
      userId: adminUserId,
      role: 'ORG_ADMIN',
      status: 'ACTIVE',
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-01T00:00:00Z'),
    });

    db.memberships.push({
      id: 'mem-seo-01',
      organizationId: orgId,
      userId: seoUserId,
      role: 'SEO_SPECIALIST',
      status: 'ACTIVE',
      createdAt: new Date('2026-01-02T00:00:00Z'),
      updatedAt: new Date('2026-01-02T00:00:00Z'),
    });

    // Brands
    const brandId = 'brand-acme-cloud';
    db.brands.push({
      id: brandId,
      organizationId: orgId,
      name: 'Acme Cloud Platform',
      market: 'North America',
      language: 'en',
      tags: ['B2B', 'SaaS', 'Cloud'],
      createdAt: new Date('2026-01-05T00:00:00Z'),
      updatedAt: new Date('2026-01-05T00:00:00Z'),
    });

    // Websites
    const websiteId = 'site-acme-cloud';
    db.websites.push({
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
      createdAt: new Date('2026-01-10T00:00:00Z'),
      updatedAt: new Date('2026-01-10T00:00:00Z'),
    });

    // Crawl Run
    const crawlRunId = 'crawl-01';
    db.crawlRuns.push({
      id: crawlRunId,
      websiteId: websiteId,
      config: { maxDepth: 3, pageCap: 250, allowedPaths: [] },
      status: 'COMPLETED',
      pagesCrawled: 142,
      pagesWithIssues: 18,
      healthScore: 84,
      startedAt: new Date('2026-11-10T08:00:00Z'),
      completedAt: new Date('2026-11-10T08:04:12Z'),
      createdAt: new Date('2026-11-10T08:00:00Z'),
    });

    // Crawl Pages
    db.crawlPages.push(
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
        createdAt: new Date('2026-11-10T08:01:00Z'),
      },
      {
        id: 'page-02',
        crawlRunId: crawlRunId,
        url: 'https://acmecloud.io/pricing',
        statusCode: 200,
        loadTimeMs: 420,
        title: '',
        metaDescription: 'Pricing plans for Acme Cloud.',
        canonicalUrl: 'https://acmecloud.io/pricing',
        h1Headings: ['Simple, Predictable Cloud Pricing'],
        metaRobots: 'index, follow',
        inlinksCount: 28,
        outlinksCount: 15,
        createdAt: new Date('2026-11-10T08:01:30Z'),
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
        createdAt: new Date('2026-11-10T08:02:15Z'),
      }
    );

    // SEO Issues
    db.seoIssues.push(
      {
        id: 'issue-01',
        websiteId: websiteId,
        ruleKey: 'BROKEN_LINK_4XX',
        url: 'https://acmecloud.io/blog/legacy-migration-guide',
        severity: 'CRITICAL',
        evidence: { statusCode: 404, linkedFrom: ['https://acmecloud.io/resources', 'https://acmecloud.io/blog'] },
        recommendation: 'Fix internal links pointing to this 404 URL or configure a 301 redirect to the modern migration guide.',
        status: 'OPEN',
        firstSeenAt: new Date('2026-11-10T08:02:15Z'),
        lastSeenAt: new Date('2026-11-10T08:02:15Z'),
        ownerId: seoUserId,
        dueDate: new Date('2026-11-18T00:00:00Z'),
        taskId: 'task-seo-01',
        createdAt: new Date('2026-11-10T08:02:15Z'),
        updatedAt: new Date('2026-11-10T08:02:15Z'),
      },
      {
        id: 'issue-02',
        websiteId: websiteId,
        ruleKey: 'MISSING_TITLE',
        url: 'https://acmecloud.io/pricing',
        severity: 'HIGH',
        evidence: { titleTagLength: 0 },
        recommendation: 'Add an informative, keyword-targeted <title> tag between 50-60 characters including brand suffix.',
        status: 'OPEN',
        firstSeenAt: new Date('2026-11-10T08:01:30Z'),
        lastSeenAt: new Date('2026-11-10T08:01:30Z'),
        ownerId: seoUserId,
        dueDate: new Date('2026-11-20T00:00:00Z'),
        createdAt: new Date('2026-11-10T08:01:30Z'),
        updatedAt: new Date('2026-11-10T08:01:30Z'),
      },
      {
        id: 'issue-03',
        websiteId: websiteId,
        ruleKey: 'MULTIPLE_H1',
        url: 'https://acmecloud.io/features',
        severity: 'MEDIUM',
        evidence: { h1Count: 3, h1s: ['Features Overview', 'Security Architecture', 'Speed Benchmarks'] },
        recommendation: 'Consolidate to a single primary H1 heading and demote section titles to H2 headings.',
        status: 'OPEN',
        firstSeenAt: new Date('2026-11-10T08:02:40Z'),
        lastSeenAt: new Date('2026-11-10T08:02:40Z'),
        ownerId: null,
        createdAt: new Date('2026-11-10T08:02:40Z'),
        updatedAt: new Date('2026-11-10T08:02:40Z'),
      }
    );

    // Keywords
    db.keywords.push(
      {
        id: 'kw-01',
        websiteId: websiteId,
        keyword: 'enterprise cloud orchestration',
        targetUrl: 'https://acmecloud.io/',
        searchIntent: 'COMMERCIAL',
        priority: 'HIGH',
        tags: ['Core Product', 'B2B'],
        createdAt: new Date('2026-02-01T00:00:00Z'),
      },
      {
        id: 'kw-02',
        websiteId: websiteId,
        keyword: 'kubernetes multi-cloud cost',
        targetUrl: 'https://acmecloud.io/pricing',
        searchIntent: 'INFORMATIONAL',
        priority: 'HIGH',
        tags: ['Content Pillar'],
        createdAt: new Date('2026-02-01T00:00:00Z'),
      }
    );

    // Keyword Observations
    db.keywordObservations.push(
      {
        id: 'kwo-01',
        keywordId: 'kw-01',
        provider: 'GSC_INGESTION',
        date: new Date('2026-11-10'),
        location: 'US',
        device: 'DESKTOP',
        rank: 4,
        resultUrl: 'https://acmecloud.io/',
        createdAt: new Date('2026-11-10T12:00:00Z'),
      },
      {
        id: 'kwo-02',
        keywordId: 'kw-02',
        provider: 'GSC_INGESTION',
        date: new Date('2026-11-10'),
        location: 'US',
        device: 'DESKTOP',
        rank: 7,
        resultUrl: 'https://acmecloud.io/pricing',
        createdAt: new Date('2026-11-10T12:00:00Z'),
      }
    );

    // Backlinks
    db.backlinks.push(
      {
        id: 'bl-01',
        websiteId: websiteId,
        sourceUrl: 'https://techcrunch.com/2026/09/15/top-cloud-scale-startups',
        sourceDomain: 'techcrunch.com',
        targetUrl: 'https://acmecloud.io/',
        anchorText: 'Acme Cloud autonomous engine',
        attributes: ['dofollow'],
        provider: 'SEMRUSH_MOCK',
        status: 'ACTIVE',
        firstSeenAt: new Date('2026-09-15T00:00:00Z'),
        lastSeenAt: new Date('2026-11-11T00:00:00Z'),
      },
      {
        id: 'bl-02',
        websiteId: websiteId,
        sourceUrl: 'https://dev.to/devops_guru/the-evolution-of-cloud-costs-2026',
        sourceDomain: 'dev.to',
        targetUrl: 'https://acmecloud.io/pricing',
        anchorText: 'transparent pricing calculator',
        attributes: ['dofollow'],
        provider: 'CSV_IMPORT',
        status: 'ACTIVE',
        firstSeenAt: new Date('2026-10-01T00:00:00Z'),
        lastSeenAt: new Date('2026-11-11T00:00:00Z'),
      }
    );

    // Outreach Prospects
    db.outreachProspects.push({
      id: 'op-01',
      websiteId: websiteId,
      domain: 'thenewstack.io',
      contactName: 'Alex Williams',
      contactEmail: 'editor@thenewstack.io',
      stage: 'IN_DISCUSSION',
      ownerId: seoUserId,
      nextActionDate: new Date('2026-11-20'),
      notes: 'Pitched guest editorial on autonomous multi-cloud topology optimization.',
      createdAt: new Date('2026-11-01T00:00:00Z'),
      updatedAt: new Date('2026-11-05T00:00:00Z'),
    });

    // Content Items
    db.contentItems.push({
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
        outline: ['1. The Hidden Tax of Cloud Networking', '2. Architectural Patterns for Edge Caching', '3. Case Study: 40% Savings']
      },
      bodyMarkdown: '# How to Reduce Multi-Cloud Ingress Costs by 40%\n\nModern cloud infrastructure requires strategic edge routing to minimize cross-region data transfer fees...',
      status: 'IN_REVIEW',
      ownerId: seoUserId,
      version: 2,
      scheduledFor: new Date('2026-11-25T14:00:00Z'),
      createdAt: new Date('2026-11-08T00:00:00Z'),
      updatedAt: new Date('2026-11-10T00:00:00Z'),
    });

    // Social Posts
    db.socialPosts.push({
      id: 'post-01',
      organizationId: orgId,
      content: 'Cloud costs shouldn\'t keep your engineering leads awake at night. Here are 3 architectural changes you can implement before Q4 ends: 🚀 #CloudFinOps #DevOps #Kubernetes',
      mediaUrls: ['https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop&q=80'],
      status: 'PENDING_APPROVAL',
      scheduledAt: new Date('2026-11-18T15:00:00Z'),
      ownerId: seoUserId,
      createdAt: new Date('2026-11-11T10:00:00Z'),
      updatedAt: new Date('2026-11-11T10:00:00Z'),
    });

    // Tasks
    db.tasks.push(
      {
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
        createdAt: new Date('2026-11-10T08:30:00Z'),
        updatedAt: new Date('2026-11-10T08:30:00Z'),
      },
      {
        id: 'task-content-01',
        organizationId: orgId,
        title: 'Review FinOps Content Brief Draft',
        description: 'Review technical depth and ensure target keywords are represented in headings.',
        status: 'IN_REVIEW',
        priority: 'MEDIUM',
        ownerId: seoUserId,
        assigneeId: adminUserId,
        dueAt: new Date('2026-11-16T00:00:00Z'),
        labels: ['Content', 'Review'],
        linkedEntityType: 'CONTENT_ITEM',
        linkedEntityId: 'content-01',
        createdAt: new Date('2026-11-11T09:00:00Z'),
        updatedAt: new Date('2026-11-11T09:00:00Z'),
      }
    );

    // Recommendations
    db.recommendations.push({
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
      createdAt: new Date('2026-11-11T12:00:00Z'),
    });

    // Integrations
    db.integrations.push(
      {
        id: 'int-gsc-01',
        organizationId: orgId,
        provider: 'GSC',
        externalAccountId: 'sc-domain:acmecloud.io',
        displayName: 'Google Search Console (acmecloud.io)',
        scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
        encryptedCredentials: 'enc_mock_token_gsc',
        status: 'CONNECTED',
        lastSyncedAt: new Date('2026-11-12T04:00:00Z'),
        createdAt: new Date('2026-02-01T00:00:00Z'),
        updatedAt: new Date('2026-11-12T04:00:00Z'),
      },
      {
        id: 'int-ga4-01',
        organizationId: orgId,
        provider: 'GA4',
        externalAccountId: 'properties/39821092',
        displayName: 'Google Analytics 4 (Production)',
        scopes: ['https://www.googleapis.com/auth/analytics.readonly'],
        encryptedCredentials: 'enc_mock_token_ga4',
        status: 'CONNECTED',
        lastSyncedAt: new Date('2026-11-12T04:15:00Z'),
        createdAt: new Date('2026-02-01T00:00:00Z'),
        updatedAt: new Date('2026-11-12T04:15:00Z'),
      },
      {
        id: 'int-ads-01',
        organizationId: orgId,
        provider: 'GOOGLE_ADS',
        externalAccountId: '829-109-2910',
        displayName: 'Google Ads (Global Campaigns)',
        scopes: ['https://www.googleapis.com/auth/adwords'],
        encryptedCredentials: 'enc_mock_token_ads',
        status: 'CONNECTED',
        lastSyncedAt: new Date('2026-11-12T05:00:00Z'),
        createdAt: new Date('2026-02-01T00:00:00Z'),
        updatedAt: new Date('2026-11-12T05:00:00Z'),
      }
    );

    // Ad Account & Daily Metrics (Google Ads Read-Only MVP)
    const adAccId = 'ad-acc-01';
    db.adAccounts.push({
      id: adAccId,
      integrationId: 'int-ads-01',
      externalCustomerId: '829-109-2910',
      name: 'Acme Cloud Search & Performance Max',
      currency: 'USD',
      timezone: 'America/New_York',
      status: 'ACTIVE',
      createdAt: new Date('2026-02-01T00:00:00Z'),
    });

    // Populate 14 days of realistic ad metrics
    for (let i = 14; i >= 1; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      
      const cost = Math.floor(450000000 + Math.random() * 200000000); // in micros
      const clicks = Math.floor(180 + Math.random() * 90);
      const impressions = Math.floor(clicks * (25 + Math.random() * 10));
      const conversions = parseFloat((12 + Math.random() * 8).toFixed(2));
      const value = Math.floor(conversions * 140 * 1000000);

      db.adDailyMetrics.push({
        id: `adm-${dateStr}`,
        adAccountId: adAccId,
        campaignId: 'camp-us-search-core',
        campaignName: 'US — B2B Cloud Orchestration (High Intent)',
        date: new Date(dateStr),
        impressions: BigInt(impressions),
        clicks: BigInt(clicks),
        costMicros: BigInt(cost),
        conversions: conversions,
        conversionValueMicros: BigInt(value),
        createdAt: new Date(),
      });
    }

    // Populate 14 days of normalized GA4 and GSC daily analytics
    for (let i = 14; i >= 1; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];

      db.analyticsDaily.push({
        id: `gsc-${dateStr}`,
        websiteId: websiteId,
        source: 'GSC',
        date: new Date(dateStr),
        dimensions: { market: 'US', device: 'DESKTOP' },
        metrics: {
          clicks: Math.floor(620 + Math.random() * 180),
          impressions: Math.floor(18500 + Math.random() * 4000),
          ctr: 0.038,
          position: 8.4,
        },
        sourceMetadata: { provider: 'Google Search Console', is_mock: true, verified: true },
        createdAt: new Date(),
      });

      db.analyticsDaily.push({
        id: `ga4-${dateStr}`,
        websiteId: websiteId,
        source: 'GA4',
        date: new Date(dateStr),
        dimensions: { channel: 'Organic Search' },
        metrics: {
          sessions: Math.floor(1450 + Math.random() * 320),
          users: Math.floor(1180 + Math.random() * 260),
          conversions: Math.floor(42 + Math.random() * 15),
          revenue: Math.floor(5800 + Math.random() * 2200),
        },
        sourceMetadata: { provider: 'Google Analytics 4', attributionModel: 'Data-Driven', is_mock: true },
        createdAt: new Date(),
      });
    }

    // Audit Logs
    db.auditLogs.push(
      {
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
      {
        id: 'aud-02',
        organizationId: orgId,
        actorId: seoUserId,
        action: 'CRAWL_RUN_TRIGGERED',
        entityType: 'CRAWL_RUN',
        entityId: crawlRunId,
        outcome: 'SUCCESS',
        ipAddress: '192.0.2.4',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        metadata: { maxDepth: 3, pageCap: 250 },
        occurredAt: new Date('2026-11-10T08:00:00Z'),
      }
    );
  })();

  return seedPromise;
}
