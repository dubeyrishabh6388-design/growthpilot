import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { ContentRepository } from '../../repositories/content.repository.js';
import { AuditRepository } from '../../repositories/audit.repository.js';
import { scheduleSocialPublishJob, cancelSocialPublishJob } from '../../queues/social.queue.js';
import { WorkflowEngine } from './workflow.engine.js';
import { AiContentService } from './ai-content.service.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { requireRoles } from '../../common/middleware/rbac.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';

export const contentRouter = Router();
export const approvalsRouter = Router();

contentRouter.use(authMiddleware);
approvalsRouter.use(authMiddleware);

// ============================================================================
// CONTENT DASHBOARD & CALENDAR (Placed before parameterized :id routes)
// ============================================================================

// GET /api/v1/content/dashboard
contentRouter.get('/dashboard', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const metrics = await ContentRepository.getDashboardMetrics(orgId);
    return sendSuccess(res, metrics);
  } catch (err: any) {
    return sendError(res, 'METRICS_ERROR', err.message, 500);
  }
});

// GET /api/v1/content/calendar
contentRouter.get('/calendar', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const { startDate, endDate, websiteId, brandId } = req.query;

    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);

    const items = await ContentRepository.getCalendar(
      orgId,
      start,
      end,
      websiteId as string | undefined,
      brandId as string | undefined
    );

    return sendSuccess(res, items);
  } catch (err: any) {
    return sendError(res, 'CALENDAR_ERROR', err.message, 500);
  }
});

// GET /api/v1/content/review-queue
contentRouter.get('/review-queue', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const items = await prisma.contentItem.findMany({
      where: {
        organizationId: orgId,
        status: 'IN_REVIEW',
      },
      include: {
        website: { select: { id: true, domain: true } },
        brand: { select: { id: true, name: true } },
        owner: { select: { id: true, name: true, email: true } },
        approvals: {
          where: { status: 'PENDING' },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return sendSuccess(res, items);
  } catch (err: any) {
    return sendError(res, 'QUEUE_ERROR', err.message, 500);
  }
});

// PATCH /api/v1/content/comments/:commentId/resolve
contentRouter.patch('/comments/:commentId/resolve', async (req: Request, res: Response) => {
  try {
    const commentId = req.params.commentId as string;
    const orgId = req.user!.organizationId;
    const userId = req.user!.userId;
    const userRole = req.user!.role;

    const comment = await prisma.contentComment.findFirst({
      where: { id: commentId, contentItem: { organizationId: orgId } },
      include: { contentItem: true },
    });

    if (!comment) {
      return sendError(res, 'NOT_FOUND', 'Comment not found', 404);
    }

    const isAuthor = comment.authorId === userId;
    const isOwner = comment.contentItem.ownerId === userId;
    const isPrivileged = ['ORG_ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER', 'APPROVER'].includes(userRole);

    if (!isAuthor && !isOwner && !isPrivileged) {
      return sendError(res, 'FORBIDDEN', 'You do not have permission to resolve this comment', 403);
    }

    const resolved = await ContentRepository.resolveComment(commentId, orgId, userId);
    return sendSuccess(res, resolved);
  } catch (err: any) {
    return sendError(res, 'RESOLVE_ERROR', err.message, 400);
  }
});

// GET /api/v1/content/my-assignments (must precede :id routes)
contentRouter.get('/my-assignments', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const userId = req.user!.userId;
    const assignments = await ContentRepository.listUserAssignments(userId, orgId);
    return sendSuccess(res, assignments);
  } catch (err: any) {
    return sendError(res, 'FETCH_ERROR', err.message, 500);
  }
});

// ============================================================================
// CONTENT TAGS (ORGANIZATION LEVEL)
// ============================================================================

// GET /api/v1/content/tags
contentRouter.get('/tags', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const tags = await ContentRepository.listTags(orgId);
    return sendSuccess(res, tags);
  } catch (err: any) {
    return sendError(res, 'FETCH_ERROR', err.message, 500);
  }
});

