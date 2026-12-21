import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../../common/middleware/auth.js';
import { requireRoles, ROLES } from '../../common/middleware/rbac.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';
import { CompetitorRepository } from '../../repositories/competitor.repository.js';
import { addCompetitorAnalysisJob } from '../../queues/competitor.queue.js';
import { DataForSeoLabsAdapter } from '../../services/dataforseo-labs.adapter.js';
import { aiLimiter } from '../../common/middleware/rate-limiter.js';
import { CompetitorAiDiscoveryService } from '../../services/competitor-ai-discovery.service.js';
import { prisma } from '../../config/database.js';

export const competitorRouter = Router();

competitorRouter.use(authMiddleware);

const addCompetitorSchema = z.object({
  domain: z.string().min(3, 'Domain must be at least 3 characters'),
  name: z.string().min(1, 'Competitor display name is required'),
  metadata: z.record(z.any()).optional(),
});

const updateCompetitorSchema = z.object({
  name: z.string().min(1).optional(),
  status: z.enum(['ACTIVE', 'ARCHIVED']).optional(),
  metadata: z.record(z.any()).optional(),
});

const analyzeCompetitorSchema = z.object({
  analysisType: z.enum(['FULL', 'KEYWORD_GAP', 'CONTENT_GAP', 'BACKLINK_GAP']).default('FULL'),
  allowSyntheticFixtures: z.boolean().optional(),
});

/**
 * 1. GET /api/v1/websites/:websiteId/competitors
 * List all competitors tracked for a website with tenant isolation.
 */
competitorRouter.get(
  '/websites/:websiteId/competitors',
  async (req: Request, res: Response) => {
    try {
      const websiteId = String(req.params.websiteId);
      const organizationId = req.user!.organizationId;

      const competitors = await CompetitorRepository.getCompetitors(websiteId, organizationId);
      return sendSuccess(res, competitors);
    } catch (err: any) {
      if (err.message?.includes('not found') || err.message?.includes('authorized')) {
        return sendError(res, 'NOT_FOUND', err.message, 404);
      }
      return sendError(res, 'SERVER_ERROR', err.message, 500);
    }
  }
);

/**
 * 2. POST /api/v1/websites/:websiteId/competitors
 * Add a new competitor with concurrency-safe 5-active limit and self-domain checks.
 */
competitorRouter.post(
  '/websites/:websiteId/competitors',
  requireRoles(ROLES.MARKETING_MANAGER, ROLES.SEO_SPECIALIST),
  async (req: Request, res: Response) => {
    try {
      const websiteId = String(req.params.websiteId);
      const organizationId = req.user!.organizationId;

      const validation = addCompetitorSchema.safeParse(req.body);
      if (!validation.success) {
        return sendError(res, 'VALIDATION_ERROR', validation.error.errors[0]?.message || 'Invalid input', 400);
      }

      const competitor = await CompetitorRepository.addCompetitor(
        websiteId,
        organizationId,
        validation.data,
        req.user!.userId
      );

      return sendSuccess(res, competitor, undefined, 201);
    } catch (err: any) {
      if (err.message?.includes('Maximum of 5 active competitors') || err.message?.includes('own competitor') || err.message?.includes('already tracked')) {
        return sendError(res, 'BAD_REQUEST', err.message, 400);
      }
      if (err.message?.includes('not found') || err.message?.includes('authorized')) {
        return sendError(res, 'NOT_FOUND', err.message, 404);
      }
      return sendError(res, 'SERVER_ERROR', err.message, 500);
    }
  }
);

/**
 * 3. PATCH /api/v1/websites/:websiteId/competitors/:competitorId
 * Update display name or archive/reactivate competitor.
 */
competitorRouter.patch(
  '/websites/:websiteId/competitors/:competitorId',
  requireRoles(ROLES.MARKETING_MANAGER, ROLES.SEO_SPECIALIST),
  async (req: Request, res: Response) => {
    try {
      const websiteId = String(req.params.websiteId);
      const competitorId = String(req.params.competitorId);
      const organizationId = req.user!.organizationId;

      const validation = updateCompetitorSchema.safeParse(req.body);
      if (!validation.success) {
        return sendError(res, 'VALIDATION_ERROR', validation.error.errors[0]?.message || 'Invalid input', 400);
      }

      const updated = await CompetitorRepository.updateCompetitor(
        competitorId,
        websiteId,
        organizationId,
        validation.data,
        req.user!.userId
      );

      return sendSuccess(res, updated);
    } catch (err: any) {
      if (err.message?.includes('Maximum of 5 active competitors')) {
        return sendError(res, 'BAD_REQUEST', err.message, 400);
      }
      if (err.message?.includes('not found')) {
        return sendError(res, 'NOT_FOUND', err.message, 404);
      }
      return sendError(res, 'SERVER_ERROR', err.message, 500);
    }
  }
);

