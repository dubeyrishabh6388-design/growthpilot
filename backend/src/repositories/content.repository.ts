import { prisma } from '../config/database.js';
import { scheduleContentPublishJob, cancelContentPublishJob } from '../queues/content.queue.js';

export interface ContentFindAllFilters {
  organizationId: string;
  websiteId?: string;
  brandId?: string;
  type?: string;
  status?: string;
  ownerId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface ContentCreateInput {
  organizationId: string;
  websiteId?: string;
  brandId?: string;
  campaignId?: string;
  type?: string;
  title: string;
  slug?: string;
  targetKeyword?: string;
  secondaryKeywords?: string[];
  seoTitle?: string;
  metaDescription?: string;
  featuredImageUrl?: string;
  brief?: any;
  bodyMarkdown?: string;
  ownerId?: string;
  scheduledFor?: Date;
  tagIds?: string[];
}

export interface ContentUpdateInput {
  title?: string;
  slug?: string;
  targetKeyword?: string;
  secondaryKeywords?: string[];
  seoTitle?: string;
  metaDescription?: string;
  featuredImageUrl?: string;
  brief?: any;
  bodyMarkdown?: string;
  websiteId?: string;
  brandId?: string;
  scheduledFor?: Date | null;
  changeSummary?: string;
  expectedVersion?: number;
}

export class ContentRepository {
  /**
   * Calculates word count from text.
   */
  static countWords(text: string): number {
    if (!text || text.trim().length === 0) return 0;
    return text.trim().split(/\s+/).filter(Boolean).length;
  }