// POST /api/v1/content/tags
contentRouter.post(
  '/tags',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER'),
  async (req: Request, res: Response) => {
    try {
      const orgId = req.user!.organizationId;
      const { name, colorHex } = req.body;
      if (!name || name.trim().length === 0) {
        return sendError(res, 'VALIDATION_FAILED', 'Tag name is required', 400);
      }
      const tag = await ContentRepository.createTag(orgId, name, colorHex);
      return sendSuccess(res, tag, undefined, 201);
    } catch (err: any) {
      return sendError(res, 'CREATE_ERROR', err.message, 500);
    }
  }
);

// PATCH /api/v1/content/tags/:tagId
contentRouter.patch(
  '/tags/:tagId',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER'),
  async (req: Request, res: Response) => {
    try {
      const tagId = req.params.tagId as string;
      const orgId = req.user!.organizationId;
      const { name, colorHex } = req.body;
      const updated = await ContentRepository.updateTag(tagId, orgId, { name, colorHex });
      return sendSuccess(res, updated);
    } catch (err: any) {
      return sendError(res, 'UPDATE_ERROR', err.message, 500);
    }
  }
);

// DELETE /api/v1/content/tags/:tagId
contentRouter.delete(
  '/tags/:tagId',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER'),
  async (req: Request, res: Response) => {
    try {
      const tagId = req.params.tagId as string;
      const orgId = req.user!.organizationId;
      await ContentRepository.deleteTag(tagId, orgId);
      return sendSuccess(res, { success: true, message: 'Tag deleted successfully' });
    } catch (err: any) {
      return sendError(res, 'DELETE_ERROR', err.message, 500);
    }
  }
);

// DELETE /api/v1/content/assignments/:assignmentId
contentRouter.delete(
  '/assignments/:assignmentId',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER'),
  async (req: Request, res: Response) => {
    try {
      const assignmentId = req.params.assignmentId as string;
      const orgId = req.user!.organizationId;
      const userId = req.user!.userId;
      const result = await ContentRepository.deleteAssignment(assignmentId, orgId, userId);
      return sendSuccess(res, result);
    } catch (err: any) {
      return sendError(res, 'DELETE_ERROR', err.message, 500);
    }
  }
);

// ============================================================================
// CONTENT ITEMS CRUD
// ============================================================================

// GET /api/v1/content or /api/v1/content-items
contentRouter.get('/', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const { status, type, websiteId, brandId, ownerId, search, page, limit } = req.query;

    const result = await ContentRepository.findAll({
      organizationId: orgId,
      websiteId: websiteId as string | undefined,
      brandId: brandId as string | undefined,
      type: type as string | undefined,
      status: status as string | undefined,
      ownerId: ownerId as string | undefined,
      search: search as string | undefined,
      page: page ? parseInt(page as string, 10) : 1,
      limit: limit ? parseInt(limit as string, 10) : 50,
    });

    return sendSuccess(res, result.items, {
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    });
  } catch (err: any) {
    return sendError(res, 'FETCH_ERROR', err.message, 500);
  }
});

// POST /api/v1/content or /api/v1/content-items
contentRouter.post(
  '/',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER', 'SEO_SPECIALIST'),
  async (req: Request, res: Response) => {
    try {
      const orgId = req.user!.organizationId;
      const {
        title,
        slug,
        type,
        brief,
        bodyMarkdown,
        websiteId,
        brandId,
        campaignId,
        targetKeyword,
        secondaryKeywords,
        seoTitle,
        metaDescription,
        featuredImageUrl,
        scheduledFor,
        tagIds,
      } = req.body;

      if (!title || title.trim().length === 0) {
        return sendError(res, 'VALIDATION_FAILED', 'Title is required', 400);
      }

      const newItem = await ContentRepository.create({
        organizationId: orgId,
        websiteId,
        brandId,
        campaignId,
        type: type || 'BLOG_POST',
        title,
        slug,
        targetKeyword,
        secondaryKeywords,
        seoTitle,
        metaDescription,
        featuredImageUrl,
        brief,
        bodyMarkdown: bodyMarkdown || '',
        ownerId: req.user!.userId,
        scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
        tagIds,
      });

      await AuditRepository.log({
        organizationId: orgId,
        actorId: req.user!.userId,
        action: 'CONTENT_ITEM_CREATED',
        entityType: 'CONTENT_ITEM',
        entityId: newItem.id,
        metadata: { title },
      });

      return sendSuccess(res, newItem, undefined, 201);
    } catch (err: any) {
      return sendError(res, 'CREATE_ERROR', err.message, 500);
    }
  }
);