/**
 * 4. DELETE /api/v1/websites/:websiteId/competitors/:competitorId
 * Delete competitor domain and cascade purge its child metrics.
 */
competitorRouter.delete(
  '/websites/:websiteId/competitors/:competitorId',
  requireRoles(ROLES.ORG_ADMIN, ROLES.PLATFORM_OWNER),
  async (req: Request, res: Response) => {
    try {
      const websiteId = String(req.params.websiteId);
      const competitorId = String(req.params.competitorId);
      const organizationId = req.user!.organizationId;

      const deleted = await CompetitorRepository.deleteCompetitor(
        competitorId,
        websiteId,
        organizationId,
        req.user!.userId
      );

      return sendSuccess(res, { deleted: true, id: deleted.id });
    } catch (err: any) {
      if (err.message?.includes('not found')) {
        return sendError(res, 'NOT_FOUND', err.message, 404);
      }
      return sendError(res, 'SERVER_ERROR', err.message, 500);
    }
  }
);

/**
 * 5. POST /api/v1/websites/:websiteId/competitors/:competitorId/analyze
 * Enqueue background analysis job in BullMQ queue.
 */
competitorRouter.post(
  '/websites/:websiteId/competitors/:competitorId/analyze',
  aiLimiter,
  requireRoles(ROLES.MARKETING_MANAGER, ROLES.SEO_SPECIALIST),
  async (req: Request, res: Response) => {
    try {
      const websiteId = String(req.params.websiteId);
      const competitorId = String(req.params.competitorId);
      const organizationId = req.user!.organizationId;

      await CompetitorRepository.verifyWebsiteOwnership(websiteId, organizationId);
      const competitor = await CompetitorRepository.getCompetitorById(competitorId, websiteId, organizationId);
      if (!competitor) {
        return sendError(res, 'NOT_FOUND', 'Competitor not found', 404);
      }

      const validation = analyzeCompetitorSchema.safeParse(req.body);
      const analysisType = validation.success ? validation.data.analysisType : 'FULL';
      const allowSyntheticFixtures = validation.success ? validation.data.allowSyntheticFixtures : false;

      // Create an analysis run record
      const run = await CompetitorRepository.createAnalysisRun({
        organizationId,
        websiteId,
        competitorDomainId: competitorId,
        analysisType,
        provider: 'DATAFORSEO',
      });

      // Submit BullMQ background job
      const job = await addCompetitorAnalysisJob({
        analysisRunId: run.id,
        organizationId,
        websiteId,
        competitorDomainId: competitorId,
        analysisType,
        allowSyntheticFixtures,
      });

      await CompetitorRepository.updateAnalysisRun(run.id, {
        status: 'QUEUED',
      });

      return sendSuccess(
        res,
        {
          analysisRunId: run.id,
          jobId: job.id,
          status: 'QUEUED',
          analysisType,
          competitor: competitor.domain,
        },
        undefined,
        202
      );
    } catch (err: any) {
      if (err.message?.includes('not found')) {
        return sendError(res, 'NOT_FOUND', err.message, 404);
      }
      return sendError(res, 'SERVER_ERROR', err.message, 500);
    }
  }
);

/**
 * 6. GET /api/v1/websites/:websiteId/competitors/:competitorId/keyword-gap
 * Retrieve classified keyword rankings.
 */
competitorRouter.get(
  '/websites/:websiteId/competitors/:competitorId/keyword-gap',
  async (req: Request, res: Response) => {
    try {
      const websiteId = String(req.params.websiteId);
      const competitorId = String(req.params.competitorId);
      const organizationId = req.user!.organizationId;

      const { gapCategory, search, page, limit } = req.query;

      const result = await CompetitorRepository.getKeywordRankings(
        competitorId,
        websiteId,
        organizationId,
        {
          gapCategory: gapCategory ? String(gapCategory) : undefined,
          search: search ? String(search) : undefined,
          page: page ? parseInt(String(page), 10) : 1,
          limit: limit ? parseInt(String(limit), 10) : 50,
        }
      );

      return sendSuccess(res, result.items, {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      });
    } catch (err: any) {
      if (err.message?.includes('not found')) {
        return sendError(res, 'NOT_FOUND', err.message, 404);
      }
      return sendError(res, 'SERVER_ERROR', err.message, 500);
    }
  }
);

