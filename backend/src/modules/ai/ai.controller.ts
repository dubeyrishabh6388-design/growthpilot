import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { requireRoles } from '../../common/middleware/rbac.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';
import { AiContentService } from '../content/ai-content.service.js';
import { AiChatService } from '../../services/ai-chat.service.js';
import { RecommendationRepository } from '../../repositories/recommendation.repository.js';
import { addRecommendationGenerationJob } from '../../queues/recommendation.queue.js';
import { aiLimiter } from '../../common/middleware/rate-limiter.js';

export const aiRouter = Router();

aiRouter.use(authMiddleware);

// POST /api/v1/ai/generate (Assisted Draft Generator)
aiRouter.post('/generate', aiLimiter, async (req: Request, res: Response) => {
  const { prompt, type, topic } = req.body;

  if (!prompt && !topic) {
    return sendError(res, 'VALIDATION_FAILED', 'Prompt or topic is required', 400);
  }

  try {
    const result = await AiContentService.generateCustom(prompt, type, topic);
    return sendSuccess(res, result);
  } catch (err: any) {
    return sendError(res, 'AI_GENERATION_FAILED', err.message || 'Failed to generate AI content', 500);
  }
});

// POST /api/v1/ai/chat (Floating Intelligent Chatbot Assistant)
aiRouter.post('/chat', aiLimiter, async (req: Request, res: Response) => {
  const { message, history, currentRoute } = req.body;

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return sendError(res, 'VALIDATION_FAILED', 'Message is required', 400);
  }

  try {
    const orgId = req.user!.organizationId;
    const result = await AiChatService.answerQuery({
      organizationId: orgId,
      message: message.trim(),
      history,
      currentRoute,
    });
    return sendSuccess(res, result);
  } catch (err: any) {
    return sendError(res, 'AI_CHAT_FAILED', err.message || 'Failed to answer query', 500);
  }
});

// GET /api/v1/recommendations or /api/v1/ai/recommendations
aiRouter.get(['/recommendations', '/ai/recommendations'], async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const { websiteId, status, category, type, search, page, limit } = req.query;

    const result = await RecommendationRepository.list({
      organizationId: orgId,
      websiteId: websiteId as string,
      status: status as string,
      category: category as string,
      type: type as string,
      search: search as string,
      page: page ? parseInt(page as string, 10) : 1,
      limit: limit ? parseInt(limit as string, 10) : 50,
    });

    return sendSuccess(res, result.items, result.pagination);
  } catch (err: any) {
    const status = err.statusCode || 500;
    return sendError(res, err.code || 'RECOMMENDATION_LIST_ERROR', err.message, status);
  }
});

// GET /api/v1/websites/:id/recommendations
aiRouter.get('/websites/:id/recommendations', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const websiteId = req.params.id as string;
    const { status, category, type, search, page, limit } = req.query;

    await RecommendationRepository.verifyWebsiteOwnership(websiteId, orgId);

    const result = await RecommendationRepository.list({
      organizationId: orgId,
      websiteId,
      status: status as string,
      category: category as string,
      type: type as string,
      search: search as string,
      page: page ? parseInt(page as string, 10) : 1,
      limit: limit ? parseInt(limit as string, 10) : 50,
    });

    return sendSuccess(res, result.items, result.pagination);
  } catch (err: any) {
    const status = err.statusCode || 500;
    return sendError(res, err.code || 'WEBSITE_RECOMMENDATIONS_ERROR', err.message, status);
  }
});

// POST /api/v1/websites/:id/recommendations/generate
aiRouter.post(
  '/websites/:id/recommendations/generate',
  aiLimiter,
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'SEO_SPECIALIST'),
  async (req: Request, res: Response) => {
    try {
      const orgId = req.user!.organizationId;
      const websiteId = req.params.id as string;
      const { categories, forceRefresh } = req.body || {};

      // Verify ownership
      await RecommendationRepository.verifyWebsiteOwnership(websiteId, orgId);

      // Check AI configured
      if (!AiContentService.isConfigured()) {
        return sendError(
          res,
          'AI_PROVIDER_UNAVAILABLE',
          'AI recommendation generation requires an AI API key (GROQ_API_KEY, GEMINI_API_KEY, or OPENAI_API_KEY) to be configured',
          503
        );
      }

      // Enqueue generation job
      const job = await addRecommendationGenerationJob({
        websiteId,
        organizationId: orgId,
        userId: req.user!.userId,
        categories,
        forceRefresh: !!forceRefresh,
      });

      return sendSuccess(
        res,
        {
          jobId: job.id,
          status: 'QUEUED',
          websiteId,
          enqueuedAt: new Date().toISOString(),
        },
        undefined,
        202
      );
    } catch (err: any) {
      const status = err.statusCode || 500;
      return sendError(res, err.code || 'GENERATION_DISPATCH_FAILED', err.message, status);
    }
  }
);

// POST /api/v1/recommendations/:id/decision
aiRouter.post(
  ['/recommendations/:id/decision', '/ai/recommendations/:id/decision'],
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'SEO_SPECIALIST'),
  async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const orgId = req.user!.organizationId;
      const { decision, reason, dismissedReason, assigneeId, dueDate } = req.body || {};

      if (!['ACCEPTED', 'DISMISSED'].includes(decision)) {
        return sendError(res, 'VALIDATION_FAILED', 'Decision must be ACCEPTED or DISMISSED', 400);
      }

      const result = await RecommendationRepository.decide({
        id,
        organizationId: orgId,
        userId: req.user!.userId,
        decision,
        reason: dismissedReason || reason,
        assigneeId,
        dueDate,
      });

      return sendSuccess(res, {
        recommendation: result.recommendation,
        task: result.task,
        createdTask: result.task, // preserve backwards compatibility
        alreadyAccepted: result.alreadyAccepted || false,
      });
    } catch (err: any) {
      const status = err.statusCode || 500;
      return sendError(res, err.code || 'DECISION_FAILED', err.message, status);
    }
  }
);

// GET /api/v1/recommendations/:id/evidence
aiRouter.get(
  ['/recommendations/:id/evidence', '/ai/recommendations/:id/evidence'],
  async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const orgId = req.user!.organizationId;

      const rec = await RecommendationRepository.findById(id, orgId);

      return sendSuccess(res, {
        recommendationId: rec.id,
        websiteId: rec.websiteId,
        title: rec.title,
        category: rec.category,
        type: rec.type,
        confidence: rec.confidence,
        effort: rec.effort,
        evidence: rec.evidence,
        impactHypothesis: rec.impactHypothesis,
        suggestedAction: rec.suggestedAction,
        status: rec.status,
        acceptedTaskId: rec.acceptedTaskId,
        acceptedTask: rec.acceptedTask,
        createdAt: rec.createdAt,
        decisionDate: rec.decisionDate,
        dismissedReason: rec.dismissedReason,
      });
    } catch (err: any) {
      const status = err.statusCode || 500;
      return sendError(res, err.code || 'EVIDENCE_NOT_FOUND', err.message, status);
    }
  }
);
