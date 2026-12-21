import { Queue, Job } from 'bullmq';
import { createQueue, defaultJobOptions } from './base.queue.js';

export interface SocialAnalyticsJobPayload {
  organizationId: string;
  postId?: string;
  triggeredBy?: string;
}

export interface SocialAnalyticsJobResult {
  organizationId: string;
  syncedPostsCount: number;
  syncedMetricsCount: number;
  syncedAt: string;
  status?: string;
  message?: string;
}

export const SOCIAL_ANALYTICS_QUEUE_NAME = 'social-analytics-queue';

export const socialAnalyticsQueue: Queue<SocialAnalyticsJobPayload, SocialAnalyticsJobResult> =
  createQueue<SocialAnalyticsJobPayload, SocialAnalyticsJobResult>(SOCIAL_ANALYTICS_QUEUE_NAME);

/**
 * Enqueue a social analytics synchronization job
 */
export async function addSocialAnalyticsSyncJob(
  organizationId: string,
  postId?: string,
  triggeredBy?: string
): Promise<Job<SocialAnalyticsJobPayload, SocialAnalyticsJobResult>> {
  const jobId = postId ? `analytics_sync_${postId}` : `analytics_sync_org_${organizationId}_${Date.now()}`;

  return socialAnalyticsQueue.add(
    'sync-social-analytics',
    { organizationId, postId, triggeredBy },
    {
      ...defaultJobOptions,
      jobId,
      attempts: 2,
      backoff: { type: 'exponential', delay: 15000 },
    }
  );
}