// GET /api/v1/content/:id
contentRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const orgId = req.user!.organizationId;

    const item = await ContentRepository.findById(id, orgId);

    if (!item) {
      return sendError(res, 'NOT_FOUND', 'Content item not found', 404);
    }

    return sendSuccess(res, item);
  } catch (err: any) {
    return sendError(res, 'FETCH_ERROR', err.message, 500);
  }
});

// PATCH & PUT /api/v1/content/:id
const updateHandler = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const orgId = req.user!.organizationId;
    const actorId = req.user!.userId;

    const existing = await ContentRepository.findById(id, orgId);
    if (!existing) {
      return sendError(res, 'NOT_FOUND', 'Content item not found', 404);
    }

    const {
      title,
      slug,
      targetKeyword,
      secondaryKeywords,
      seoTitle,
      metaDescription,
      featuredImageUrl,
      brief,
      bodyMarkdown,
      websiteId,
      brandId,
      scheduledFor,
      changeSummary,
      expectedVersion,
    } = req.body;

    const updated = await ContentRepository.update(
      id,
      orgId,
      {
        title,
        slug,
        targetKeyword,
        secondaryKeywords,
        seoTitle,
        metaDescription,
        featuredImageUrl,
        brief,
        bodyMarkdown,
        websiteId,
        brandId,
        scheduledFor: scheduledFor !== undefined ? (scheduledFor ? new Date(scheduledFor) : null) : undefined,
        changeSummary,
        expectedVersion: expectedVersion !== undefined ? Number(expectedVersion) : undefined,
      },
      actorId
    );

    return sendSuccess(res, updated);
  } catch (err: any) {
    if (err.code === 'CONCURRENT_MODIFICATION') {
      return res.status(409).json({
        success: false,
        error: {
          code: 'CONCURRENT_MODIFICATION',
          message: err.message,
          details: {
            currentVersion: err.currentVersion,
            expectedVersion: err.expectedVersion,
          },
        },
      });
    }
    return sendError(res, 'UPDATE_ERROR', err.message, 500);
  }
};

contentRouter.patch('/:id', requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER', 'SEO_SPECIALIST'), updateHandler);
contentRouter.put('/:id', requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER', 'SEO_SPECIALIST'), updateHandler);

// ============================================================================
// CONTENT ITEM ASSIGNMENTS & TAGS
// ============================================================================

// POST /api/v1/content/:id/assignments
contentRouter.post(
  '/:id/assignments',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER'),
  async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const orgId = req.user!.organizationId;
      const actorId = req.user!.userId;
      const { userId, role, dueDate } = req.body;

      if (!userId) {
        return sendError(res, 'VALIDATION_FAILED', 'userId is required for assignment', 400);
      }

      const assignment = await ContentRepository.createAssignment(id, orgId, actorId, {
        userId,
        role,
        dueDate: dueDate ? new Date(dueDate) : undefined,
      });
      return sendSuccess(res, assignment, undefined, 201);
    } catch (err: any) {
      return sendError(res, 'ASSIGN_ERROR', err.message, 400);
    }
  }
);

