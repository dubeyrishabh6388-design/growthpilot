import { prisma } from '../../config/database.js';
import { AuditRepository } from '../../repositories/audit.repository.js';
import { scheduleContentPublishJob } from '../../queues/content.queue.js';

export type ContentStatus =
  | 'DRAFT'
  | 'IN_REVIEW'
  | 'CHANGES_REQUESTED'
  | 'APPROVED'
  | 'SCHEDULED'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'ARCHIVED';

export interface WorkflowTransitionResult {
  success: boolean;
  status: ContentStatus;
  message: string;
  item?: any;
  approval?: any;
  activity?: any;
}

/**
 * Finite State Machine enforcing content lifecycle transitions,
 * anti-self-approval checks, and audit logging.
 */
export class WorkflowEngine {
  /**
   * Validates if a state transition is allowed in the state machine.
   */
  static isValidTransition(currentStatus: ContentStatus, nextStatus: ContentStatus): boolean {
    const validTransitions: Record<ContentStatus, ContentStatus[]> = {
      DRAFT: ['IN_REVIEW', 'ARCHIVED'],
      IN_REVIEW: ['CHANGES_REQUESTED', 'APPROVED', 'REJECTED', 'ARCHIVED'],
      CHANGES_REQUESTED: ['IN_REVIEW', 'DRAFT', 'ARCHIVED'],
      APPROVED: ['SCHEDULED', 'PUBLISHED', 'ARCHIVED', 'CHANGES_REQUESTED'],
      SCHEDULED: ['PUBLISHED', 'APPROVED', 'ARCHIVED'],
      PUBLISHED: ['ARCHIVED'],
      REJECTED: ['DRAFT', 'ARCHIVED'],
      ARCHIVED: ['DRAFT'],
    };

    return validTransitions[currentStatus]?.includes(nextStatus) ?? false;
  }

  /**
   * Submit draft or revised content for editorial review.
   */
  static async submitForReview(
    contentItemId: string,
    organizationId: string,
    actorId: string
  ): Promise<WorkflowTransitionResult> {
    const item = await prisma.contentItem.findFirst({
      where: { id: contentItemId, organizationId },
    });

    if (!item) {
      throw new Error('CONTENT_NOT_FOUND: Content item does not exist');
    }

    const currentStatus = item.status as ContentStatus;
    if (currentStatus !== 'DRAFT' && currentStatus !== 'CHANGES_REQUESTED') {
      throw new Error(
        `INVALID_TRANSITION: Cannot submit content in '${currentStatus}' status. Must be in DRAFT or CHANGES_REQUESTED.`
      );
    }

    return prisma.$transaction(async (tx) => {
      // 1. Update item status to IN_REVIEW
      const updated = await tx.contentItem.update({
        where: { id: item.id },
        data: { status: 'IN_REVIEW' },
      });

      // 2. Create ContentApproval record
      const approval = await tx.contentApproval.create({
        data: {
          contentItemId: item.id,
          requestedById: actorId,
          status: 'PENDING',
          version: item.version,
        },
      });

      // 3. Log workflow activity
      const activity = await tx.contentActivityLog.create({
        data: {
          contentItemId: item.id,
          actorId,
          action: 'SUBMITTED_FOR_REVIEW',
          details: {
            previousStatus: currentStatus,
            newStatus: 'IN_REVIEW',
            version: item.version,
            approvalId: approval.id,
          },
        },
      });

      // 4. Central Audit log
      await AuditRepository.log({
        organizationId,
        actorId,
        action: 'CONTENT_SUBMITTED_FOR_REVIEW',
        entityType: 'CONTENT_ITEM',
        entityId: item.id,
        metadata: { version: item.version, title: item.title },
      });

      return {
        success: true,
        status: 'IN_REVIEW',
        message: 'Content successfully submitted for editorial review.',
        approval,
        activity,
      };
    });
  }