/**
 * 7. GET /api/v1/websites/:websiteId/competitors/:competitorId/content-gap
 * Retrieve on-page content comparison audits.
 */
competitorRouter.get(
  '/websites/:websiteId/competitors/:competitorId/content-gap',
  async (req: Request, res: Response) => {
    try {
      const websiteId = String(req.params.websiteId);
      const competitorId = String(req.params.competitorId);
      const organizationId = req.user!.organizationId;

      const audits = await CompetitorRepository.getContentAudits(
        competitorId,
        websiteId,
        organizationId
      );

      return sendSuccess(res, audits);
    } catch (err: any) {
      if (err.message?.includes('not found')) {
        return sendError(res, 'NOT_FOUND', err.message, 404);
      }
      return sendError(res, 'SERVER_ERROR', err.message, 500);
    }
  }
);

/**
 * 8. GET /api/v1/websites/:websiteId/competitors/:competitorId/backlink-gap
 * Retrieve referring domains linking to competitor but not target website.
 */
competitorRouter.get(
  '/websites/:websiteId/competitors/:competitorId/backlink-gap',
  async (req: Request, res: Response) => {
    try {
      const websiteId = String(req.params.websiteId);
      const competitorId = String(req.params.competitorId);
      const organizationId = req.user!.organizationId;

      const gaps = await CompetitorRepository.getBacklinkGaps(
        competitorId,
        websiteId,
        organizationId
      );

      return sendSuccess(res, gaps);
    } catch (err: any) {
      if (err.message?.includes('not found')) {
        return sendError(res, 'NOT_FOUND', err.message, 404);
      }
      return sendError(res, 'SERVER_ERROR', err.message, 500);
    }
  }
);

/**
 * 9. GET /api/v1/websites/:websiteId/competitors/opportunities
 * List unified opportunities across all competitors for target website.
 */
competitorRouter.get(
  '/websites/:websiteId/competitors/opportunities',
  async (req: Request, res: Response) => {
    try {
      const websiteId = String(req.params.websiteId);
      const organizationId = req.user!.organizationId;
      const { status } = req.query;

      const opportunities = await CompetitorRepository.getOpportunities(
        websiteId,
        organizationId,
        { status: status ? String(status) : undefined }
      );

      return sendSuccess(res, opportunities);
    } catch (err: any) {
      if (err.message?.includes('not found')) {
        return sendError(res, 'NOT_FOUND', err.message, 404);
      }
      return sendError(res, 'SERVER_ERROR', err.message, 500);
    }
  }
);

/**
 * 10. POST /api/v1/websites/:websiteId/competitors/opportunities/:opportunityId/convert
 * Convert a competitive opportunity into a formal Phase 6.2 Recommendation.
 */
competitorRouter.post(
  '/websites/:websiteId/competitors/opportunities/:opportunityId/convert',
  requireRoles(ROLES.MARKETING_MANAGER, ROLES.SEO_SPECIALIST),
  async (req: Request, res: Response) => {
    try {
      const websiteId = String(req.params.websiteId);
      const opportunityId = String(req.params.opportunityId);
      const organizationId = req.user!.organizationId;

      const result = await CompetitorRepository.convertOpportunityToRecommendation(
        opportunityId,
        websiteId,
        organizationId,
        req.user!.userId
      );

      return sendSuccess(res, result);
    } catch (err: any) {
      if (err.message?.includes('not found')) {
        return sendError(res, 'NOT_FOUND', err.message, 404);
      }
      return sendError(res, 'SERVER_ERROR', err.message, 500);
    }
  }
);

/**
 * 11. GET /api/v1/websites/:websiteId/competitors/provider-status
 * Inspects DataForSEO external provider configuration and availability status.
 */
