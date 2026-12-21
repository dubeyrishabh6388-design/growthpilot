import { prisma } from '../config/database.js';
import crypto from 'crypto';

export interface CreateSocialPostInput {
  organizationId: string;
  brandId?: string;
  campaignId?: string;
  authorId: string;
  content: string;
  mediaUrls?: string[];
  scheduledAt?: Date;
  status?: string;
  targets: Array<{
    accountId: string;
    platform: string;
    customContent?: string;
  }>;
}

export interface UpdateSocialPostInput {
  id: string;
  organizationId: string;
  expectedVersion?: number;
  data: {
    brandId?: string | null;
    campaignId?: string | null;
    content?: string;
    mediaUrls?: string[];
    scheduledAt?: Date | null;
    status?: string;
  };
  targets?: Array<{
    accountId: string;
    platform: string;
    customContent?: string;
  }>;
}

export class SocialRepository {
  /**
   * Create a new social post with atomic target creation and idempotency key generation.
   */
  public static async create(input: CreateSocialPostInput) {
    const {
      organizationId,
      brandId,
      campaignId,
      authorId,
      content,
      mediaUrls = [],
      scheduledAt,
      status = 'DRAFT',
      targets,
    } = input;

    // Validate that all targeted accounts belong to the organization
    if (targets && targets.length > 0) {
      const accountIds = targets.map((t) => t.accountId);
      const accounts = await prisma.socialAccount.findMany({
        where: { id: { in: accountIds }, organizationId },
        select: { id: true },
      });

      if (accounts.length !== accountIds.length) {
        throw new Error('INVALID_TARGET_ACCOUNT: One or more target accounts do not belong to this organization.');
      }
    }

    return prisma.$transaction(async (tx) => {
      const post = await tx.socialPost.create({
        data: {
          organizationId,
          brandId: brandId || null,
          campaignId: campaignId || null,
          authorId,
          ownerId: authorId,
          content,
          mediaUrls,
          scheduledAt: scheduledAt || null,
          status,
          version: 1,
        },
      });

      if (targets && targets.length > 0) {
        for (const t of targets) {
          const idempotencyKey = `tgt_${post.id}_${t.accountId}_${crypto.randomBytes(6).toString('hex')}`;
          await tx.socialPostTarget.create({
            data: {
              postId: post.id,
              socialAccountId: t.accountId,
              platform: t.platform.toUpperCase(),
              customContent: t.customContent || null,
              status: 'SCHEDULED',
              idempotencyKey,
            },
          });
        }
      }

      return tx.socialPost.findUnique({
        where: { id: post.id },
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
                  status: true,
                },
              },
            },
          },
          brand: { select: { id: true, name: true } },
          author: { select: { id: true, name: true, email: true } },
        },
      });
    });
  }

  /**
   * Find social post by ID with strict tenant scoping.
   */
  public static async findById(id: string, organizationId: string) {
    return prisma.socialPost.findFirst({
      where: { id, organizationId },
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
                status: true,
              },
            },
            metrics: {
              orderBy: { syncedAt: 'desc' },
              take: 1,
            },
          },
        },
        brand: { select: { id: true, name: true } },
        author: { select: { id: true, name: true, email: true } },
      },
    });
  }

  /**
   * Atomically updates a social post with Optimistic Concurrency Control (OCC).
   */
  public static async update(input: UpdateSocialPostInput) {
    const { id, organizationId, expectedVersion, data, targets } = input;

    return prisma.$transaction(async (tx) => {
      // 1. Fetch current record
      const current = await tx.socialPost.findFirst({
        where: { id, organizationId },
      });

      if (!current) {
        throw new Error('NOT_FOUND: Social post not found in organization');
      }

      // 2. Perform atomic conditional update matching version
      const whereClause: any = { id, organizationId };
      if (typeof expectedVersion === 'number') {
        whereClause.version = expectedVersion;
      }

      const updateResult = await tx.socialPost.updateMany({
        where: whereClause,
        data: {
          ...data,
          version: { increment: 1 },
          updatedAt: new Date(),
        },
      });

      if (updateResult.count === 0) {
        throw new Error(
          `CONCURRENT_MODIFICATION: Social post was modified by another user or session. Current version is ${current.version}, expected ${expectedVersion}.`
        );
      }

      // 3. Update targets if provided
      if (targets) {
        // Validate accounts
        const accountIds = targets.map((t) => t.accountId);
        const accounts = await tx.socialAccount.findMany({
          where: { id: { in: accountIds }, organizationId },
          select: { id: true },
        });

        if (accounts.length !== accountIds.length) {
          throw new Error('INVALID_TARGET_ACCOUNT: Target account does not belong to organization');
        }

        // Delete existing non-published targets
        await tx.socialPostTarget.deleteMany({
          where: {
            postId: id,
            status: { not: 'PUBLISHED' },
          },
        });

        // Insert new targets
        for (const t of targets) {
          const idempotencyKey = `tgt_${id}_${t.accountId}_${crypto.randomBytes(6).toString('hex')}`;
          await tx.socialPostTarget.create({
            data: {
              postId: id,
              socialAccountId: t.accountId,
              platform: t.platform.toUpperCase(),
              customContent: t.customContent || null,
              status: 'SCHEDULED',
              idempotencyKey,
            },
          });
        }
      }

      return tx.socialPost.findUnique({
        where: { id },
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
                  status: true,
                },
              },
            },
          },
          brand: { select: { id: true, name: true } },
          author: { select: { id: true, name: true, email: true } },
        },
      });
    });
  }

  /**
   * List social posts with multi-tenant filtering, search and pagination.
   */
  public static async list(params: {
    organizationId: string;
    brandId?: string;
    platform?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const {
      organizationId,
      brandId,
      platform,
      status,
      search,
      page = 1,
      limit = 20,
    } = params;

    const where: any = { organizationId };

    if (brandId) where.brandId = brandId;
    if (status) where.status = status;
    if (search) {
      where.content = { contains: search, mode: 'insensitive' };
    }
    if (platform) {
      where.targets = {
        some: { platform: platform.toUpperCase() },
      };
    }

    const skip = (page - 1) * limit;

    const [total, posts] = await Promise.all([
      prisma.socialPost.count({ where }),
      prisma.socialPost.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ scheduledAt: 'desc' }, { createdAt: 'desc' }],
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
                  status: true,
                },
              },
            },
          },
          brand: { select: { id: true, name: true } },
          author: { select: { id: true, name: true } },
        },
      }),
    ]);

    return {
      posts,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Delete a social post by ID with organization isolation.
   */
  public static async delete(id: string, organizationId: string): Promise<boolean> {
    const post = await prisma.socialPost.findFirst({
      where: { id, organizationId },
    });

    if (!post) {
      throw new Error('NOT_FOUND: Social post not found');
    }

    await prisma.socialPost.delete({
      where: { id },
    });

    return true;
  }
}