// GET /api/v1/content/:id/assignments
contentRouter.get('/:id/assignments', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const orgId = req.user!.organizationId;
    const assignments = await ContentRepository.listAssignments(id, orgId);
    return sendSuccess(res, assignments);
  } catch (err: any) {
    return sendError(res, 'FETCH_ERROR', err.message, 500);
  }
});

// POST /api/v1/content/:id/tags
contentRouter.post(
  '/:id/tags',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER'),
  async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const orgId = req.user!.organizationId;
      const { tagId } = req.body;
      if (!tagId) return sendError(res, 'VALIDATION_FAILED', 'tagId is required', 400);
      const relation = await ContentRepository.attachTag(id, tagId, orgId);
      return sendSuccess(res, relation, undefined, 201);
    } catch (err: any) {
      return sendError(res, 'TAG_ERROR', err.message, 400);
    }
  }
);

// DELETE /api/v1/content/:id/tags/:tagId
contentRouter.delete(
  '/:id/tags/:tagId',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER'),
  async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const tagId = req.params.tagId as string;
      const orgId = req.user!.organizationId;
      await ContentRepository.detachTag(id, tagId, orgId);
      return sendSuccess(res, { success: true, message: 'Tag removed from content' });
    } catch (err: any) {
      return sendError(res, 'TAG_ERROR', err.message, 400);
    }
  }
);

// DELETE /api/v1/content/:id (Archive)
contentRouter.delete(
  '/:id',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER'),
  async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const orgId = req.user!.organizationId;
      const actorId = req.user!.userId;

      const archived = await ContentRepository.archive(id, orgId, actorId);
      return sendSuccess(res, archived);
    } catch (err: any) {
      return sendError(res, 'ARCHIVE_ERROR', err.message, 400);
    }
  }
);

// PATCH /api/v1/content/:id/reschedule
contentRouter.patch('/:id/reschedule', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const orgId = req.user!.organizationId;
    const actorId = req.user!.userId;
    const { scheduledFor } = req.body;

    const newDate = scheduledFor ? new Date(scheduledFor) : null;
    const item = await ContentRepository.reschedule(id, orgId, newDate, actorId);

    return sendSuccess(res, item);
  } catch (err: any) {
    return sendError(res, 'RESCHEDULE_ERROR', err.message, 400);
  }
});

// ============================================================================
// WORKFLOW STATE MACHINE TRANSITIONS
// ============================================================================

// POST /api/v1/content/:id/submit-review
contentRouter.post('/:id/submit-review', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const orgId = req.user!.organizationId;
    const actorId = req.user!.userId;

    const result = await WorkflowEngine.submitForReview(id, orgId, actorId);
    return sendSuccess(res, result);
  } catch (err: any) {
    const status = err.message.startsWith('INVALID_TRANSITION') ? 400 : 500;
    return sendError(res, 'WORKFLOW_ERROR', err.message, status);
  }
});

// POST /api/v1/content/:id/request-changes
contentRouter.post(
  '/:id/request-changes',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER', 'APPROVER'),
  async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const orgId = req.user!.organizationId;
      const reviewerId = req.user!.userId;
      const { feedback } = req.body;

      if (!feedback || feedback.trim().length === 0) {
        return sendError(res, 'FEEDBACK_REQUIRED', 'Feedback is required when requesting revisions.', 400);
      }

      const result = await WorkflowEngine.requestChanges(id, orgId, reviewerId, feedback);
      return sendSuccess(res, result);
    } catch (err: any) {
      const status = err.message.startsWith('FEEDBACK_REQUIRED') || err.message.startsWith('INVALID_TRANSITION') ? 400 : 500;
      return sendError(res, 'WORKFLOW_ERROR', err.message, status);
    }
  }
);

