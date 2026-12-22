import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { requireRoles } from '../../common/middleware/rbac.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';
import { SocialService } from '../../services/social.service.js';
import { SocialRepository } from '../../repositories/social.repository.js';
import { AuditRepository } from '../../repositories/audit.repository.js';
import { SocialOAuthService, SupportedSocialPlatform } from '../../services/social-oauth.service.js';
import { SocialMediaService } from '../../services/social-media.service.js';
import { scheduleSocialPublishJob, cancelSocialPublishJob } from '../../queues/social.queue.js';
import { AiContentService } from '../content/ai-content.service.js';

export const socialRouter = Router();

socialRouter.use(authMiddleware);

// ============================================================================
// 1. SOCIAL ACCOUNTS & OAUTH ROUTES
// ============================================================================

// GET /accounts - List connected social accounts in organization
socialRouter.get('/accounts', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const accounts = await prisma.socialAccount.findMany({
      where: { organizationId: orgId, platform: { not: 'REEL_VAULT' } },
      select: {
        id: true,
        platform: true,
        externalAccountId: true,
        displayName: true,
        accountHandle: true,
        profileImageUrl: true,
        status: true,
        brandId: true,
        tokenExpiresAt: true,
        createdAt: true,
        updatedAt: true,
        brand: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(res, accounts);
  } catch (err: any) {
    return sendError(res, 'ACCOUNTS_FETCH_ERROR', err.message, 500);
  }
});

// GET /oauth/connect/:platform - Initiate OAuth flow
socialRouter.get('/oauth/connect/:platform', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const userId = req.user!.userId;
    const platform = (req.params.platform as string).toUpperCase() as SupportedSocialPlatform;
    const brandId = req.query.brandId as string | undefined;

    const result = await SocialOAuthService.initiateOAuth({
      platform,
      organizationId: orgId,
      brandId,
      userId,
    });

    return sendSuccess(res, result);
  } catch (err: any) {
    return sendError(res, 'OAUTH_INITIATION_ERROR', err.message, 400);
  }
});

// GET or POST /oauth/callback/:platform - Complete OAuth flow
const handleOAuthCallback = async (req: Request, res: Response) => {
  try {
    const platform = (req.params.platform as string).toUpperCase() as SupportedSocialPlatform;
    const code = (req.query.code || req.body.code) as string;
    const state = (req.query.state || req.body.state) as string;
    const mockTokensForTesting = req.body.mockTokensForTesting;

    if (!code || !state) {
      return sendError(res, 'MISSING_PARAMS', 'OAuth code and state are required', 400);
    }

    const result = await SocialOAuthService.handleCallback({
      platform,
      code,
      state,
      mockTokensForTesting,
    });

    return sendSuccess(res, result.account);
  } catch (err: any) {
    return sendError(res, 'OAUTH_CALLBACK_ERROR', err.message, 400);
  }
};

socialRouter.get('/oauth/callback/:platform', handleOAuthCallback);
socialRouter.post('/oauth/callback/:platform', handleOAuthCallback);

// POST /accounts/:id/refresh - Refresh token
socialRouter.post('/accounts/:id/refresh', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const accountId = req.params.id as string;

    const result = await SocialOAuthService.refreshAccountToken(accountId, orgId);
    return sendSuccess(res, result);
  } catch (err: any) {
    return sendError(res, 'TOKEN_REFRESH_ERROR', err.message, 400);
  }
});

// DELETE /accounts/:id - Disconnect account
socialRouter.delete('/accounts/:id', requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'SOCIAL_MANAGER'), async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const accountId = req.params.id as string;

    await SocialOAuthService.disconnectAccount(accountId, orgId);
    return sendSuccess(res, { disconnected: true });
  } catch (err: any) {
    return sendError(res, 'DISCONNECT_ERROR', err.message, 400);
  }
});

// ============================================================================
// 2. MEDIA ASSET UPLOAD
// ============================================================================

