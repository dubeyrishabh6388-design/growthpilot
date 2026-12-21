import { prisma } from '../config/database.js';

export class SeoRepository {
  static async getCrawlRuns(websiteId: string) {
    return prisma.crawlRun.findMany({
      where: { websiteId },
      include: {
        pages: {
          take: 10,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async createCrawlRun(data: {
    websiteId: string;
    config: any;
    healthScore?: number;
    pagesCrawled?: number;
  }) {
    return prisma.crawlRun.create({
      data: {
        websiteId: data.websiteId,
        config: data.config,
        status: 'COMPLETED',
        healthScore: data.healthScore || 85,
        pagesCrawled: data.pagesCrawled || 120,
        pagesWithIssues: 12,
        startedAt: new Date(),
        completedAt: new Date(),
      },
    });
  }

  static async getSeoIssues(filters: { websiteId?: string; organizationId?: string; status?: string }) {
    return prisma.seoIssue.findMany({
      where: {
        ...(filters.websiteId ? { websiteId: filters.websiteId } : {}),
        ...(filters.status ? { status: filters.status } : {}),
      },
      include: {
        website: true,
        owner: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { severity: 'asc' },
    });
  }

  static async updateIssueStatus(issueId: string, status: string) {
    return prisma.seoIssue.update({
      where: { id: issueId },
      data: { status },
    });
  }

  static async getKeywords(websiteId: string) {
    return prisma.keyword.findMany({
      where: { websiteId },
      include: {
        observations: {
          orderBy: { date: 'desc' },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async createKeyword(data: {
    websiteId: string;
    keyword: string;
    targetUrl?: string;
    searchIntent?: string;
    priority?: string;
    tags?: string[];
  }) {
    return prisma.keyword.create({
      data: {
        websiteId: data.websiteId,
        keyword: data.keyword,
        targetUrl: data.targetUrl,
        searchIntent: data.searchIntent || 'INFORMATIONAL',
        priority: data.priority || 'MEDIUM',
        tags: data.tags || [],
      },
    });
  }

  static async getBacklinks(websiteId: string) {
    return prisma.backlink.findMany({
      where: { websiteId },
      orderBy: { firstSeenAt: 'desc' },
    });
  }

  static async createBacklink(data: {
    websiteId: string;
    organizationId?: string;
    sourceUrl: string;
    sourceDomain: string;
    targetUrl: string;
    anchorText: string;
    attributes?: string[];
    provider?: string;
  }) {
    let orgId = data.organizationId;
    if (!orgId) {
      const site = await prisma.website.findUnique({
        where: { id: data.websiteId },
        select: { organizationId: true },
      });
      orgId = site?.organizationId || 'org-growthpilot-demo-01';
    }

    return prisma.backlink.create({
      data: {
        organizationId: orgId,
        websiteId: data.websiteId,
        sourceUrl: data.sourceUrl,
        sourceDomain: data.sourceDomain,
        targetUrl: data.targetUrl,
        anchorText: data.anchorText,
        attributes: data.attributes || ['dofollow'],
        provider: data.provider || 'MANUAL',
        status: 'ACTIVE',
      },
    });
  }
}