// POST /api/v1/content/:id/approve
contentRouter.post(
  '/:id/approve',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER', 'APPROVER'),
  async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const orgId = req.user!.organizationId;
      const reviewerId = req.user!.userId;
      const reviewerRole = req.user!.role;
      const { feedback } = req.body;

      const result = await WorkflowEngine.approve(id, orgId, reviewerId, reviewerRole, feedback);
      return sendSuccess(res, result);
    } catch (err: any) {
      if (err.message.startsWith('FORBIDDEN_SELF_APPROVAL')) {
        return sendError(res, 'FORBIDDEN_SELF_APPROVAL', err.message, 403);
      }
      const status = err.message.startsWith('INVALID_TRANSITION') ? 400 : 500;
      return sendError(res, 'WORKFLOW_ERROR', err.message, status);
    }
  }
);

// POST /api/v1/content/:id/reject
contentRouter.post(
  '/:id/reject',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER', 'APPROVER'),
  async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const orgId = req.user!.organizationId;
      const reviewerId = req.user!.userId;
      const { feedback } = req.body;

      if (!feedback || feedback.trim().length === 0) {
        return sendError(res, 'FEEDBACK_REQUIRED', 'Feedback is required when rejecting content.', 400);
      }

      const result = await WorkflowEngine.reject(id, orgId, reviewerId, feedback);
      return sendSuccess(res, result);
    } catch (err: any) {
      const status = err.message.startsWith('FEEDBACK_REQUIRED') || err.message.startsWith('INVALID_TRANSITION') ? 400 : 500;
      return sendError(res, 'WORKFLOW_ERROR', err.message, status);
    }
  }
);

// POST /api/v1/content/:id/publish
contentRouter.post(
  '/:id/publish',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'CONTENT_MANAGER'),
  async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const orgId = req.user!.organizationId;
      const actorId = req.user!.userId;
      const { publishedUrl } = req.body;

      const result = await WorkflowEngine.publish(id, orgId, actorId, publishedUrl);
      return sendSuccess(res, result);
    } catch (err: any) {
      const status = err.message.startsWith('INVALID_TRANSITION') ? 400 : 500;
      return sendError(res, 'WORKFLOW_ERROR', err.message, status);
    }
  }
);

// ============================================================================
// REVISIONS & COMMENTS
// ============================================================================

// GET /api/v1/content/:id/revisions
contentRouter.get('/:id/revisions', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const orgId = req.user!.organizationId;
    const revisions = await ContentRepository.getRevisions(id, orgId);
    return sendSuccess(res, revisions);
  } catch (err: any) {
    return sendError(res, 'REVISIONS_ERROR', err.message, 500);
  }
});

// GET /api/v1/content/:id/comments
contentRouter.get('/:id/comments', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const orgId = req.user!.organizationId;
    const comments = await ContentRepository.getComments(id, orgId);
    return sendSuccess(res, comments);
  } catch (err: any) {
    return sendError(res, 'COMMENTS_ERROR', err.message, 500);
  }
});

// POST /api/v1/content/:id/comments
contentRouter.post('/:id/comments', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const orgId = req.user!.organizationId;
    const actorId = req.user!.userId;
    const { content, parentId, revisionNumber } = req.body;

    if (!content || content.trim().length === 0) {
      return sendError(res, 'VALIDATION_FAILED', 'Comment content is required', 400);
    }

    const comment = await ContentRepository.addComment(
      id,
      orgId,
      actorId,
      content,
      parentId,
      revisionNumber
    );

    return sendSuccess(res, comment, undefined, 201);
  } catch (err: any) {
    return sendError(res, 'COMMENT_ERROR', err.message, 500);
  }
});

// ============================================================================
// AI-ASSISTED CONTENT FOUNDATION (Draft only, guard on missing keys)
// ============================================================================