// POST /media/upload - Upload media asset with magic-byte validation
socialRouter.post('/media/upload', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const { base64Data, filename, brandId } = req.body;

    if (!base64Data || !filename) {
      return sendError(res, 'VALIDATION_ERROR', 'base64Data and filename are required', 400);
    }

    // Clean data URL prefix if present
    const cleanBase64 = base64Data.replace(/^data:[a-zA-Z0-9/+-]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');

    const asset = await SocialMediaService.processAndStoreMedia({
      buffer,
      originalName: filename,
      organizationId: orgId,
      brandId,
    });

    return sendSuccess(res, asset, undefined, 201);
  } catch (err: any) {
    return sendError(res, 'UPLOAD_ERROR', err.message, 400);
  }
});

// ============================================================================
// 3. EDITORIAL CALENDAR & RESCHEDULING
// ============================================================================

// GET /calendar - Social editorial calendar query
socialRouter.get('/calendar', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const { startDate, endDate, brandId, platform, status } = req.query;

    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 86400000);
    const end = endDate ? new Date(endDate as string) : new Date(Date.now() + 60 * 86400000);

    const where: any = {
      organizationId: orgId,
      scheduledAt: { gte: start, lte: end },
    };

    if (brandId) where.brandId = brandId as string;
    if (status) where.status = status as string;
    if (platform) {
      where.targets = { some: { platform: (platform as string).toUpperCase() } };
    }

    const posts = await prisma.socialPost.findMany({
      where,
      orderBy: { scheduledAt: 'asc' },
      include: {
        targets: {
          include: {
            socialAccount: {
              select: {
                id: true,
                displayName: true,
                accountHandle: true,
                platform: true,
                profileImageUrl: true,
              },
            },
          },
        },
        brand: { select: { id: true, name: true } },
        author: { select: { id: true, name: true } },
      },
    });

    return sendSuccess(res, posts);
  } catch (err: any) {
    return sendError(res, 'CALENDAR_ERROR', err.message, 500);
  }
});

// PATCH /:id/reschedule - Reschedule social post with OCC and queue replacement
socialRouter.patch('/:id/reschedule', requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'SOCIAL_MANAGER'), async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const id = req.params.id as string;
    const { scheduledAt, expectedVersion } = req.body;

    if (!scheduledAt) {
      return sendError(res, 'VALIDATION_FAILED', 'scheduledAt is required for rescheduling', 400);
    }

    const parsedDate = new Date(scheduledAt);
    if (isNaN(parsedDate.getTime())) {
      return sendError(res, 'VALIDATION_FAILED', 'Invalid scheduledAt date format', 400);
    }

    const updated = await SocialRepository.update({
      id,
      organizationId: orgId,
      expectedVersion,
      data: {
        scheduledAt: parsedDate,
        status: 'SCHEDULED',
      },
    });

    // Replace job in BullMQ
    await scheduleSocialPublishJob(id, orgId, parsedDate, req.user!.userId).catch(() => {});

    return sendSuccess(res, updated);
  } catch (err: any) {
    if (err.message.includes('CONCURRENT_MODIFICATION')) {
      return sendError(res, 'CONCURRENT_MODIFICATION', err.message, 409);
    }
    return sendError(res, 'RESCHEDULE_ERROR', err.message, 400);
  }
});

// ============================================================================
// 4. ANALYTICS ROLLUP
// ============================================================================

// GET /analytics - Aggregated social performance metrics
socialRouter.get('/analytics', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const { brandId, platform, startDate, endDate } = req.query;

    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 86400000);
    const end = endDate ? new Date(endDate as string) : new Date();

    const postWhere: any = {
      organizationId: orgId,
      publishedAt: { gte: start, lte: end },
    };
    if (brandId) postWhere.brandId = brandId as string;

    const publishedPosts = await prisma.socialPost.findMany({
      where: postWhere,
      include: {
        metrics: true,
        targets: true,
      },
    });

    let totalImpressions = 0;
    let totalReach = 0;
    let totalLikes = 0;
    let totalComments = 0;
    let totalShares = 0;
    let totalClicks = 0;

    for (const post of publishedPosts) {
      for (const m of post.metrics) {
        if (!platform || m.platform.toUpperCase() === (platform as string).toUpperCase()) {
          totalImpressions += m.impressions;
          totalReach += m.reach;
          totalLikes += m.likes;
          totalComments += m.comments;
          totalShares += m.shares;
          totalClicks += m.clicks;
        }
      }
    }

    const totalEngagements = totalLikes + totalComments + totalShares + totalClicks;
    const avgEngagementRate =
      totalImpressions > 0 ? Number(((totalEngagements / totalImpressions) * 100).toFixed(2)) : 0;

    return sendSuccess(res, {
      totalPostsPublished: publishedPosts.length,
      metrics: {
        impressions: totalImpressions,
        reach: totalReach,
        likes: totalLikes,
        comments: totalComments,
        shares: totalShares,
        clicks: totalClicks,
        engagementRate: avgEngagementRate,
      },
      timeRange: { start: start.toISOString(), end: end.toISOString() },
    });
  } catch (err: any) {
    return sendError(res, 'ANALYTICS_ERROR', err.message, 500);
  }
});

