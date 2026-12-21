import { prisma } from '../config/database.js';
import { RecommendationRepository } from './recommendation.repository.js';
import { AuditRepository } from './audit.repository.js';
import crypto from 'node:crypto';

export interface AddCompetitorInput {
  domain: string;
  name: string;
  metadata?: Record<string, any>;
}

export interface UpdateCompetitorInput {
  name?: string;
  status?: 'ACTIVE' | 'ARCHIVED';
  metadata?: Record<string, any>;
}

export interface KeywordGapQueryFilters {
  gapCategory?: string;
  search?: string;
  page?: number;
  limit?: number;
  orderBy?: string;
  orderDirection?: 'asc' | 'desc';
}

export class CompetitorRepository {
  /**
   * Normalizes domain name into a clean FQDN format.
   * Strips protocol, trailing slashes, paths, and leading www.
   */
  public static normalizeDomain(rawDomain: string): string {
    return rawDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')
      .replace(/^www\./, '');
  }

  /**
   * Verifies that the website belongs to the authenticated user's organization.
   */
  public static async verifyWebsiteOwnership(
    websiteId: string,
    organizationId: string
  ): Promise<{ id: string; domain: string; organizationId: string }> {
    const website = await prisma.website.findFirst({
      where: { id: websiteId, organizationId },
      select: { id: true, domain: true, organizationId: true },
    });

    if (!website) {
      throw new Error('Website not found or does not belong to authorized organization.');
    }

    return website;
  }

  /**
   * Lists all competitors tracked for a specific website.
   */
  public static async getCompetitors(websiteId: string, organizationId: string) {
    await this.verifyWebsiteOwnership(websiteId, organizationId);

    return prisma.competitorDomain.findMany({
      where: {
        websiteId,
        organizationId,
      },
      orderBy: { firstTrackedAt: 'desc' },
      include: {
        _count: {
          select: {
            keywords: true,
            contentAudits: true,
            backlinkGaps: true,
            opportunities: true,
          },
        },
      },
    });
  }

  /**
   * Retrieves a single competitor by ID with strict tenant scoping.
   */
  public static async getCompetitorById(
    competitorId: string,
    websiteId: string,
    organizationId: string
  ) {
    await this.verifyWebsiteOwnership(websiteId, organizationId);

    return prisma.competitorDomain.findFirst({
      where: {
        id: competitorId,
        websiteId,
        organizationId,
      },
      include: {
        _count: {
          select: {
            keywords: true,
            contentAudits: true,
            backlinkGaps: true,
            opportunities: true,
          },
        },
      },
    });
  }