competitorRouter.get(
  '/websites/:websiteId/competitors/provider-status',
  async (req: Request, res: Response) => {
    try {
      const websiteId = String(req.params.websiteId);
      const organizationId = req.user!.organizationId;

      await CompetitorRepository.verifyWebsiteOwnership(websiteId, organizationId);
      const adapter = new DataForSeoLabsAdapter();
      const isConfigured = adapter.isConfigured();

      return sendSuccess(res, {
        provider: 'DataForSEO Labs',
        configured: isConfigured,
        status: isConfigured ? 'LIVE_READY' : 'DATA_PROVIDER_NOT_CONFIGURED',
        message: isConfigured
          ? 'DataForSEO credentials configured for live competitive SERP queries.'
          : 'DataForSEO provider credentials (DATAFORSEO_LOGIN / DATAFORSEO_PASSWORD) are not set. Live competitive discovery is unavailable.',
      });
    } catch (err: any) {
      return sendError(res, 'SERVER_ERROR', err.message, 500);
    }
  }
);

/**
 * 12. POST /api/v1/websites/:websiteId/competitors/ai-deep-intelligence
 * Live Neural Competitor Discovery & Deep Intelligence powered by GrowthPilot AI.
 * Crawls client website, extracts business DNA, discovers rivals, analyzes gaps, and builds tactical playbook.
 */
competitorRouter.post(
  '/websites/:websiteId/competitors/ai-deep-intelligence',
  aiLimiter,
  async (req: Request, res: Response) => {
    try {
      const websiteId = String(req.params.websiteId);
      const organizationId = req.user!.organizationId;

      const website = await CompetitorRepository.verifyWebsiteOwnership(websiteId, organizationId);
      const customUrl = req.body?.targetUrl && typeof req.body.targetUrl === 'string' && req.body.targetUrl.trim().length > 3
        ? req.body.targetUrl.trim()
        : null;
      const nicheHint = req.body?.nicheHint && typeof req.body.nicheHint === 'string' && req.body.nicheHint.trim().length > 0
        ? req.body.nicheHint.trim()
        : undefined;

      const targetUrl = customUrl || (website as any).url || `https://${website.domain}`;

      // 1. Crawl client website for business DNA
      const websiteDna = await CompetitorAiDiscoveryService.crawlWebsiteDna(targetUrl, website.domain, nicheHint);

      // 2. Discover and synthesize deep intelligence using Autonomous AI
      const intelligenceResult = await CompetitorAiDiscoveryService.discoverAndAnalyzeWithAi(
        websiteDna,
        organizationId,
        websiteId
      );

      // Persist discovery result in website settings so it survives refresh across sessions
      try {
        const currentSettings = ((website as any).settings as any) || {};
        await prisma.website.update({
          where: { id: websiteId },
          data: {
            settings: {
              ...currentSettings,
              latestAiDiscovery: intelligenceResult,
              lastAiDiscoveryAt: new Date().toISOString(),
            },
          },
        });
      } catch (saveErr: any) {
        console.warn('[CompetitorController] Failed to persist AI discovery in website settings:', saveErr.message);
      }

      return sendSuccess(res, intelligenceResult);
    } catch (err: any) {
      console.error('[CompetitorAiIntelligence] Error:', err);
      if (err.message?.includes('not found') || err.message?.includes('authorized')) {
        return sendError(res, 'NOT_FOUND', err.message, 404);
      }
      return sendError(res, 'SERVER_ERROR', err.message || 'Internal error during competitor AI intelligence analysis', 500);
    }
  }
);

/**
 * 13. GET /api/v1/websites/:websiteId/competitors/latest-ai-discovery
 * Fetch persisted AI intelligence report for the website.
 */
competitorRouter.get(
  '/websites/:websiteId/competitors/latest-ai-discovery',
  async (req: Request, res: Response) => {
    try {
      const websiteId = String(req.params.websiteId);
      const organizationId = req.user!.organizationId;

      const website = await CompetitorRepository.verifyWebsiteOwnership(websiteId, organizationId);
      const settings = ((website as any).settings as any) || {};

      return sendSuccess(res, {
        latestAiDiscovery: settings.latestAiDiscovery || null,
        lastAiDiscoveryAt: settings.lastAiDiscoveryAt || null,
      });
    } catch (err: any) {
      if (err.message?.includes('not found') || err.message?.includes('authorized')) {
        return sendError(res, 'NOT_FOUND', err.message, 404);
      }
      return sendError(res, 'SERVER_ERROR', err.message || 'Failed to fetch latest AI discovery', 500);
    }
  }
);