// ============================================================================
// 5. AI SOCIAL COPYWRITER
// ============================================================================

// POST /ai/copywriter - AI suggestions for captions, hashtags and tone
socialRouter.post('/ai/copywriter', async (req: Request, res: Response) => {
  try {
    const { topic, platform, tone = 'professional', keywords = [] } = req.body;

    if (!topic) {
      return sendError(res, 'VALIDATION_FAILED', 'Topic is required for AI copywriter', 400);
    }

    const result = await AiContentService.generateSocialCopy(topic, platform, tone, keywords);
    return sendSuccess(res, result);
  } catch (err: any) {
    return sendError(res, 'AI_COPYWRITER_ERROR', err.message, 500);
  }
});

// ============================================================================
// 6. SOCIAL POST CRUD & WORKFLOW
// ============================================================================

// GET / - List social posts
socialRouter.get('/', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const { brandId, platform, status, search, page, limit } = req.query;

    const result = await SocialRepository.list({
      organizationId: orgId,
      brandId: brandId as string,
      platform: platform as string,
      status: status as string,
      search: search as string,
      page: page ? parseInt(page as string, 10) : 1,
      limit: limit ? parseInt(limit as string, 10) : 20,
    });

    return sendSuccess(res, result.posts, result.pagination);
  } catch (err: any) {
    return sendError(res, 'POSTS_FETCH_ERROR', err.message, 500);
  }
});

// POST / - Create social post with multi-network targeting
socialRouter.post('/', requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'SOCIAL_MANAGER'), async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const userId = req.user!.userId;
    const {
      content,
      mediaUrls,
      scheduledAt,
      brandId,
      campaignId,
      targets = [],
      platforms = [], // Legacy support
    } = req.body;

    if (!content) {
      return sendError(res, 'VALIDATION_FAILED', 'Post content is required', 400);
    }

    // Build structured targets: if explicit targets array not provided, map legacy platforms to accounts
    let targetList = targets;
    if (targetList.length === 0 && platforms.length > 0) {
      // Find connected accounts for these platforms
      const accounts = await prisma.socialAccount.findMany({
        where: {
          organizationId: orgId,
          platform: { in: platforms.map((p: string) => p.toUpperCase()) },
        },
      });

      targetList = accounts.map((acc) => ({
        accountId: acc.id,
        platform: acc.platform,
      }));
    }

    const post = await SocialService.createPost({
      organizationId: orgId,
      brandId,
      campaignId,
      authorId: userId,
      content,
      mediaUrls: mediaUrls || [],
      scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      targets: targetList,
    });

    // Auto-create approval request
    await prisma.approval.create({
      data: {
        entityType: 'SOCIAL_POST',
        entityId: post!.id,
        status: 'PENDING',
        version: 1,
      },
    });

    return sendSuccess(res, post, undefined, 201);
  } catch (err: any) {
    return sendError(res, 'CREATE_POST_ERROR', err.message, 400);
  }
});

// GET /:id - Get post by ID
socialRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const id = req.params.id as string;

    const post = await SocialRepository.findById(id, orgId);
    if (!post) {
      return sendError(res, 'NOT_FOUND', 'Social post not found', 404);
    }

    return sendSuccess(res, post);
  } catch (err: any) {
    return sendError(res, 'FETCH_POST_ERROR', err.message, 500);
  }
});