  /**
   * Request changes on submitted content. Requires non-empty feedback.
   */
  static async requestChanges(
    contentItemId: string,
    organizationId: string,
    reviewerId: string,
    feedback: string
  ): Promise<WorkflowTransitionResult> {
    if (!feedback || feedback.trim().length === 0) {
      throw new Error('FEEDBACK_REQUIRED: Change requests must include actionable reviewer feedback.');
    }

    const item = await prisma.contentItem.findFirst({
      where: { id: contentItemId, organizationId },
    });

    if (!item) {
      throw new Error('CONTENT_NOT_FOUND: Content item does not exist');
    }

    if (item.status !== 'IN_REVIEW') {
      throw new Error(`INVALID_TRANSITION: Cannot request changes on content in '${item.status}' status. Must be IN_REVIEW.`);
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.contentItem.update({
        where: { id: item.id },
        data: { status: 'CHANGES_REQUESTED' },
      });

      // Find pending approval
      const pendingApproval = await tx.contentApproval.findFirst({
        where: { contentItemId: item.id, status: 'PENDING' },
        orderBy: { createdAt: 'desc' },
      });

      let approval;
      if (pendingApproval) {
        approval = await tx.contentApproval.update({
          where: { id: pendingApproval.id },
          data: {
            status: 'CHANGES_REQUESTED',
            decision: 'CHANGES_REQUESTED',
            reviewerId,
            feedback,
            decisionAt: new Date(),
          },
        });
      } else {
        approval = await tx.contentApproval.create({
          data: {
            contentItemId: item.id,
            reviewerId,
            status: 'CHANGES_REQUESTED',
            decision: 'CHANGES_REQUESTED',
            feedback,
            version: item.version,
            decisionAt: new Date(),
          },
        });
      }

      // Add feedback comment automatically
      await tx.contentComment.create({
        data: {
          contentItemId: item.id,
          authorId: reviewerId,
          content: `[Changes Requested]: ${feedback}`,
          revisionNumber: item.version,
        },
      });

      // Log activity
      const activity = await tx.contentActivityLog.create({
        data: {
          contentItemId: item.id,
          actorId: reviewerId,
          action: 'CHANGES_REQUESTED',
          details: { feedback, previousStatus: 'IN_REVIEW', newStatus: 'CHANGES_REQUESTED' },
        },
      });

      await AuditRepository.log({
        organizationId,
        actorId: reviewerId,
        action: 'CONTENT_CHANGES_REQUESTED',
        entityType: 'CONTENT_ITEM',
        entityId: item.id,
        metadata: { feedback },
      });

      return {
        success: true,
        status: 'CHANGES_REQUESTED',
        message: 'Content returned to author with requested revisions.',
        approval,
        activity,
      };
    });
  }

  /**
   * Approve content for publication. Strictly enforces anti-self-approval rule.
   */
  static async approve(
    contentItemId: string,
    organizationId: string,
    reviewerId: string,
    reviewerRole: string,
    feedback?: string
  ): Promise<WorkflowTransitionResult> {
    const item = await prisma.contentItem.findFirst({
      where: { id: contentItemId, organizationId },
    });

    if (!item) {
      throw new Error('CONTENT_NOT_FOUND: Content item does not exist');
    }

    if (item.status !== 'IN_REVIEW') {
      throw new Error(`INVALID_TRANSITION: Cannot approve content in '${item.status}' status. Must be IN_REVIEW.`);
    }

    // Anti-Self-Approval Enforcement:
    // Authors cannot approve their own drafts unless they hold ORG_ADMIN or PLATFORM_OWNER role.
    if (item.ownerId === reviewerId && reviewerRole !== 'ORG_ADMIN' && reviewerRole !== 'PLATFORM_OWNER') {
      throw new Error('FORBIDDEN_SELF_APPROVAL: Authors are not permitted to approve their own content.');
    }

    const isScheduled = Boolean(item.scheduledFor && new Date(item.scheduledFor) > new Date());
    const nextStatus: ContentStatus = isScheduled ? 'SCHEDULED' : 'APPROVED';

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.contentItem.update({
        where: { id: item.id },
        data: { status: nextStatus },
      });

      const pendingApproval = await tx.contentApproval.findFirst({
        where: { contentItemId: item.id, status: 'PENDING' },
        orderBy: { createdAt: 'desc' },
      });

      let approval;
      if (pendingApproval) {
        approval = await tx.contentApproval.update({
          where: { id: pendingApproval.id },
          data: {
            status: 'APPROVED',
            decision: 'APPROVED',
            reviewerId,
            feedback: feedback || (isScheduled ? 'Approved and queued for scheduled publishing.' : 'Approved for publication.'),
            decisionAt: new Date(),
          },
        });
      } else {
        approval = await tx.contentApproval.create({
          data: {
            contentItemId: item.id,
            reviewerId,
            status: 'APPROVED',
            decision: 'APPROVED',
            feedback: feedback || (isScheduled ? 'Approved and queued for scheduled publishing.' : 'Approved for publication.'),
            version: item.version,
            decisionAt: new Date(),
          },
        });
      }

      const activity = await tx.contentActivityLog.create({
        data: {
          contentItemId: item.id,
          actorId: reviewerId,
          action: isScheduled ? 'SCHEDULED' : 'APPROVED',
          details: {
            previousStatus: 'IN_REVIEW',
            newStatus: nextStatus,
            scheduledFor: item.scheduledFor,
            feedback,
          },
        },
      });

      await AuditRepository.log({
        organizationId,
        actorId: reviewerId,
        action: isScheduled ? 'CONTENT_SCHEDULED' : 'CONTENT_APPROVED',
        entityType: 'CONTENT_ITEM',
        entityId: item.id,
        metadata: { version: item.version, scheduledFor: item.scheduledFor },
      });

      return {
        success: true,
        status: nextStatus,
        message: isScheduled ? 'Content approved and scheduled for publishing.' : 'Content approved successfully.',
        approval,
        activity,
      };
    });

    if (isScheduled && item.scheduledFor) {
      await scheduleContentPublishJob(item.id, organizationId, new Date(item.scheduledFor), reviewerId).catch(() => {});
    }

    return result;
  }

  /**
   * Reject content. Requires non-empty feedback.
   */
  static async reject(
    contentItemId: string,
    organizationId: string,
    reviewerId: string,
    feedback: string
  ): Promise<WorkflowTransitionResult> {
    if (!feedback || feedback.trim().length === 0) {
      throw new Error('FEEDBACK_REQUIRED: Rejections must include detailed reasons in feedback.');
    }

    const item = await prisma.contentItem.findFirst({
      where: { id: contentItemId, organizationId },
    });

    if (!item) {
      throw new Error('CONTENT_NOT_FOUND: Content item does not exist');
    }

    if (item.status !== 'IN_REVIEW') {
      throw new Error(`INVALID_TRANSITION: Cannot reject content in '${item.status}' status. Must be IN_REVIEW.`);
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.contentItem.update({
        where: { id: item.id },
        data: { status: 'REJECTED' },
      });

      const pendingApproval = await tx.contentApproval.findFirst({
        where: { contentItemId: item.id, status: 'PENDING' },
        orderBy: { createdAt: 'desc' },
      });

      let approval;
      if (pendingApproval) {
        approval = await tx.contentApproval.update({
          where: { id: pendingApproval.id },
          data: {
            status: 'REJECTED',
            decision: 'REJECTED',
            reviewerId,
            feedback,
            decisionAt: new Date(),
          },
        });
      } else {
        approval = await tx.contentApproval.create({
          data: {
            contentItemId: item.id,
            reviewerId,
            status: 'REJECTED',
            decision: 'REJECTED',
            feedback,
            version: item.version,
            decisionAt: new Date(),
          },
        });
      }

      await tx.contentComment.create({
        data: {
          contentItemId: item.id,
          authorId: reviewerId,
          content: `[Rejected]: ${feedback}`,
          revisionNumber: item.version,
        },
      });

      const activity = await tx.contentActivityLog.create({
        data: {
          contentItemId: item.id,
          actorId: reviewerId,
          action: 'REJECTED',
          details: { feedback, previousStatus: 'IN_REVIEW', newStatus: 'REJECTED' },
        },
      });

      await AuditRepository.log({
        organizationId,
        actorId: reviewerId,
        action: 'CONTENT_REJECTED',
        entityType: 'CONTENT_ITEM',
        entityId: item.id,
        metadata: { feedback },
      });

      return {
        success: true,
        status: 'REJECTED',
        message: 'Content rejected.',
        approval,
        activity,
      };
    });
  }

  /**
   * Mark approved or scheduled content as published.
   * Resolves actor safely to prevent foreign key violations on automated/worker runs.
   */
  static async publish(
    contentItemId: string,
    organizationId: string,
    actorId?: string | null,
    publishedUrl?: string
  ): Promise<WorkflowTransitionResult> {
    const item = await prisma.contentItem.findFirst({
      where: { id: contentItemId, organizationId },
    });

    if (!item) {
      throw new Error('CONTENT_NOT_FOUND: Content item does not exist');
    }

    if (item.status !== 'APPROVED' && item.status !== 'SCHEDULED') {
      throw new Error(`INVALID_TRANSITION: Cannot publish content in '${item.status}' status. Content must be APPROVED.`);
    }

    // Safely verify if actorId is a valid user in this organization
    let resolvedActorId: string | null = null;
    if (actorId) {
      const user = await prisma.user.findFirst({
        where: { id: actorId, memberships: { some: { organizationId } } },
        select: { id: true },
      });
      if (user) {
        resolvedActorId = user.id;
      }
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.contentItem.update({
        where: { id: item.id },
        data: {
          status: 'PUBLISHED',
          publishedAt: new Date(),
          publishedUrl: publishedUrl || item.publishedUrl || `https://example.com/blog/${item.slug || item.id}`,
        },
      });

      const activity = await tx.contentActivityLog.create({
        data: {
          contentItemId: item.id,
          actorId: resolvedActorId,
          action: 'PUBLISHED',
          details: {
            publishedUrl: updated.publishedUrl,
            previousStatus: item.status,
            newStatus: 'PUBLISHED',
            triggerType: resolvedActorId ? 'USER' : 'SYSTEM_SCHEDULED_WORKER',
            isAutomated: !resolvedActorId || resolvedActorId !== actorId,
          },
        },
      });

      await AuditRepository.log({
        organizationId,
        actorId: resolvedActorId || undefined,
        action: 'CONTENT_PUBLISHED',
        entityType: 'CONTENT_ITEM',
        entityId: item.id,
        metadata: {
          publishedUrl: updated.publishedUrl,
          triggerType: resolvedActorId ? 'USER' : 'SYSTEM_SCHEDULED_WORKER',
          isAutomated: !resolvedActorId,
        },
      });

      return {
        success: true,
        status: 'PUBLISHED',
        message: 'Content marked as published.',
        item: updated,
        activity,
      };
    });
  }
}
