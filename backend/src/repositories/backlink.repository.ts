import { prisma } from '../config/database.js';

export interface BacklinkListParams {
  organizationId: string;
  websiteId: string;
  status?: string;
  attribute?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface IngestBacklinkItem {
  sourceUrl: string;
  targetUrl: string;
  anchorText?: string;
  attributes?: string[];
  provider?: string;
}

export class BacklinkRepository {
  /**
   * Helper to verify that websiteId belongs to organizationId.
   * Prevents cross-tenant leaks.
   */
  static async verifyWebsiteOwnership(websiteId: string, organizationId: string) {
    const website = await prisma.website.findFirst({
      where: { id: websiteId, organizationId },
      include: { brand: true },
    });
    if (!website) {
      const err: any = new Error('Website not found or does not belong to your organization');
      err.code = 'WEBSITE_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    return website;
  }

  /**
   * Categorizes anchor text into BRANDED, EXACT_MATCH, PARTIAL_MATCH, GENERIC, or IMAGE_EMPTY.
   */
  static categorizeAnchorText(
    anchor: string | null | undefined,
    websiteDomain: string,
    targetUrl: string,
    brandName?: string | null
  ): 'BRANDED' | 'EXACT_MATCH' | 'PARTIAL_MATCH' | 'GENERIC' | 'IMAGE_EMPTY' {
    if (!anchor || !anchor.trim()) return 'IMAGE_EMPTY';

    const clean = anchor.trim().toLowerCase();
    if (clean.includes('<img') || clean.includes('[image') || clean === 'image' || clean === 'logo') {
      return 'IMAGE_EMPTY';
    }

    const domainClean = websiteDomain.toLowerCase().replace(/^www\./, '').split('.')[0];
    if (clean.includes(domainClean) || (brandName && clean.includes(brandName.toLowerCase()))) {
      return 'BRANDED';
    }

    const genericList = [
      'click here',
      'read more',
      'learn more',
      'visit website',
      'website',
      'source',
      'link',
      'here',
      'view more',
      'homepage',
      'this link',
      'web page',
    ];
    if (genericList.some((g) => clean === g || clean.startsWith(g))) {
      return 'GENERIC';
    }

    try {
      const parsed = new URL(targetUrl);
      const slugParts = parsed.pathname
        .split('/')
        .filter(Boolean)
        .map((p) => p.replace(/[-_]/g, ' ').toLowerCase());
      const lastSlug = slugParts[slugParts.length - 1];
      if (lastSlug && clean === lastSlug) {
        return 'EXACT_MATCH';
      }
      if (slugParts.some((part) => clean.includes(part) || part.includes(clean))) {
        return 'PARTIAL_MATCH';
      }
    } catch {}

    return 'PARTIAL_MATCH';
  }

  /**
   * Lists backlinks for a website enforcing strict tenant isolation.
   */
  static async list(params: BacklinkListParams) {
    await this.verifyWebsiteOwnership(params.websiteId, params.organizationId);

    const where: any = {
      organizationId: params.organizationId,
      websiteId: params.websiteId,
    };

    if (params.status && params.status !== 'ALL') {
      where.status = params.status.toUpperCase();
    }

    if (params.attribute && params.attribute !== 'ALL') {
      where.relAttribute = params.attribute.toLowerCase();
    }

    if (params.search && params.search.trim()) {
      const q = params.search.trim();
      where.OR = [
        { sourceDomain: { contains: q, mode: 'insensitive' } },
        { sourceUrl: { contains: q, mode: 'insensitive' } },
        { targetUrl: { contains: q, mode: 'insensitive' } },
        { anchorText: { contains: q, mode: 'insensitive' } },
      ];
    }

    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 50));
    const skip = (page - 1) * limit;