contentRouter.post('/:id/ai/brief', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const orgId = req.user!.organizationId;
    const item = await ContentRepository.findById(id, orgId);
    if (!item) return sendError(res, 'NOT_FOUND', 'Content item not found', 404);

    const { topic, keyword } = req.body;
    const targetTopic = topic || (item as any)?.title;
    const targetKeyword = keyword || (item as any)?.targetKeyword || undefined;

    const result = await AiContentService.generateBrief(targetTopic, targetKeyword);
    return sendSuccess(res, result);
  } catch (err: any) {
    if (err.code === 'AI_NOT_CONFIGURED') {
      return res.status(422).json({
        success: false,
        error: {
          code: 'AI_NOT_CONFIGURED',
          message: err.message,
          provider: 'None',
        },
      });
    }
    return sendError(res, 'AI_ERROR', err.message, 500);
  }
});

contentRouter.post('/:id/ai/outline', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const orgId = req.user!.organizationId;
    const item = await ContentRepository.findById(id, orgId);
    if (!item) return sendError(res, 'NOT_FOUND', 'Content item not found', 404);

    const { title, keyword } = req.body;
    const targetTitle = title || (item as any)?.title;
    const targetKeyword = keyword || (item as any)?.targetKeyword || undefined;

    const result = await AiContentService.generateOutline(targetTitle, targetKeyword);
    return sendSuccess(res, result);
  } catch (err: any) {
    if (err.code === 'AI_NOT_CONFIGURED') {
      return res.status(422).json({
        success: false,
        error: {
          code: 'AI_NOT_CONFIGURED',
          message: err.message,
          provider: 'None',
        },
      });
    }
    return sendError(res, 'AI_ERROR', err.message, 500);
  }
});

contentRouter.post('/:id/ai/title-suggestions', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const orgId = req.user!.organizationId;
    const item = await ContentRepository.findById(id, orgId);
    if (!item) return sendError(res, 'NOT_FOUND', 'Content item not found', 404);

    const { topic, keyword } = req.body;
    const targetTopic = topic || (item as any)?.title;
    const targetKeyword = keyword || (item as any)?.targetKeyword || undefined;

    const result = await AiContentService.generateTitleSuggestions(targetTopic, targetKeyword);
    return sendSuccess(res, result);
  } catch (err: any) {
    if (err.code === 'AI_NOT_CONFIGURED') {
      return res.status(422).json({
        success: false,
        error: {
          code: 'AI_NOT_CONFIGURED',
          message: err.message,
          provider: 'None',
        },
      });
    }
    return sendError(res, 'AI_ERROR', err.message, 500);
  }
});

contentRouter.post('/:id/ai/meta-description', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const orgId = req.user!.organizationId;
    const item = await ContentRepository.findById(id, orgId);
    if (!item) return sendError(res, 'NOT_FOUND', 'Content item not found', 404);

    const { title, keyword } = req.body;
    const targetTitle = title || (item as any)?.title;
    const targetKeyword = keyword || (item as any)?.targetKeyword || undefined;

    const result = await AiContentService.generateMetaDescription(targetTitle, targetKeyword);
    return sendSuccess(res, result);
  } catch (err: any) {
    if (err.code === 'AI_NOT_CONFIGURED') {
      return res.status(422).json({
        success: false,
        error: {
          code: 'AI_NOT_CONFIGURED',
          message: err.message,
          provider: 'None',
        },
      });
    }
    return sendError(res, 'AI_ERROR', err.message, 500);
  }
});

// ============================================================================
// LEGACY APPROVALS ROUTER (/api/v1/approvals)
// ============================================================================

// GET /api/v1/approvals/queue
approvalsRouter.get('/queue', async (req: Request, res: Response) => {
  const pendingApprovals = await prisma.approval.findMany({
    where: { status: 'PENDING' },
    orderBy: { createdAt: 'desc' },
  });

  const enriched = await Promise.all(
    pendingApprovals.map(async (appr) => {
      let title = 'Asset Approval';
      if (appr.entityType === 'CONTENT_ITEM') {
        const c = await prisma.contentItem.findUnique({ where: { id: appr.entityId } });
        title = c?.title || 'Content Item';
      } else if (appr.entityType === 'SOCIAL_POST') {
        const p = await prisma.socialPost.findUnique({ where: { id: appr.entityId } });
        title = p?.content.slice(0, 60) || 'Social Post';
      }
      return {
        ...appr,
        itemTitle: title,
        submittedAt: appr.createdAt,
      };
    })
  );

  return sendSuccess(res, enriched);
});

