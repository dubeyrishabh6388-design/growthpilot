import { Worker, Job } from 'bullmq';
import {
  CONTENT_PUBLISH_QUEUE_NAME,
  ContentPublishJobPayload,
  ContentPublishJobResult,
} from '../queues/content.queue.js';
import { createWorkerConnection } from '../config/redis.js';
import { prisma } from '../config/database.js';
import { WorkflowEngine } from '../modules/content/workflow.engine.js';

export function createContentPublishWorker(): Worker<ContentPublishJobPayload, ContentPublishJobResult> {
  const connection = createWorkerConnection();
  const concurrency = parseInt(process.env.CONTENT_CONCURRENCY || '4', 10);

  const worker = new Worker<ContentPublishJobPayload, ContentPublishJobResult>(
    CONTENT_PUBLISH_QUEUE_NAME,
    async (job: Job<ContentPublishJobPayload, ContentPublishJobResult>) => {
      const { contentItemId, organizationId, triggeredBy } = job.data;
      console.log(`[ContentPublishWorker] Processing publish job for item ${contentItemId}...`);

      await job.updateProgress(10);

      // 1. Fetch current content item from PostgreSQL
      const item = await prisma.contentItem.findFirst({
        where: { id: contentItemId, organizationId },
      });

      if (!item) {
        throw new Error(`Content item ${contentItemId} not found in organization ${organizationId}`);
      }

      await job.updateProgress(30);

      // 2. Idempotency check: if already published, complete gracefully without re-publishing
      if (item.status === 'PUBLISHED') {
        console.log(`[ContentPublishWorker] Content item ${contentItemId} is already PUBLISHED. Idempotent skip.`);
        await job.updateProgress(100);
        return {
          contentItemId,
          status: 'ALREADY_PUBLISHED',
          publishedAt: item.publishedAt?.toISOString() || new Date().toISOString(),
          publishedUrl: item.publishedUrl || undefined,
          idempotent: true,
        };
      }

      // 3. Validation: Content must be in APPROVED or SCHEDULED status to publish
      if (item.status !== 'APPROVED' && item.status !== 'SCHEDULED') {
        const errorMsg = `INVALID_PUBLISH_STATE: Cannot publish content item in '${item.status}' state. Content must be APPROVED or SCHEDULED.`;
        console.warn(`[ContentPublishWorker] ${errorMsg}`);

        // Safely resolve actor for activity log to prevent FK constraint violations
        let failedActorId: string | null = null;
        if (triggeredBy) {
          const user = await prisma.user.findFirst({
            where: { id: triggeredBy, memberships: { some: { organizationId } } },
            select: { id: true },
          });
          if (user) failedActorId = user.id;
        }
        if (!failedActorId && item.ownerId) {
          const owner = await prisma.user.findFirst({
            where: { id: item.ownerId, memberships: { some: { organizationId } } },
            select: { id: true },
          });
          if (owner) failedActorId = owner.id;
        }

        await prisma.contentActivityLog.create({
          data: {
            contentItemId,
            actorId: failedActorId,
            action: 'PUBLISH_FAILED',
            details: {
              reason: errorMsg,
              currentStatus: item.status,
              jobId: job.id,
              triggerType: failedActorId ? 'USER' : 'SYSTEM_SCHEDULED_WORKER',
            },
          },
        });

        throw new Error(errorMsg);
      }

      await job.updateProgress(60);

      // 4. Resolve safe actor: prefer valid triggering user or owner; fallback to null for system automated worker
      let validActorId: string | null = null;
      if (triggeredBy) {
        const user = await prisma.user.findFirst({
          where: { id: triggeredBy, memberships: { some: { organizationId } } },
          select: { id: true },
        });
        if (user) {
          validActorId = user.id;
        }
      }
      if (!validActorId && item.ownerId) {
        const owner = await prisma.user.findFirst({
          where: { id: item.ownerId, memberships: { some: { organizationId } } },
          select: { id: true },
        });
        if (owner) {
          validActorId = owner.id;
        }
      }

      // 5. Execute publication via WorkflowEngine
      const result = await WorkflowEngine.publish(
        contentItemId,
        organizationId,
        validActorId,
        item.publishedUrl || undefined
      );

      await job.updateProgress(90);

      console.log(`[ContentPublishWorker] Content item ${contentItemId} successfully published.`);

      await job.updateProgress(100);

      return {
        contentItemId,
        status: 'PUBLISHED',
        publishedAt: new Date().toISOString(),
        publishedUrl: (result.item as any).publishedUrl || undefined,
        idempotent: false,
      };
    },
    {
      connection,
      concurrency,
    }
  );

  worker.on('completed', (job: Job<ContentPublishJobPayload, ContentPublishJobResult>) => {
    console.log(`[ContentPublishWorker] Job ${job.id} completed successfully for item ${job.data.contentItemId}`);
  });

  worker.on('failed', (job: Job<ContentPublishJobPayload, ContentPublishJobResult> | undefined, err: Error) => {
    console.error(`[ContentPublishWorker] Job ${job?.id} failed for item ${job?.data.contentItemId}: ${err.message}`);
  });

  return worker;
}