// PUT /:id - Update post with atomic OCC
socialRouter.put('/:id', requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'SOCIAL_MANAGER'), async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const id = req.params.id as string;
    const { content, mediaUrls, scheduledAt, brandId, campaignId, targets, expectedVersion } = req.body;

    const updated = await SocialService.updatePost({
      id,
      organizationId: orgId,
      expectedVersion,
      data: {
        content,
        mediaUrls,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : scheduledAt === null ? null : undefined,
        brandId,
        campaignId,
      },
      targets,
    });

    // If scheduledAt changed and post is scheduled, update BullMQ delayed job
    if (scheduledAt) {
      await scheduleSocialPublishJob(id, orgId, new Date(scheduledAt), req.user!.userId).catch(() => {});
    }

    return sendSuccess(res, updated);
  } catch (err: any) {
    if (err.message.includes('CONCURRENT_MODIFICATION')) {
      return sendError(res, 'CONCURRENT_MODIFICATION', err.message, 409);
    }
    return sendError(res, 'UPDATE_POST_ERROR', err.message, 400);
  }
});

// POST /:id/publish - Publish social post immediately across all connected channels
socialRouter.post('/:id/publish', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const userId = req.user!.userId;
    const id = req.params.id as string;

    const post = await prisma.socialPost.findFirst({
      where: { id, organizationId: orgId },
      include: { targets: true },
    });

    if (!post) {
      return sendError(res, 'NOT_FOUND', 'Social post not found', 404);
    }

    // Auto-attach any active connected social accounts if targets are missing
    if (!post.targets || post.targets.length === 0) {
      const activeAccounts = await prisma.socialAccount.findMany({
        where: { organizationId: orgId, status: 'ACTIVE' },
      });

      if (activeAccounts.length > 0) {
        await prisma.socialPostTarget.createMany({
          data: activeAccounts.map((acc) => ({
            postId: post.id,
            socialAccountId: acc.id,
            platform: acc.platform,
            status: 'QUEUED',
            idempotencyKey: `target_${post.id}_${acc.id}_${Date.now()}`,
          })),
        });
      }
    }

    // Update post status to PUBLISHED
    const updated = await prisma.socialPost.update({
      where: { id },
      data: {
        status: 'PUBLISHED',
        publishedAt: new Date(),
        updatedAt: new Date(),
      },
      include: {
        targets: {
          include: { socialAccount: true },
        },
      },
    });

    // Enqueue BullMQ worker job for background network execution
    await scheduleSocialPublishJob(id, orgId, null, userId).catch((err) => {
      console.warn('[SocialPublish] BullMQ enqueue notice:', err.message);
    });

    // Audit log
    await AuditRepository.log({
      organizationId: orgId,
      actorId: userId,
      action: 'SOCIAL_POST_PUBLISHED',
      entityType: 'SOCIAL_POST',
      entityId: id,
      outcome: 'SUCCESS',
      metadata: { targetCount: updated.targets.length },
    });

    return sendSuccess(res, updated);
  } catch (err: any) {
    return sendError(res, 'PUBLISH_POST_ERROR', err.message, 400);
  }
});

// POST /:id/submit-review - Submit post for review
socialRouter.post('/:id/submit-review', async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const id = req.params.id as string;

    const post = await SocialService.submitForReview(id, orgId, req.user!.userId);
    return sendSuccess(res, post);
  } catch (err: any) {
    return sendError(res, 'SUBMIT_REVIEW_ERROR', err.message, 400);
  }
});

// DELETE /:id - Delete post
socialRouter.delete('/:id', requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'SOCIAL_MANAGER'), async (req: Request, res: Response) => {
  try {
    const orgId = req.user!.organizationId;
    const id = req.params.id as string;

    // Cancel any pending queue job
    await cancelSocialPublishJob(id).catch(() => {});

    await SocialRepository.delete(id, orgId);
    return sendSuccess(res, { deleted: true });
  } catch (err: any) {
    return sendError(res, 'DELETE_POST_ERROR', err.message, 400);
  }
});
