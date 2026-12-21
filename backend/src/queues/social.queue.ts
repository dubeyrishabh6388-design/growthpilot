import { Queue, Job } from 'bullmq';
import { createQueue, defaultJobOptions } from './base.queue.js';

export interface SocialPublishJobPayload {
  postId: string;
  organizationId: string;
  content?: string;
  mediaUrls?: string[];
  platforms?: string[];
  targetPublishTime?: string;
  triggeredBy?: string;
}

export interface SocialPublishJobResult {
  postId: string;
  published: boolean;
  status: 'PUBLISHED' | 'PARTIALLY_PUBLISHED' | 'FAILED' | 'CREDENTIALS_REQUIRED' | 'PROVIDER_NOT_CONFIGURED';
  publishedAt: string;
  providerPostIds?: Record<string, string>;
  targetResults?: Array<{
    targetId: string;
    platform: string;
    success: boolean;
    providerPostId?: string;
    publishedUrl?: string;
    error?: string;
  }>;
}

export const SOCIAL_PUBLISH_QUEUE_NAME = 'social-publish-queue';

export const socialPublishQueue: Queue<SocialPublishJobPayload, SocialPublishJobResult> = createQueue<
  SocialPublishJobPayload,
  SocialPublishJobResult
>(SOCIAL_PUBLISH_QUEUE_NAME);

/**
 * Producer: Enqueue social post publishing job (Legacy Phase 2 signature preserved)
 */
export async function addSocialPublishJob(payload: SocialPublishJobPayload, delayMs: number = 0) {
  const jobId = `social_${payload.postId}`;
  return socialPublishQueue.add('PUBLISH_POST', payload, {
    jobId,
    delay: delayMs,
    attempts: 3,
    backoff: { type: 'exponential', delay: 10000 },
  });
}

/**
 * Production Scheduler: Enqueue or update a BullMQ delayed job for social publishing.
 * Deterministic job ID guarantees idempotency and prevents duplicate jobs.
 */
export async function scheduleSocialPublishJob(
  postId: string,
  organizationId: string,
  scheduledFor?: Date | null,
  triggeredBy?: string
): Promise<Job<SocialPublishJobPayload, SocialPublishJobResult>> {
  const jobId = `social-publish-${postId}`;
  const now = Date.now();
  const scheduledTime = scheduledFor ? new Date(scheduledFor).getTime() : now;
  const delay = Math.max(0, scheduledTime - now);

  // Remove any preexisting pending job for this post before scheduling anew
  try {
    const existing = await socialPublishQueue.getJob(jobId);
    if (existing) {
      await existing.remove();
    }
  } catch {
    // Ignore removal error
  }

  return socialPublishQueue.add(
    'publish-social-post',
    {
      postId,
      organizationId,
      targetPublishTime: scheduledFor ? new Date(scheduledFor).toISOString() : new Date().toISOString(),
      triggeredBy,
    },
    {
      ...defaultJobOptions,
      jobId,
      delay,
      attempts: 3,
      backoff: { type: 'exponential', delay: 10000 },
    }
  );
}

/**
 * Cancel/remove a pending social publishing job from the BullMQ queue
 */
export async function cancelSocialPublishJob(postId: string): Promise<boolean> {
  const jobId = `social-publish-${postId}`;
  try {
    const job = await socialPublishQueue.getJob(jobId);
    if (job) {
      await job.remove();
      return true;
    }
  } catch {
    // Ignore
  }
  return false;
}