  /**
   * List content items with rich filters and pagination.
   */
  static async findAll(filters: ContentFindAllFilters) {
    const {
      organizationId,
      websiteId,
      brandId,
      type,
      status,
      ownerId,
      search,
      page = 1,
      limit = 20,
    } = filters;

    const where: any = {
      organizationId,
      ...(websiteId ? { websiteId } : {}),
      ...(brandId ? { brandId } : {}),
      ...(type ? { type } : {}),
      ...(status ? { status } : {}),
      ...(ownerId ? { ownerId } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { targetKeyword: { contains: search, mode: 'insensitive' } },
              { bodyMarkdown: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.contentItem.count({ where }),
      prisma.contentItem.findMany({
        where,
        include: {
          website: { select: { id: true, domain: true, url: true } },
          brand: { select: { id: true, name: true } },
          owner: { select: { id: true, name: true, email: true, avatarUrl: true } },
          revisions: { orderBy: { version: 'desc' }, take: 1 },
          tagRelations: { include: { tag: true } },
          _count: { select: { comments: true, revisions: true } },
        },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      items: items.map((item) => ({
        ...item,
        tags: item.tagRelations.map((tr) => tr.tag),
        ownerName: item.owner?.name || 'Unassigned',
        commentsCount: item._count.comments,
        revisionsCount: item._count.revisions,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Find single content item by ID with full relations.
   */
  static async findById(id: string, organizationId: string): Promise<any> {
    const item = await prisma.contentItem.findFirst({
      where: { id, organizationId },
      include: {
        website: true,
        brand: true,
        owner: { select: { id: true, name: true, email: true, avatarUrl: true } },
        revisions: {
          orderBy: { version: 'desc' },
          include: { editor: { select: { id: true, name: true, email: true } } },
        },
        comments: {
          where: { parentId: null },
          orderBy: { createdAt: 'desc' },
          include: {
            author: { select: { id: true, name: true, email: true, avatarUrl: true } },
            resolvedBy: { select: { id: true, name: true } },
            replies: {
              orderBy: { createdAt: 'asc' },
              include: {
                author: { select: { id: true, name: true, email: true, avatarUrl: true } },
              },
            },
          },
        },
        approvals: {
          orderBy: { createdAt: 'desc' },
          include: {
            reviewer: { select: { id: true, name: true, email: true } },
            requestedBy: { select: { id: true, name: true, email: true } },
          },
        },
        assignments: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { id: true, name: true, email: true } },
            assignedBy: { select: { id: true, name: true } },
          },
        },
        tagRelations: { include: { tag: true } },
        activities: {
          orderBy: { createdAt: 'desc' },
          take: 25,
          include: {
            actor: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    if (!item) return null;

    return {
      ...item,
      tags: item.tagRelations.map((tr) => tr.tag),
      ownerName: item.owner?.name || 'Unassigned',
    };
  }

  /**
   * Create new content item with initial revision and activity record.
   */
  static async create(data: ContentCreateInput) {
    const body = data.bodyMarkdown || '';
    const wordCount = this.countWords(body);
    const readTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

    return prisma.$transaction(async (tx) => {
      const item = await tx.contentItem.create({
        data: {
          organizationId: data.organizationId,
          websiteId: data.websiteId,
          brandId: data.brandId,
          campaignId: data.campaignId,
          type: data.type || 'BLOG_POST',
          title: data.title,
          slug: data.slug || data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
          targetKeyword: data.targetKeyword,
          secondaryKeywords: data.secondaryKeywords || [],
          seoTitle: data.seoTitle || data.title,
          metaDescription: data.metaDescription,
          featuredImageUrl: data.featuredImageUrl,
          brief: data.brief || {},
          bodyMarkdown: body,
          status: 'DRAFT',
          version: 1,
          wordCount,
          readTimeMinutes,
          ownerId: data.ownerId,
          scheduledFor: data.scheduledFor,
        },
      });

      // Create initial revision with full snapshot
      await tx.contentRevision.create({
        data: {
          contentItemId: item.id,
          version: 1,
          titleSnapshot: data.title,
          bodySnapshot: body,
          seoTitleSnapshot: data.seoTitle || data.title,
          metaDescSnapshot: data.metaDescription,
          targetKeywordSnapshot: data.targetKeyword,
          secondaryKeywordsSnapshot: data.secondaryKeywords || [],
          slugSnapshot: item.slug,
          featuredImageSnapshot: data.featuredImageUrl,
          websiteIdSnapshot: data.websiteId,
          brandIdSnapshot: data.brandId,
          scheduledForSnapshot: data.scheduledFor,
          changeSummary: 'Initial draft created',
          wordCount,
          editorId: data.ownerId,
        },
      });

      // Backwards-compatible contentVersion
      await tx.contentVersion.create({
        data: {
          contentItemId: item.id,
          version: 1,
          contentSnapshot: body,
          editorId: data.ownerId,
        },
      });

      // Tags
      if (data.tagIds && data.tagIds.length > 0) {
        for (const tagId of data.tagIds) {
          await tx.contentTagRelation.create({
            data: { contentItemId: item.id, tagId },
          });
        }
      }

      // Activity Log
      await tx.contentActivityLog.create({
        data: {
          contentItemId: item.id,
          actorId: data.ownerId,
          action: 'CREATED',
          details: { title: data.title, type: item.type },
        },
      });

      return item;
    });
  }

  /**
   * Update content item and trigger revision snapshot if content changed.
   * Atomic Optimistic Concurrency Control (OCC) enforced at database level.
   */
  static async update(
    id: string,
    organizationId: string,
    data: ContentUpdateInput,
    userId: string
  ) {
    const result = await prisma.$transaction(async (tx) => {
      // 1. Read existing record inside transaction with strict organization tenant boundary
      const existing = await tx.contentItem.findFirst({
        where: { id, organizationId },
      });

      if (!existing) {
        throw new Error('CONTENT_NOT_FOUND: Content item not found');
      }

      // 2. Caller-supplied expectedVersion validation
      if (data.expectedVersion !== undefined && data.expectedVersion !== existing.version) {
        const err = new Error(
          `CONCURRENT_MODIFICATION: Content item was modified by another user or session. Current version is ${existing.version}, but expected ${data.expectedVersion}.`
        );
        (err as any).code = 'CONCURRENT_MODIFICATION';
        (err as any).currentVersion = existing.version;
        (err as any).expectedVersion = data.expectedVersion;
        throw err;
      }

      // 3. Conditional database version:
      // Even when client does not supply expectedVersion, use the version read inside the transaction
      // to guarantee zero read-then-unconditional-write race conditions.
      const conditionalVersion = data.expectedVersion !== undefined ? data.expectedVersion : existing.version;

      // 4. Check all 11 fields for snapshot trigger
      const titleChanged = data.title !== undefined && data.title !== existing.title;
      const bodyChanged = data.bodyMarkdown !== undefined && data.bodyMarkdown !== existing.bodyMarkdown;
      const seoTitleChanged = data.seoTitle !== undefined && data.seoTitle !== existing.seoTitle;
      const metaDescChanged = data.metaDescription !== undefined && data.metaDescription !== existing.metaDescription;
      const targetKeywordChanged = data.targetKeyword !== undefined && data.targetKeyword !== existing.targetKeyword;
      const slugChanged = data.slug !== undefined && data.slug !== existing.slug;
      const featuredImageChanged = data.featuredImageUrl !== undefined && data.featuredImageUrl !== existing.featuredImageUrl;
      const websiteIdChanged = data.websiteId !== undefined && data.websiteId !== existing.websiteId;
      const brandIdChanged = data.brandId !== undefined && data.brandId !== existing.brandId;
      const scheduledForChanged =
        data.scheduledFor !== undefined &&
        ((data.scheduledFor === null && existing.scheduledFor !== null) ||
          (data.scheduledFor !== null && existing.scheduledFor === null) ||
          (data.scheduledFor &&
            existing.scheduledFor &&
            new Date(data.scheduledFor).getTime() !== new Date(existing.scheduledFor).getTime()));
      const secondaryKeywordsChanged =
        data.secondaryKeywords !== undefined &&
        JSON.stringify(data.secondaryKeywords) !== JSON.stringify(existing.secondaryKeywords || []);

      const shouldSnapshot =
        titleChanged ||
        bodyChanged ||
        seoTitleChanged ||
        metaDescChanged ||
        targetKeywordChanged ||
        slugChanged ||
        featuredImageChanged ||
        websiteIdChanged ||
        brandIdChanged ||
        scheduledForChanged ||
        secondaryKeywordsChanged;

      const nextVersion = shouldSnapshot ? existing.version + 1 : existing.version;

      const newBody = data.bodyMarkdown !== undefined ? data.bodyMarkdown : existing.bodyMarkdown;
      const wordCount = this.countWords(newBody);
      const readTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

      // 5. ATOMIC conditional database update using updateMany
      // Matches id, organizationId, and database version atomically in SQL.
      const updateResult = await tx.contentItem.updateMany({
        where: {
          id: existing.id,
          organizationId,
          version: conditionalVersion,
        },
        data: {
          ...(data.title !== undefined ? { title: data.title } : {}),
          ...(data.slug !== undefined ? { slug: data.slug } : {}),
          ...(data.targetKeyword !== undefined ? { targetKeyword: data.targetKeyword } : {}),
          ...(data.secondaryKeywords !== undefined ? { secondaryKeywords: data.secondaryKeywords } : {}),
          ...(data.seoTitle !== undefined ? { seoTitle: data.seoTitle } : {}),
          ...(data.metaDescription !== undefined ? { metaDescription: data.metaDescription } : {}),
          ...(data.featuredImageUrl !== undefined ? { featuredImageUrl: data.featuredImageUrl } : {}),
          ...(data.brief !== undefined ? { brief: data.brief } : {}),
          ...(data.bodyMarkdown !== undefined ? { bodyMarkdown: data.bodyMarkdown } : {}),
          ...(data.websiteId !== undefined ? { websiteId: data.websiteId } : {}),
          ...(data.brandId !== undefined ? { brandId: data.brandId } : {}),
          ...(data.scheduledFor !== undefined ? { scheduledFor: data.scheduledFor } : {}),
          version: nextVersion,
          wordCount,
          readTimeMinutes,
        },
      });

      // 6. If conditional update affects zero rows, a concurrent update modified the record
      if (updateResult.count === 0) {
        const currentItem = await tx.contentItem.findFirst({
          where: { id: existing.id, organizationId },
          select: { version: true },
        });
        const currentVer = currentItem ? currentItem.version : existing.version;
        const err = new Error(
          `CONCURRENT_MODIFICATION: Content item was modified concurrently by another transaction. Current version is ${currentVer}, expected ${conditionalVersion}.`
        );
        (err as any).code = 'CONCURRENT_MODIFICATION';
        (err as any).currentVersion = currentVer;
        (err as any).expectedVersion = conditionalVersion;
        throw err;
      }

      // 7. Retrieve updated item within the same transaction to return full entity
      const updated = await tx.contentItem.findFirstOrThrow({
        where: { id: existing.id, organizationId },
      });

      // 8. Snapshot creation and activity logging inside the exact same transaction
      if (shouldSnapshot) {
        await tx.contentRevision.create({
          data: {
            contentItemId: existing.id,
            version: nextVersion,
            titleSnapshot: updated.title,
            bodySnapshot: updated.bodyMarkdown,
            seoTitleSnapshot: updated.seoTitle,
            metaDescSnapshot: updated.metaDescription,
            targetKeywordSnapshot: updated.targetKeyword,
            secondaryKeywordsSnapshot: updated.secondaryKeywords,
            slugSnapshot: updated.slug,
            featuredImageSnapshot: updated.featuredImageUrl,
            websiteIdSnapshot: updated.websiteId,
            brandIdSnapshot: updated.brandId,
            scheduledForSnapshot: updated.scheduledFor,
            changeSummary: data.changeSummary || 'Content updated',
            wordCount,
            editorId: userId,
          },
        });

        await tx.contentVersion.create({
          data: {
            contentItemId: existing.id,
            version: nextVersion,
            contentSnapshot: updated.bodyMarkdown,
            editorId: userId,
          },
        });
      }

      await tx.contentActivityLog.create({
        data: {
          contentItemId: existing.id,
          actorId: userId,
          action: 'UPDATED',
          details: {
            version: nextVersion,
            wordCount,
            changedFields: Object.keys(data).filter((k) => (data as any)[k] !== undefined),
          },
        },
      });

      return updated;
    });

    // Synchronize scheduled publishing queue if scheduledFor or status relevant
    if (data.scheduledFor !== undefined) {
      if (data.scheduledFor && (result.status === 'APPROVED' || result.status === 'SCHEDULED')) {
        await scheduleContentPublishJob(result.id, organizationId, new Date(data.scheduledFor), userId).catch(() => {});
      } else if (data.scheduledFor === null) {
        await cancelContentPublishJob(result.id).catch(() => {});
      }
    }

    return result;
  }

  /**
   * Archive content item.
   */
  static async archive(id: string, organizationId: string, userId: string) {
    const item = await prisma.contentItem.findFirst({
      where: { id, organizationId },
    });

    if (!item) {
      throw new Error('CONTENT_NOT_FOUND: Content item not found');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.contentItem.update({
        where: { id: item.id },
        data: { status: 'ARCHIVED' },
      });

      await tx.contentActivityLog.create({
        data: {
          contentItemId: item.id,
          actorId: userId,
          action: 'ARCHIVED',
          details: { previousStatus: item.status },
        },
      });

      return res;
    });

    // Cancel scheduled publishing job if active
    await cancelContentPublishJob(item.id).catch(() => {});

    return updated;
  }

  /**
   * Retrieve version revisions for an item.
   */
  static async getRevisions(contentItemId: string, organizationId: string) {
    const item = await prisma.contentItem.findFirst({
      where: { id: contentItemId, organizationId },
    });
    if (!item) throw new Error('CONTENT_NOT_FOUND');

    return prisma.contentRevision.findMany({
      where: { contentItemId },
      orderBy: { version: 'desc' },
      include: {
        editor: { select: { id: true, name: true, email: true } },
      },
    });
  }

  /**
   * Retrieve comments for an item.
   */
  static async getComments(contentItemId: string, organizationId: string) {
    const item = await prisma.contentItem.findFirst({
      where: { id: contentItemId, organizationId },
    });
    if (!item) throw new Error('CONTENT_NOT_FOUND');

    return prisma.contentComment.findMany({
      where: { contentItemId, parentId: null },
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { id: true, name: true, email: true, avatarUrl: true } },
        resolvedBy: { select: { id: true, name: true } },
        replies: {
          orderBy: { createdAt: 'asc' },
          include: {
            author: { select: { id: true, name: true, email: true, avatarUrl: true } },
          },
        },
      },
    });
  }

  /**
   * Add comment or review feedback.
   */
  static async addComment(
    contentItemId: string,
    organizationId: string,
    authorId: string,
    content: string,
    parentId?: string,
    revisionNumber?: number
  ) {
    const item = await prisma.contentItem.findFirst({
      where: { id: contentItemId, organizationId },
    });
    if (!item) throw new Error('CONTENT_NOT_FOUND');

    return prisma.$transaction(async (tx) => {
      const comment = await tx.contentComment.create({
        data: {
          contentItemId,
          authorId,
          content,
          parentId,
          revisionNumber: revisionNumber || item.version,
        },
        include: {
          author: { select: { id: true, name: true, email: true, avatarUrl: true } },
        },
      });

      await tx.contentActivityLog.create({
        data: {
          contentItemId,
          actorId: authorId,
          action: 'COMMENTED',
          details: { commentId: comment.id, isReply: Boolean(parentId) },
        },
      });

      return comment;
    });
  }

  /**
   * Resolve feedback comment thread.
   */
  static async resolveComment(commentId: string, organizationId: string, userId: string) {
    const comment = await prisma.contentComment.findFirst({
      where: { id: commentId, contentItem: { organizationId } },
    });

    if (!comment) throw new Error('COMMENT_NOT_FOUND');

    return prisma.contentComment.update({
      where: { id: comment.id },
      data: {
        isResolved: true,
        resolvedById: userId,
        resolvedAt: new Date(),
      },
    });
  }

  /**
   * Retrieve scheduled content items for Calendar views.
   */
  static async getCalendar(
    organizationId: string,
    startDate?: Date,
    endDate?: Date,
    websiteId?: string,
    brandId?: string
  ) {
    const where: any = {
      organizationId,
      scheduledFor: {
        not: null,
        ...(startDate ? { gte: startDate } : {}),
        ...(endDate ? { lte: endDate } : {}),
      },
      ...(websiteId ? { websiteId } : {}),
      ...(brandId ? { brandId } : {}),
    };

    return prisma.contentItem.findMany({
      where,
      select: {
        id: true,
        title: true,
        slug: true,
        type: true,
        status: true,
        targetKeyword: true,
        wordCount: true,
        scheduledFor: true,
        website: { select: { id: true, domain: true } },
        brand: { select: { id: true, name: true } },
        owner: { select: { id: true, name: true } },
      },
      orderBy: { scheduledFor: 'asc' },
    });
  }

  /**
   * Reschedule content item date.
   */
  static async reschedule(
    id: string,
    organizationId: string,
    scheduledFor: Date | null,
    userId: string
  ) {
    const item = await prisma.contentItem.findFirst({
      where: { id, organizationId },
    });

    if (!item) throw new Error('CONTENT_NOT_FOUND');

    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.contentItem.update({
        where: { id: item.id },
        data: { scheduledFor },
      });

      await tx.contentActivityLog.create({
        data: {
          contentItemId: item.id,
          actorId: userId,
          action: 'SCHEDULED',
          details: { previousDate: item.scheduledFor, newDate: scheduledFor },
        },
      });

      return res;
    });

    // Synchronize BullMQ job
    if (scheduledFor && (item.status === 'APPROVED' || item.status === 'SCHEDULED')) {
      await scheduleContentPublishJob(item.id, organizationId, new Date(scheduledFor), userId).catch(() => {});
    } else if (!scheduledFor) {
      await cancelContentPublishJob(item.id).catch(() => {});
    }

    return updated;
  }

  // ============================================================================
  // CONTENT ASSIGNMENTS
  // ============================================================================

  /**
   * Create an assignment for a content item
   */
  static async createAssignment(
    contentItemId: string,
    organizationId: string,
    assignedById: string,
    data: { userId: string; role?: string; dueDate?: Date }
  ) {
    const item = await prisma.contentItem.findFirst({
      where: { id: contentItemId, organizationId },
    });
    if (!item) throw new Error('CONTENT_NOT_FOUND: Content item not found');

    const targetUser = await prisma.user.findFirst({
      where: {
        id: data.userId,
        memberships: { some: { organizationId } },
      },
    });
    if (!targetUser) throw new Error('USER_NOT_FOUND: User does not belong to this organization');

    return prisma.$transaction(async (tx) => {
      const assignment = await tx.contentAssignment.create({
        data: {
          contentItemId,
          userId: data.userId,
          assignedById,
          role: data.role || 'WRITER',
          dueDate: data.dueDate,
          status: 'PENDING',
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
          assignedBy: { select: { id: true, name: true } },
        },
      });

      await tx.contentActivityLog.create({
        data: {
          contentItemId,
          actorId: assignedById,
          action: 'ASSIGNED',
          details: { assignedTo: targetUser.name, role: assignment.role },
        },
      });

      return assignment;
    });
  }

  /**
   * List assignments for a content item
   */
  static async listAssignments(contentItemId: string, organizationId: string) {
    const item = await prisma.contentItem.findFirst({
      where: { id: contentItemId, organizationId },
    });
    if (!item) throw new Error('CONTENT_NOT_FOUND: Content item not found');

    return prisma.contentAssignment.findMany({
      where: { contentItemId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        assignedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Delete an assignment
   */
  static async deleteAssignment(assignmentId: string, organizationId: string, userId: string) {
    const assignment = await prisma.contentAssignment.findFirst({
      where: {
        id: assignmentId,
        contentItem: { organizationId },
      },
      include: { contentItem: true, user: true },
    });

    if (!assignment) throw new Error('ASSIGNMENT_NOT_FOUND: Assignment not found');

    return prisma.$transaction(async (tx) => {
      await tx.contentAssignment.delete({
        where: { id: assignmentId },
      });

      await tx.contentActivityLog.create({
        data: {
          contentItemId: assignment.contentItemId,
          actorId: userId,
          action: 'UNASSIGNED',
          details: { unassignedUser: assignment.user.name, role: assignment.role },
        },
      });

      return { success: true, message: 'Assignment removed' };
    });
  }

  /**
   * List user's assignments across the organization
   */
  static async listUserAssignments(userId: string, organizationId: string) {
    return prisma.contentAssignment.findMany({
      where: {
        userId,
        contentItem: { organizationId },
      },
      include: {
        contentItem: {
          select: {
            id: true,
            title: true,
            slug: true,
            type: true,
            status: true,
            scheduledFor: true,
            website: { select: { id: true, domain: true } },
          },
        },
        assignedBy: { select: { id: true, name: true } },
      },
      orderBy: { dueDate: 'asc' },
    });
  }

  // ============================================================================
  // CONTENT TAGS
  // ============================================================================

  /**
   * Create a content tag
   */
  static async createTag(organizationId: string, name: string, colorHex?: string) {
    return prisma.contentTag.create({
      data: {
        organizationId,
        name: name.trim(),
        colorHex: colorHex || '#6366F1',
      },
    });
  }

  /**
   * List tags for organization
   */
  static async listTags(organizationId: string) {
    return prisma.contentTag.findMany({
      where: { organizationId },
      include: {
        _count: { select: { items: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Update a content tag
   */
  static async updateTag(tagId: string, organizationId: string, data: { name?: string; colorHex?: string }) {
    const tag = await prisma.contentTag.findFirst({
      where: { id: tagId, organizationId },
    });
    if (!tag) throw new Error('TAG_NOT_FOUND: Tag not found');

    return prisma.contentTag.update({
      where: { id: tagId },
      data: {
        ...(data.name ? { name: data.name.trim() } : {}),
        ...(data.colorHex ? { colorHex: data.colorHex } : {}),
      },
    });
  }

  /**
   * Delete a content tag
   */
  static async deleteTag(tagId: string, organizationId: string) {
    const tag = await prisma.contentTag.findFirst({
      where: { id: tagId, organizationId },
    });
    if (!tag) throw new Error('TAG_NOT_FOUND: Tag not found');

    return prisma.contentTag.delete({
      where: { id: tagId },
    });
  }

  /**
   * Attach tag to content item
   */
  static async attachTag(contentItemId: string, tagId: string, organizationId: string) {
    const item = await prisma.contentItem.findFirst({
      where: { id: contentItemId, organizationId },
    });
    if (!item) throw new Error('CONTENT_NOT_FOUND: Content item not found');

    const tag = await prisma.contentTag.findFirst({
      where: { id: tagId, organizationId },
    });
    if (!tag) throw new Error('TAG_NOT_FOUND: Tag not found');

    return prisma.contentTagRelation.upsert({
      where: {
        contentItemId_tagId: { contentItemId, tagId },
      },
      create: { contentItemId, tagId },
      update: {},
      include: { tag: true },
    });
  }

  /**
   * Detach tag from content item
   */
  static async detachTag(contentItemId: string, tagId: string, organizationId: string) {
    const item = await prisma.contentItem.findFirst({
      where: { id: contentItemId, organizationId },
    });
    if (!item) throw new Error('CONTENT_NOT_FOUND: Content item not found');

    return prisma.contentTagRelation.deleteMany({
      where: { contentItemId, tagId },
    });
  }

  /**
   * Content Studio overview dashboard metrics.
   */
  static async getDashboardMetrics(organizationId: string) {
    const now = new Date();
    const [
      totalCount,
      draftCount,
      inReviewCount,
      changesRequestedCount,
      approvedCount,
      publishedCount,
      scheduledUpcomingCount,
      recentItems,
      reviewQueue,
    ] = await Promise.all([
      prisma.contentItem.count({ where: { organizationId } }),
      prisma.contentItem.count({ where: { organizationId, status: 'DRAFT' } }),
      prisma.contentItem.count({ where: { organizationId, status: 'IN_REVIEW' } }),
      prisma.contentItem.count({ where: { organizationId, status: 'CHANGES_REQUESTED' } }),
      prisma.contentItem.count({ where: { organizationId, status: 'APPROVED' } }),
      prisma.contentItem.count({ where: { organizationId, status: 'PUBLISHED' } }),
      prisma.contentItem.count({
        where: { organizationId, scheduledFor: { gte: now } },
      }),
      prisma.contentItem.findMany({
        where: { organizationId },
        orderBy: { updatedAt: 'desc' },
        take: 5,
        include: {
          website: { select: { domain: true } },
          owner: { select: { name: true } },
        },
      }),
      prisma.contentItem.findMany({
        where: { organizationId, status: 'IN_REVIEW' },
        orderBy: { updatedAt: 'asc' },
        take: 5,
        include: {
          website: { select: { domain: true } },
          owner: { select: { name: true, email: true } },
          approvals: { where: { status: 'PENDING' }, take: 1 },
        },
      }),
    ]);

    return {
      total: totalCount,
      byStatus: {
        DRAFT: draftCount,
        IN_REVIEW: inReviewCount,
        CHANGES_REQUESTED: changesRequestedCount,
        APPROVED: approvedCount,
        PUBLISHED: publishedCount,
        SCHEDULED: scheduledUpcomingCount,
      },
      metrics: {
        totalCount,
        draftCount,
        inReviewCount,
        changesRequestedCount,
        approvedCount,
        publishedCount,
        scheduledUpcomingCount,
      },
      recentItems,
      reviewQueue,
      recentActivities: recentItems,
    };
  }

  /**
   * Backwards compatible getApprovals
   */
  static async getApprovals(entityType?: string) {
    return prisma.approval.findMany({
      where: {
        ...(entityType ? { entityType } : {}),
      },
      include: {
        reviewer: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Backwards compatible updateStatus
   */
  static async updateStatus(id: string, organizationId: string, status: string) {
    return prisma.contentItem.updateMany({
      where: { id, organizationId },
      data: { status },
    });
  }

  /**
   * Backwards compatible recordDecision
   */
  static async recordDecision(id: string, status: string, reviewerId: string, comment?: string) {
    return prisma.approval.update({
      where: { id },
      data: {
        status,
        reviewerId,
        comment,
        decisionAt: new Date(),
      },
    });
  }
}
