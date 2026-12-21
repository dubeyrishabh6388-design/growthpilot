import {
  SocialRepository,
  CreateSocialPostInput,
  UpdateSocialPostInput,
} from '../repositories/social.repository.js';
import { SocialMediaService } from './social-media.service.js';
import { prisma } from '../config/database.js';

export class SocialService {
  /**
   * Create a new draft or scheduled social post with platform rule validation.
   */
  public static async createPost(input: CreateSocialPostInput) {
    const { targets, content, mediaUrls = [] } = input;

    // Validate global content
    if (!content || content.trim().length === 0) {
      throw new Error('VALIDATION_ERROR: Post content cannot be empty');
    }

    // Validate platform-specific rules for each target
    if (targets && targets.length > 0) {
      for (const target of targets) {
        const textToValidate = target.customContent || content;
        const validation = SocialMediaService.validatePlatformRules({
          platform: target.platform,
          content: textToValidate,
          mediaUrls,
        });

        if (!validation.valid) {
          throw new Error(`VALIDATION_ERROR: [${target.platform}] ${validation.error}`);
        }
      }
    }

    return SocialRepository.create(input);
  }

  /**
   * Update an existing social post with OCC and validation.
   */
  public static async updatePost(input: UpdateSocialPostInput) {
    const { data, targets, organizationId, id } = input;

    // If content or targets are modified, validate rules
    if (data.content || targets) {
      const existing = await SocialRepository.findById(id, organizationId);
      if (!existing) {
        throw new Error('NOT_FOUND: Social post not found');
      }

      const activeContent = data.content !== undefined ? data.content : existing.content;
      const activeMedia = data.mediaUrls !== undefined ? data.mediaUrls : existing.mediaUrls;
      const activeTargets = targets !== undefined ? targets : existing.targets;

      for (const target of activeTargets) {
        const textToValidate = target.customContent || activeContent;
        const validation = SocialMediaService.validatePlatformRules({
          platform: target.platform,
          content: textToValidate,
          mediaUrls: activeMedia,
        });

        if (!validation.valid) {
          throw new Error(`VALIDATION_ERROR: [${target.platform}] ${validation.error}`);
        }
      }
    }

    return SocialRepository.update(input);
  }

  /**
   * Submit draft social post for review in the approval system.
   */
  public static async submitForReview(id: string, organizationId: string, userId: string) {
    const post = await SocialRepository.findById(id, organizationId);
    if (!post) {
      throw new Error('NOT_FOUND: Social post not found');
    }

    if (post.status !== 'DRAFT' && post.status !== 'CHANGES_REQUESTED') {
      throw new Error(`INVALID_STATE: Cannot submit post in '${post.status}' status for review.`);
    }

    // Create or update Approval entity
    await prisma.$transaction(async (tx) => {
      await tx.socialPost.update({
        where: { id },
        data: {
          status: 'IN_REVIEW',
          version: { increment: 1 },
          updatedAt: new Date(),
        },
      });

      // Find or create Approval entity
      const existingAppr = await tx.approval.findFirst({
        where: {
          entityType: 'SOCIAL_POST',
          entityId: id,
        },
      });

      if (existingAppr) {
        await tx.approval.update({
          where: { id: existingAppr.id },
          data: {
            status: 'PENDING',
            reviewerId: null,
            decisionAt: null,
            comment: null,
            version: { increment: 1 },
          },
        });
      } else {
        await tx.approval.create({
          data: {
            entityType: 'SOCIAL_POST',
            entityId: id,
            status: 'PENDING',
          },
        });
      }
    });

    return SocialRepository.findById(id, organizationId);
  }
}
