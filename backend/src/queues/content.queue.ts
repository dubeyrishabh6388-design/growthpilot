import { createQueue, defaultJobOptions } from './base.queue.js';
import { Queue, Job } from 'bullmq';

export const CONTENT_PUBLISH_QUEUE_NAME = 'content-publish-queue';

export interface ContentPublishJobPayload {
  contentItemId: string;
  organizationId: string;
  scheduledFor: string;
  triggeredBy?: string;
}

export interface ContentPublishJobResult {
  contentItemId: string;
  status: 'PUBLISHED' | 'ALREADY_PUBLISHED' | 'SKIPPED';
  publishedAt: string;
  publishedUrl?: string;
  idempotent?: boolean;
}

export const contentPublishQueue: Queue<ContentPublishJobPayload, ContentPublishJobResult> =
  createQueue<ContentPublishJobPayload, ContentPublishJobResult>(CONTENT_PUBLISH_QUEUE_NAME);

/**
 * Schedule or update a BullMQ delayed job for content publishing.
 * Deterministic job ID guarantees idempotency and prevents duplicate jobs.
 */
export async function scheduleContentPublishJob(
  contentItemId: string,
  organizationId: string,
  scheduledFor: Date,
  triggeredBy?: string
): Promise<Job<ContentPublishJobPayload, ContentPublishJobResult>> {
  const jobId = `content-publish-${contentItemId}`;
  const now = Date.now();
  const scheduledTime = new Date(scheduledFor).getTime();
  const delay = Math.max(0, scheduledTime - now);

  // Remove any preexisting job for this content item before scheduling anew
  try {
    const existing = await contentPublishQueue.getJob(jobId);
    if (existing) {
      await existing.remove();
    }
  } catch (err) {
    // Ignore removal error if job was active or gone
  }

  return contentPublishQueue.add(
    'publish-content',
    {
      contentItemId,
      organizationId,
      scheduledFor: new Date(scheduledFor).toISOString(),
      triggeredBy,
    },
    {
      ...defaultJobOptions,
      jobId,
      delay,
    }
  );
}

/**
 * Cancel/remove a pending content publishing job
 */
export async function cancelContentPublishJob(contentItemId: string): Promise<boolean> {
  const jobId = `content-publish-${contentItemId}`;
  try {
    const job = await contentPublishQueue.getJob(jobId);
    if (job) {
      await job.remove();
      return true;
    }
  } catch (err) {
    // Ignore
  }
  return false;
}