  /**
   * Adds a new competitor domain with concurrency protection and maximum 5 active competitors limit.
   */
  public static async addCompetitor(
    websiteId: string,
    organizationId: string,
    input: AddCompetitorInput,
    actorId?: string
  ) {
    const website = await this.verifyWebsiteOwnership(websiteId, organizationId);
    const normalizedDomain = this.normalizeDomain(input.domain);

    // 1. Prevent self-domain tracking
    const normalizedWebsiteDomain = this.normalizeDomain(website.domain);
    if (normalizedDomain === normalizedWebsiteDomain) {
      throw new Error('Cannot track target website domain as its own competitor.');
    }

    // 2. Validate domain format (basic FQDN check)
    if (!/^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z]{2,})+$/.test(normalizedDomain)) {
      throw new Error(`Invalid domain name format: "${input.domain}"`);
    }

    // 3. Concurrency-Safe Transaction: Advisory Lock & Count Check
    return prisma.$transaction(async (tx) => {
      // Use PostgreSQL advisory transaction lock keyed to websiteId hash to serialize concurrent additions
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('comp_lock_' || ${websiteId}))`;

      const activeCount = await tx.competitorDomain.count({
        where: {
          websiteId,
          status: 'ACTIVE',
        },
      });

      if (activeCount >= 5) {
        throw new Error('Maximum of 5 active competitors allowed per website.');
      }

      // Check if domain is already registered for this website
      const existing = await tx.competitorDomain.findUnique({
        where: {
          websiteId_domain: {
            websiteId,
            domain: normalizedDomain,
          },
        },
      });

      if (existing) {
        if (existing.status === 'ARCHIVED') {
          // Reactivate archived competitor
          const updated = await tx.competitorDomain.update({
            where: { id: existing.id },
            data: {
              status: 'ACTIVE',
              name: input.name || existing.name,
              metadata: (input.metadata || existing.metadata || {}) as any,
            },
          });

          await AuditRepository.log({
            organizationId,
            actorId,
            action: 'COMPETITOR_REACTIVATED',
            entityType: 'CompetitorDomain',
            entityId: updated.id,
            outcome: 'SUCCESS',
            metadata: { domain: normalizedDomain, name: updated.name },
          });

          return updated;
        }

        throw new Error(`Competitor "${normalizedDomain}" is already tracked for this website.`);
      }

      const competitor = await tx.competitorDomain.create({
        data: {
          organizationId,
          websiteId,
          domain: normalizedDomain,
          name: input.name.trim(),
          status: 'ACTIVE',
          metadata: input.metadata || {},
        },
      });

      await AuditRepository.log({
        organizationId,
        actorId,
        action: 'COMPETITOR_ADDED',
        entityType: 'CompetitorDomain',
        entityId: competitor.id,
        outcome: 'SUCCESS',
        metadata: { domain: normalizedDomain, name: competitor.name },
      });

      return competitor;
    });
  }

  /**
   * Updates competitor domain name or status (ARCHIVED / ACTIVE).
   */
  public static async updateCompetitor(
    competitorId: string,
    websiteId: string,
    organizationId: string,
    input: UpdateCompetitorInput,
    actorId?: string
  ) {
    await this.verifyWebsiteOwnership(websiteId, organizationId);

    const existing = await this.getCompetitorById(competitorId, websiteId, organizationId);
    if (!existing) {
      throw new Error('Competitor not found');
    }

    return prisma.$transaction(async (tx) => {
      // If reactivating to ACTIVE, enforce 5-limit concurrency check
      if (input.status === 'ACTIVE' && existing.status !== 'ACTIVE') {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('comp_lock_' || ${websiteId}))`;

        const activeCount = await tx.competitorDomain.count({
          where: { websiteId, status: 'ACTIVE' },
        });

        if (activeCount >= 5) {
          throw new Error('Maximum of 5 active competitors allowed per website.');
        }
      }

      const updated = await tx.competitorDomain.update({
        where: { id: competitorId },
        data: {
          name: input.name !== undefined ? input.name.trim() : undefined,
          status: input.status !== undefined ? input.status : undefined,
          metadata: input.metadata !== undefined ? input.metadata : undefined,
        },
      });

      await AuditRepository.log({
        organizationId,
        actorId,
        action: 'COMPETITOR_UPDATED',
        entityType: 'CompetitorDomain',
        entityId: updated.id,
        outcome: 'SUCCESS',
        metadata: { changes: input },
      });

      return updated;
    });
  }

  /**
   * Deletes competitor domain and cascade deletes all child records.
   */
  public static async deleteCompetitor(
    competitorId: string,
    websiteId: string,
    organizationId: string,
    actorId?: string
  ) {
    await this.verifyWebsiteOwnership(websiteId, organizationId);

    const existing = await this.getCompetitorById(competitorId, websiteId, organizationId);
    if (!existing) {
      throw new Error('Competitor not found');
    }

    const deleted = await prisma.competitorDomain.delete({
      where: { id: competitorId },
    });

    await AuditRepository.log({
      organizationId,
      actorId,
      action: 'COMPETITOR_DELETED',
      entityType: 'CompetitorDomain',
      entityId: competitorId,
      outcome: 'SUCCESS',
      metadata: { domain: existing.domain },
    });

    return deleted;
  }

  /**
   * Upserts competitor keyword rankings in bulk.
   */
  public static async saveKeywordRankings(
    competitorDomainId: string,
    rankings: Array<{
      keyword: string;
      searchIntent?: string | null;
      searchVolume?: number | null;
      keywordDifficulty?: number | null;
      cpc?: number | null;
      competitorRank?: number | null;
      competitorUrl?: string | null;
      userRank?: number | null;
      userUrl?: string | null;
      gapCategory: string;
      searchEngine?: string;
      country?: string;
      language?: string;
      device?: string;
      dataSource?: string;
    }>
  ) {
    return prisma.$transaction(async (tx) => {
      let insertedCount = 0;
      for (const item of rankings) {
        await tx.competitorKeywordRanking.create({
          data: {
            competitorDomainId,
            keyword: item.keyword,
            searchIntent: item.searchIntent,
            searchVolume: item.searchVolume,
            keywordDifficulty: item.keywordDifficulty,
            cpc: item.cpc,
            competitorRank: item.competitorRank,
            competitorUrl: item.competitorUrl,
            userRank: item.userRank,
            userUrl: item.userUrl,
            gapCategory: item.gapCategory,
            searchEngine: item.searchEngine || 'google',
            country: item.country || 'us',
            language: item.language || 'en',
            device: item.device || 'desktop',
            dataSource: item.dataSource || 'DATAFORSEO_LIVE',
          },
        });
        insertedCount++;
      }
      return { count: insertedCount };
    });
  }

  /**
   * Retrieves keyword rankings for a competitor with filtering and pagination.
   */
  public static async getKeywordRankings(
    competitorId: string,
    websiteId: string,
    organizationId: string,
    filters: KeywordGapQueryFilters = {}
  ) {
    await this.verifyWebsiteOwnership(websiteId, organizationId);

    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 50));
    const skip = (page - 1) * limit;

    const where: any = {
      competitorDomainId: competitorId,
    };

    if (filters.gapCategory && filters.gapCategory !== 'ALL') {
      where.gapCategory = filters.gapCategory;
    }

    if (filters.search) {
      where.keyword = {
        contains: filters.search,
        mode: 'insensitive',
      };
    }

    const [items, total] = await Promise.all([
      prisma.competitorKeywordRanking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { searchVolume: 'desc' },
      }),
      prisma.competitorKeywordRanking.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Saves a content audit record.
   */
  public static async saveContentAudit(data: {
    competitorDomainId: string;
    keyword?: string | null;
    competitorUrl: string;
    userUrl?: string | null;
    crawlStatus?: string;
    failureReason?: string | null;
    competitorTitle?: string | null;
    competitorMetaDesc?: string | null;
    competitorWordCount?: number | null;
    competitorH1Count?: number | null;
    competitorH2Count?: number | null;
    competitorSchemaTypes?: string[];
    competitorInternalLinks?: number | null;
    competitorExternalLinks?: number | null;
    userTitle?: string | null;
    userMetaDesc?: string | null;
    userWordCount?: number | null;
    userH1Count?: number | null;
    userH2Count?: number | null;
    userSchemaTypes?: string[];
    userInternalLinks?: number | null;
    userExternalLinks?: number | null;
    comparisonSummary?: Record<string, any>;
  }) {
    return prisma.competitorContentAudit.create({
      data: {
        competitorDomainId: data.competitorDomainId,
        keyword: data.keyword,
        competitorUrl: data.competitorUrl,
        userUrl: data.userUrl,
        crawlStatus: data.crawlStatus || 'SUCCESS',
        failureReason: data.failureReason,
        competitorTitle: data.competitorTitle,
        competitorMetaDesc: data.competitorMetaDesc,
        competitorWordCount: data.competitorWordCount,
        competitorH1Count: data.competitorH1Count,
        competitorH2Count: data.competitorH2Count,
        competitorSchemaTypes: data.competitorSchemaTypes || [],
        competitorInternalLinks: data.competitorInternalLinks,
        competitorExternalLinks: data.competitorExternalLinks,
        userTitle: data.userTitle,
        userMetaDesc: data.userMetaDesc,
        userWordCount: data.userWordCount,
        userH1Count: data.userH1Count,
        userH2Count: data.userH2Count,
        userSchemaTypes: data.userSchemaTypes || [],
        userInternalLinks: data.userInternalLinks,
        userExternalLinks: data.userExternalLinks,
        comparisonSummary: data.comparisonSummary || {},
      },
    });
  }

  /**
   * Retrieves content audits for a competitor.
   */
  public static async getContentAudits(
    competitorId: string,
    websiteId: string,
    organizationId: string
  ) {
    await this.verifyWebsiteOwnership(websiteId, organizationId);

    return prisma.competitorContentAudit.findMany({
      where: { competitorDomainId: competitorId },
      orderBy: { auditedAt: 'desc' },
      take: 50,
    });
  }

  /**
   * Saves competitor backlink gap entries with unique upsert.
   */
  public static async saveBacklinkGaps(
    competitorDomainId: string,
    items: Array<{
      referringDomain: string;
      domainAuthority?: number | null;
      competitorLinksCount?: number;
      userLinksCount?: number;
      targetCompetitorUrl?: string | null;
      dataSource?: string;
    }>
  ) {
    let saved = 0;
    for (const item of items) {
      await prisma.competitorBacklinkGap.upsert({
        where: {
          competitorDomainId_referringDomain: {
            competitorDomainId,
            referringDomain: item.referringDomain,
          },
        },
        create: {
          competitorDomainId,
          referringDomain: item.referringDomain,
          domainAuthority: item.domainAuthority,
          competitorLinksCount: item.competitorLinksCount || 1,
          userLinksCount: item.userLinksCount || 0,
          targetCompetitorUrl: item.targetCompetitorUrl,
          dataSource: item.dataSource || 'DATAFORSEO_LIVE',
        },
        update: {
          domainAuthority: item.domainAuthority,
          competitorLinksCount: item.competitorLinksCount || 1,
          userLinksCount: item.userLinksCount || 0,
          targetCompetitorUrl: item.targetCompetitorUrl,
        },
      });
      saved++;
    }
    return { count: saved };
  }

  /**
   * Retrieves backlink gap records for a competitor.
   */
  public static async getBacklinkGaps(
    competitorId: string,
    websiteId: string,
    organizationId: string
  ) {
    await this.verifyWebsiteOwnership(websiteId, organizationId);

    return prisma.competitorBacklinkGap.findMany({
      where: { competitorDomainId: competitorId },
      orderBy: { domainAuthority: 'desc' },
      take: 100,
    });
  }

  /**
   * Saves an opportunity with deterministic deduplication key.
   */
  public static async saveOpportunity(data: {
    organizationId: string;
    websiteId: string;
    competitorDomainId: string;
    type: string;
    title: string;
    description: string;
    priority: string;
    opportunityScore: number;
    confidence?: number;
    formulaVersion?: string;
    scoringInputs?: Record<string, any>;
    evidence?: Record<string, any>;
    suggestedAction: string;
    deduplicationKey?: string;
  }) {
    // Generate deterministic hash if not provided
    const dedupKey =
      data.deduplicationKey ||
      crypto
        .createHash('sha256')
        .update(`${data.websiteId}:${data.competitorDomainId}:${data.type}:${data.title}`)
        .digest('hex');

    // Check if opportunity already exists
    const existing = await prisma.competitorOpportunity.findFirst({
      where: { deduplicationKey: dedupKey },
    });

    if (existing) {
      return prisma.competitorOpportunity.update({
        where: { id: existing.id },
        data: {
          opportunityScore: data.opportunityScore,
          confidence: data.confidence ?? existing.confidence,
          scoringInputs: (data.scoringInputs || existing.scoringInputs || {}) as any,
          evidence: (data.evidence || existing.evidence || {}) as any,
          priority: data.priority,
          suggestedAction: data.suggestedAction,
        },
      });
    }

    return prisma.competitorOpportunity.create({
      data: {
        organizationId: data.organizationId,
        websiteId: data.websiteId,
        competitorDomainId: data.competitorDomainId,
        type: data.type,
        title: data.title,
        description: data.description,
        priority: data.priority,
        opportunityScore: data.opportunityScore,
        confidence: data.confidence ?? 1.00,
        formulaVersion: data.formulaVersion || 'v1.0',
        scoringInputs: data.scoringInputs || {},
        evidence: data.evidence || {},
        suggestedAction: data.suggestedAction,
        deduplicationKey: dedupKey,
        status: 'OPEN',
      },
    });
  }

  /**
   * Retrieves opportunities across tracked competitors for a website.
   */
  public static async getOpportunities(
    websiteId: string,
    organizationId: string,
    filters: { status?: string; minScore?: number } = {}
  ) {
    await this.verifyWebsiteOwnership(websiteId, organizationId);

    const where: any = {
      websiteId,
      organizationId,
    };

    if (filters.status) {
      where.status = filters.status;
    }

    return prisma.competitorOpportunity.findMany({
      where,
      orderBy: { opportunityScore: 'desc' },
      include: {
        competitorDomain: {
          select: { domain: true, name: true },
        },
      },
    });
  }

  /**
   * Converts a competitive opportunity into a formal Phase 6.2 Recommendation.
   * Leverages RecommendationRepository and links the two records.
   */
  public static async convertOpportunityToRecommendation(
    opportunityId: string,
    websiteId: string,
    organizationId: string,
    actorId?: string
  ) {
    await this.verifyWebsiteOwnership(websiteId, organizationId);

    const opportunity = await prisma.competitorOpportunity.findFirst({
      where: { id: opportunityId, websiteId, organizationId },
      include: { competitorDomain: true },
    });

    if (!opportunity) {
      throw new Error('Competitive opportunity not found');
    }

    if (opportunity.status === 'CONVERTED_TO_RECOMMENDATION' && opportunity.recommendationId) {
      const existingRec = await RecommendationRepository.findById(
        opportunity.recommendationId,
        organizationId
      );
      return { opportunity, recommendation: existingRec };
    }

    // Convert into Phase 6.2 Recommendation
    const recResult = await RecommendationRepository.upsertRecommendation({
      organizationId,
      websiteId,
      title: opportunity.title,
      category: 'CONTENT_GAP',
      type: 'KEYWORD_OPPORTUNITY',
      impactHypothesis: opportunity.description,
      effort: opportunity.priority === 'HIGH' ? 'MEDIUM' : 'LOW',
      confidence: Number(opportunity.confidence),
      evidence: {
        ...(opportunity.evidence as any),
        source: 'COMPETITOR_INTELLIGENCE',
        competitorDomain: opportunity.competitorDomain.domain,
        competitorName: opportunity.competitorDomain.name,
        opportunityScore: Number(opportunity.opportunityScore),
      },
      suggestedAction: opportunity.suggestedAction,
    });

    const updatedOpportunity = await prisma.competitorOpportunity.update({
      where: { id: opportunity.id },
      data: {
        status: 'CONVERTED_TO_RECOMMENDATION',
        recommendationId: recResult.recommendation.id,
      },
    });

    await AuditRepository.log({
      organizationId,
      actorId,
      action: 'OPPORTUNITY_CONVERTED_TO_RECOMMENDATION',
      entityType: 'CompetitorOpportunity',
      entityId: opportunity.id,
      outcome: 'SUCCESS',
      metadata: {
        recommendationId: recResult.recommendation.id,
        opportunityScore: opportunity.opportunityScore,
      },
    });

    return {
      opportunity: updatedOpportunity,
      recommendation: recResult.recommendation,
    };
  }

  /**
   * Creates an analysis run record.
   */
  public static async createAnalysisRun(data: {
    organizationId: string;
    websiteId: string;
    competitorDomainId: string;
    analysisType: string;
    jobId?: string;
    provider?: string;
  }) {
    return prisma.competitorAnalysisRun.create({
      data: {
        organizationId: data.organizationId,
        websiteId: data.websiteId,
        competitorDomainId: data.competitorDomainId,
        analysisType: data.analysisType,
        jobId: data.jobId,
        provider: data.provider || 'DATAFORSEO',
        status: 'QUEUED',
      },
    });
  }

  /**
   * Updates an analysis run record upon completion or failure.
   */
  public static async updateAnalysisRun(
    runId: string,
    data: {
      status?: 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED';
      startedAt?: Date;
      completedAt?: Date;
      failureReason?: string | null;
      providerCost?: number | null;
      providerRequestCount?: number;
      metricsSummary?: Record<string, any>;
    }
  ) {
    return prisma.competitorAnalysisRun.update({
      where: { id: runId },
      data: {
        status: data.status,
        startedAt: data.startedAt,
        completedAt: data.completedAt,
        failureReason: data.failureReason,
        providerCost: data.providerCost !== undefined ? data.providerCost : undefined,
        providerRequestCount: data.providerRequestCount !== undefined ? data.providerRequestCount : undefined,
        metricsSummary: data.metricsSummary !== undefined ? data.metricsSummary : undefined,
      },
    });
  }
}