    const [total, items] = await Promise.all([
      prisma.backlink.count({ where }),
      prisma.backlink.findMany({
        where,
        orderBy: { lastSeenAt: 'desc' },
        skip,
        take: limit,
        include: {
          history: {
            orderBy: { recordedAt: 'desc' },
            take: 3,
          },
        },
      }),
    ]);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Computes comprehensive analytics for backlinks belonging to a website.
   */
  static async getAnalytics(websiteId: string, organizationId: string) {
    await this.verifyWebsiteOwnership(websiteId, organizationId);

    const backlinks = await prisma.backlink.findMany({
      where: { organizationId, websiteId },
      include: {
        history: {
          orderBy: { recordedAt: 'desc' },
          take: 1,
        },
      },
    });

    const totalBacklinks = backlinks.length;
    const distinctDomains = new Set(backlinks.map((b) => b.sourceDomain.toLowerCase())).size;

    let activeCount = 0;
    let lostCount = 0;
    let redirectedCount = 0;
    let unknownCount = 0;

    let dofollowCount = 0;
    let nofollowCount = 0;
    let sponsoredCount = 0;
    let ugcCount = 0;

    const anchorCategoryCounts: Record<string, number> = {
      BRANDED: 0,
      EXACT_MATCH: 0,
      PARTIAL_MATCH: 0,
      GENERIC: 0,
      IMAGE_EMPTY: 0,
    };

    const anchorMap: Record<string, number> = {};
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
    let gainedLast30Days = 0;
    let lostLast30Days = 0;
    let latestVerifiedDate: Date | null = null;

    for (const b of backlinks) {
      // Status breakdown
      if (b.status === 'ACTIVE') activeCount++;
      else if (b.status === 'LOST') lostCount++;
      else if (b.status === 'REDIRECTED') redirectedCount++;
      else unknownCount++;

      // Rel attributes
      const rel = (b.relAttribute || 'dofollow').toLowerCase();
      if (rel.includes('nofollow')) nofollowCount++;
      else if (rel.includes('sponsored')) sponsoredCount++;
      else if (rel.includes('ugc')) ugcCount++;
      else dofollowCount++;

      // Categories
      const cat = b.anchorCategory || 'GENERIC';
      anchorCategoryCounts[cat] = (anchorCategoryCounts[cat] || 0) + 1;

      // Top Anchors
      const anchor = b.anchorText?.trim() || '(empty)';
      anchorMap[anchor] = (anchorMap[anchor] || 0) + 1;

      // Gained / Lost 30d
      if (b.firstSeenAt >= thirtyDaysAgo) gainedLast30Days++;
      if (b.status === 'LOST' && b.lastVerifiedAt && b.lastVerifiedAt >= thirtyDaysAgo) {
        lostLast30Days++;
      }

      if (b.lastVerifiedAt && (!latestVerifiedDate || b.lastVerifiedAt > latestVerifiedDate)) {
        latestVerifiedDate = b.lastVerifiedAt;
      }
    }

    const dofollowRatio = totalBacklinks > 0 ? Number(((dofollowCount / totalBacklinks) * 100).toFixed(1)) : 0;

    // Top 10 Anchors
    const topAnchors = Object.entries(anchorMap)
      .map(([text, count]) => ({ text, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      totalBacklinks,
      referringDomainsCount: distinctDomains,
      statusBreakdown: {
        active: activeCount,
        lost: lostCount,
        redirected: redirectedCount,
        unknown: unknownCount,
      },
      attributesBreakdown: {
        dofollow: dofollowCount,
        nofollow: nofollowCount,
        sponsored: sponsoredCount,
        ugc: ugcCount,
        dofollowRatio,
      },
      gainedLast30Days,
      lostLast30Days,
      anchorDistribution: anchorCategoryCounts,
      topAnchors,
      lastVerifiedAt: latestVerifiedDate,
    };
  }

  /**
   * Imports or upserts backlinks in bulk.
   * Handles duplicate detection idempotently.
   */
  static async importBatch(
    websiteId: string,
    organizationId: string,
    items: IngestBacklinkItem[]
  ): Promise<{ importedCount: number; updatedCount: number; skippedCount: number; errors: string[] }> {
    const site = await this.verifyWebsiteOwnership(websiteId, organizationId);

    let importedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors: string[] = [];

    for (const item of items) {
      try {
        if (!item.sourceUrl || !item.targetUrl) {
          skippedCount++;
          continue;
        }

        let parsedSource: URL;
        let parsedTarget: URL;
        try {
          parsedSource = new URL(item.sourceUrl.trim());
          parsedTarget = new URL(item.targetUrl.trim());
        } catch {
          skippedCount++;
          errors.push(`Invalid URL pair: ${item.sourceUrl} -> ${item.targetUrl}`);
          continue;
        }

        if (parsedSource.protocol !== 'http:' && parsedSource.protocol !== 'https:') {
          skippedCount++;
          continue;
        }

        const sourceDomain = parsedSource.hostname.toLowerCase();
        const anchor = item.anchorText?.trim() || null;
        const anchorCategory = this.categorizeAnchorText(anchor, site.domain, item.targetUrl, site.brand?.name);
        const relAttribute = (item.attributes?.[0] || 'dofollow').toLowerCase();

        // Upsert by [websiteId, sourceUrl, targetUrl]
        const existing = await prisma.backlink.findUnique({
          where: {
            websiteId_sourceUrl_targetUrl: {
              websiteId,
              sourceUrl: item.sourceUrl.trim(),
              targetUrl: item.targetUrl.trim(),
            },
          },
        });

        if (existing) {
          await prisma.backlink.update({
            where: { id: existing.id },
            data: {
              lastSeenAt: new Date(),
              anchorText: anchor || existing.anchorText,
              anchorCategory: anchor ? anchorCategory : existing.anchorCategory,
              relAttribute: relAttribute || existing.relAttribute,
              provider: item.provider || existing.provider,
            },
          });
          updatedCount++;
        } else {
          await prisma.backlink.create({
            data: {
              organizationId,
              websiteId,
              sourceUrl: item.sourceUrl.trim(),
              sourceDomain,
              targetUrl: item.targetUrl.trim(),
              anchorText: anchor,
              anchorCategory,
              attributes: item.attributes || ['dofollow'],
              relAttribute,
              provider: item.provider || 'CSV_IMPORT',
              status: 'ACTIVE',
              firstSeenAt: new Date(),
              lastSeenAt: new Date(),
            },
          });
          importedCount++;
        }
      } catch (err: any) {
        errors.push(`Import error for ${item.sourceUrl}: ${err.message}`);
      }
    }

    return { importedCount, updatedCount, skippedCount, errors };
  }

  /**
   * Records verification result for a single backlink and logs state transition in BacklinkHistory.
   */
  static async recordVerificationResult(params: {
    backlinkId: string;
    organizationId: string;
    status: 'ACTIVE' | 'LOST' | 'REDIRECTED' | 'UNKNOWN';
    httpStatus?: number | null;
    relAttribute?: string;
    anchorText?: string;
    verificationResult: string;
    reason?: string;
  }) {
    const backlink = await prisma.backlink.findFirst({
      where: { id: params.backlinkId, organizationId: params.organizationId },
    });

    if (!backlink) return null;

    const statusChanged = backlink.status !== params.status;
    const relChanged = params.relAttribute && backlink.relAttribute !== params.relAttribute;
    const httpChanged = params.httpStatus !== undefined && backlink.httpStatus !== params.httpStatus;

    const isMeaningfulChange = statusChanged || relChanged || (httpChanged && params.httpStatus !== 200);

    return prisma.$transaction(async (tx) => {
      // 1. Log history only if meaningful change occurred
      if (isMeaningfulChange) {
        await tx.backlinkHistory.create({
          data: {
            backlinkId: backlink.id,
            previousStatus: backlink.status,
            newStatus: params.status,
            httpStatus: params.httpStatus || backlink.httpStatus,
            relAttribute: params.relAttribute || backlink.relAttribute,
            anchorText: params.anchorText || backlink.anchorText,
            reason: params.reason || (statusChanged ? `Status transitioned from ${backlink.status} to ${params.status}` : 'Verification update'),
            recordedAt: new Date(),
          },
        });
      }

      // 2. Update backlink entity
      const updated = await tx.backlink.update({
        where: { id: backlink.id },
        data: {
          status: params.status,
          httpStatus: params.httpStatus !== undefined ? params.httpStatus : backlink.httpStatus,
          relAttribute: params.relAttribute || backlink.relAttribute,
          anchorText: params.anchorText !== undefined ? params.anchorText : backlink.anchorText,
          verificationResult: params.verificationResult,
          lastVerifiedAt: new Date(),
          ...(params.status === 'ACTIVE' ? { lastSeenAt: new Date() } : {}),
        },
      });

      return updated;
    });
  }

  /**
   * Delete a backlink record enforcing tenant ownership.
   */
  static async delete(id: string, organizationId: string) {
    const existing = await prisma.backlink.findFirst({
      where: { id, organizationId },
    });
    if (!existing) {
      const err: any = new Error('Backlink not found or does not belong to your organization');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    return prisma.backlink.delete({ where: { id } });
  }
}
