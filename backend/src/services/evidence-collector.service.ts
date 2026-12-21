import { prisma } from '../config/database.js';
import { RecommendationRepository } from '../repositories/recommendation.repository.js';

export interface CollectedSeoIssue {
  id: string;
  ruleKey: string;
  url: string;
  severity: string;
  recommendation: string;
  evidence: any;
}

export interface CollectedLostBacklink {
  id: string;
  sourceDomain: string;
  sourceUrl: string;
  targetUrl: string;
  relAttribute: string;
  anchorText?: string | null;
  lastVerifiedAt?: Date | null;
}

export interface CollectedSlowPage {
  url: string;
  loadTimeMs: number;
  statusCode: number;
}

export interface EvidenceContext {
  websiteId: string;
  organizationId: string;
  domain: string;
  primaryUrl: string;
  collectedAt: string;
  technicalSeo: {
    available: boolean;
    crawlRunId?: string;
    healthScore?: number | null;
    totalIssues: number;
    criticalIssues: CollectedSeoIssue[];
    highIssues: CollectedSeoIssue[];
    slowPages: CollectedSlowPage[];
  };
  backlinks: {
    available: boolean;
    totalBacklinks: number;
    referringDomainsCount: number;
    dofollowRatio: number;
    recentlyLost: CollectedLostBacklink[];
    anchorDistribution: Record<string, number>;
  };
  keywords: {
    available: boolean;
    trackedCount: number;
    unassignedOrHighPriority: Array<{ id: string; keyword: string; searchIntent: string | null; priority: string }>;
  };
  analytics: {
    available: boolean;
    reason?: string;
  };
}

export class EvidenceCollectorService {
  /**
   * Deterministically collects empirical evidence for a website strictly from verified PostgreSQL tables.
   * Never injects mock, random, or fallback analytics values.
   */
  static async collectWebsiteEvidence(websiteId: string, organizationId: string): Promise<EvidenceContext> {
    const site = await RecommendationRepository.verifyWebsiteOwnership(websiteId, organizationId);

    // 1. Technical SEO Issues from Real Crawl
    const openIssues = await prisma.seoIssue.findMany({
      where: {
        websiteId,
        website: { organizationId },
        status: { in: ['OPEN', 'IN_PROGRESS'] },
      },
      orderBy: [{ severity: 'asc' }, { createdAt: 'desc' }],
      take: 50,
    });

    const criticalIssues: CollectedSeoIssue[] = openIssues
      .filter((i) => i.severity === 'CRITICAL')
      .map((i) => ({
        id: i.id,
        ruleKey: i.ruleKey,
        url: i.url,
        severity: i.severity,
        recommendation: i.recommendation,
        evidence: i.evidence,
      }));

    const highIssues: CollectedSeoIssue[] = openIssues
      .filter((i) => i.severity === 'HIGH')
      .map((i) => ({
        id: i.id,
        ruleKey: i.ruleKey,
        url: i.url,
        severity: i.severity,
        recommendation: i.recommendation,
        evidence: i.evidence,
      }));

    // Latest Crawl Run
    const latestCrawl = await prisma.crawlRun.findFirst({
      where: { websiteId, status: 'COMPLETED' },
      orderBy: { completedAt: 'desc' },
      include: {
        pages: {
          where: { loadTimeMs: { gt: 2500 } },
          take: 5,
          select: { url: true, loadTimeMs: true, statusCode: true },
        },
      },
    });

    const slowPages: CollectedSlowPage[] =
      latestCrawl?.pages.map((p) => ({
        url: p.url,
        loadTimeMs: p.loadTimeMs || 0,
        statusCode: p.statusCode,
      })) || [];

    // 2. Real Backlink Intelligence
    const backlinks = await prisma.backlink.findMany({
      where: { websiteId, organizationId },
      include: {
        history: {
          orderBy: { recordedAt: 'desc' },
          take: 1,
        },
      },
    });

    const totalBacklinks = backlinks.length;
    const distinctDomains = new Set(backlinks.map((b) => b.sourceDomain.toLowerCase())).size;
    let dofollowCount = 0;
    const anchorDistribution: Record<string, number> = {
      BRANDED: 0,
      EXACT_MATCH: 0,
      PARTIAL_MATCH: 0,
      GENERIC: 0,
      IMAGE_EMPTY: 0,
    };

    const recentlyLost: CollectedLostBacklink[] = [];

    for (const b of backlinks) {
      if ((b.relAttribute || 'dofollow').toLowerCase() === 'dofollow') {
        dofollowCount++;
      }
      const cat = b.anchorCategory || 'GENERIC';
      anchorDistribution[cat] = (anchorDistribution[cat] || 0) + 1;

      if (b.status === 'LOST') {
        recentlyLost.push({
          id: b.id,
          sourceDomain: b.sourceDomain,
          sourceUrl: b.sourceUrl,
          targetUrl: b.targetUrl,
          relAttribute: b.relAttribute,
          anchorText: b.anchorText,
          lastVerifiedAt: b.lastVerifiedAt,
        });
      }
    }

    const dofollowRatio = totalBacklinks > 0 ? Number(((dofollowCount / totalBacklinks) * 100).toFixed(1)) : 0;

    // 3. Keywords
    const keywords = await prisma.keyword.findMany({
      where: { websiteId, website: { organizationId } },
      take: 20,
    });

    const unassignedOrHighPriority = keywords
      .filter((k) => !k.targetUrl || k.priority === 'HIGH')
      .map((k) => ({
        id: k.id,
        keyword: k.keyword,
        searchIntent: k.searchIntent,
        priority: k.priority,
      }));

    // 4. Check Analytics Table Genuineness
    const analyticsDailyCount = await prisma.analyticsDaily.count({
      where: { websiteId },
    });

    return {
      websiteId,
      organizationId,
      domain: site.domain,
      primaryUrl: site.url,
      collectedAt: new Date().toISOString(),
      technicalSeo: {
        available: openIssues.length > 0 || Boolean(latestCrawl),
        crawlRunId: latestCrawl?.id,
        healthScore: latestCrawl?.healthScore,
        totalIssues: openIssues.length,
        criticalIssues: criticalIssues.slice(0, 5),
        highIssues: highIssues.slice(0, 5),
        slowPages,
      },
      backlinks: {
        available: totalBacklinks > 0,
        totalBacklinks,
        referringDomainsCount: distinctDomains,
        dofollowRatio,
        recentlyLost: recentlyLost.slice(0, 5),
        anchorDistribution,
      },
      keywords: {
        available: keywords.length > 0,
        trackedCount: keywords.length,
        unassignedOrHighPriority: unassignedOrHighPriority.slice(0, 5),
      },
      analytics: {
        available: analyticsDailyCount > 0,
        reason:
          analyticsDailyCount === 0
            ? 'AnalyticsDaily metrics are not yet populated from live GSC/GA4 provider sync'
            : undefined,
      },
    };
  }
}