// POST /api/v1/approvals/:id/decision
approvalsRouter.post(
  '/:id/decision',
  requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'APPROVER'),
  async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const approval = await prisma.approval.findUnique({
      where: { id },
    });

    if (!approval) {
      return sendError(res, 'NOT_FOUND', 'Approval request not found', 404);
    }

    const { decision, comment } = req.body;
    if (!['APPROVED', 'REJECTED', 'CHANGES_REQUESTED'].includes(decision)) {
      return sendError(res, 'VALIDATION_FAILED', 'Invalid approval decision', 400);
    }

    if (decision === 'CHANGES_REQUESTED' && (!comment || comment.trim().length === 0)) {
      return sendError(res, 'FEEDBACK_REQUIRED', 'Feedback comment is mandatory when requesting changes', 400);
    }

    // Anti-self-approval check for SOCIAL_POST
    if (approval.entityType === 'SOCIAL_POST') {
      const post = await prisma.socialPost.findUnique({
        where: { id: approval.entityId },
      });
      if (!post) {
        return sendError(res, 'NOT_FOUND', 'Target social post not found', 404);
      }
      if ((post.authorId && post.authorId === req.user!.userId) || (post.ownerId && post.ownerId === req.user!.userId)) {
        return sendError(
          res,
          'CANNOT_APPROVE_OWN_CONTENT',
          'Strict Anti-Self-Approval: You cannot approve your own social post.',
          403
        );
      }
    }

    const updatedApproval = await prisma.$transaction(async (tx) => {
      const updatedAppr = await tx.approval.update({
        where: { id: approval.id },
        data: {
          status: decision,
          reviewerId: req.user!.userId,
          decisionAt: new Date(),
          comment: comment || '',
        },
      });

      if (approval.entityType === 'CONTENT_ITEM') {
        const nextStatus =
          decision === 'APPROVED' ? 'APPROVED' : decision === 'CHANGES_REQUESTED' ? 'CHANGES_REQUESTED' : 'DRAFT';
        await tx.contentItem.update({
          where: { id: approval.entityId },
          data: { status: nextStatus },
        });
      } else if (approval.entityType === 'SOCIAL_POST') {
        const post = await tx.socialPost.findUnique({ where: { id: approval.entityId } });
        const nextStatus =
          decision === 'APPROVED'
            ? post?.scheduledAt
              ? 'SCHEDULED'
              : 'APPROVED'
            : decision === 'CHANGES_REQUESTED'
            ? 'CHANGES_REQUESTED'
            : 'DRAFT';

        await tx.socialPost.update({
          where: { id: approval.entityId },
          data: { status: nextStatus, updatedAt: new Date() },
        });
      }

      return updatedAppr;
    });

    // Handle BullMQ delayed queue scheduling outside transaction
    if (approval.entityType === 'SOCIAL_POST') {
      const post = await prisma.socialPost.findUnique({ where: { id: approval.entityId } });
      if (decision === 'APPROVED' && post) {
        await scheduleSocialPublishJob(post.id, req.user!.organizationId, post.scheduledAt, req.user!.userId).catch(
          (err) => console.error('[Approval] Failed to enqueue social job:', err.message)
        );
      } else if (decision === 'CHANGES_REQUESTED' || decision === 'REJECTED') {
        await cancelSocialPublishJob(approval.entityId).catch((err) =>
          console.error('[Approval] Failed to cancel social job:', err.message)
        );
      }
    }

    await AuditRepository.log({
      organizationId: req.user!.organizationId,
      actorId: req.user!.userId,
      action: `APPROVAL_${decision}`,
      entityType: approval.entityType,
      entityId: approval.entityId,
      metadata: { comment },
    });

    return sendSuccess(res, updatedApproval);
  }
);
