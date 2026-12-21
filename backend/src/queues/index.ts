import { crawlerQueue, CRAWLER_QUEUE_NAME } from './crawler.queue.js';
import { syncQueue, SYNC_QUEUE_NAME } from './sync.queue.js';
import { exportQueue, EXPORT_QUEUE_NAME } from './export.queue.js';
import { socialPublishQueue, SOCIAL_PUBLISH_QUEUE_NAME } from './social.queue.js';
import { contentPublishQueue, CONTENT_PUBLISH_QUEUE_NAME } from './content.queue.js';
import { socialAnalyticsQueue, SOCIAL_ANALYTICS_QUEUE_NAME } from './social-analytics.queue.js';
import { backlinkQueue, BACKLINK_QUEUE_NAME } from './backlink.queue.js';
import { recommendationQueue, RECOMMENDATION_QUEUE_NAME } from './recommendation.queue.js';
import { competitorQueue, COMPETITOR_QUEUE_NAME } from './competitor.queue.js';
import { Queue, Job } from 'bullmq';

export * from './crawler.queue.js';
export * from './sync.queue.js';
export * from './export.queue.js';
export * from './social.queue.js';
export * from './content.queue.js';
export * from './social-analytics.queue.js';
export * from './backlink.queue.js';
export * from './recommendation.queue.js';
export * from './competitor.queue.js';

export const allQueues: Record<string, Queue<any, any>> = {
  [CRAWLER_QUEUE_NAME]: crawlerQueue,
  [SYNC_QUEUE_NAME]: syncQueue,
  [EXPORT_QUEUE_NAME]: exportQueue,
  [SOCIAL_PUBLISH_QUEUE_NAME]: socialPublishQueue,
  [CONTENT_PUBLISH_QUEUE_NAME]: contentPublishQueue,
  [SOCIAL_ANALYTICS_QUEUE_NAME]: socialAnalyticsQueue,
  [BACKLINK_QUEUE_NAME]: backlinkQueue,
  [RECOMMENDATION_QUEUE_NAME]: recommendationQueue,
  [COMPETITOR_QUEUE_NAME]: competitorQueue,
};

/**
 * Find a job across registered queues by queue name and jobId
 */
export async function getJobDetails(queueName: string, jobId: string): Promise<Job | null> {
  const queue = allQueues[queueName];
  if (!queue) return null;
  const job = await queue.getJob(jobId);
  return job || null;
}

/**
 * Get job statistics across all BullMQ queues
 */
export async function getQueueMetrics() {
  const metrics: Record<string, any> = {};

  for (const [name, queue] of Object.entries(allQueues)) {
    try {
      const counts = await queue.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed', 'paused');
      metrics[name] = counts;
    } catch {
      metrics[name] = { waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0 };
    }
  }

  return metrics;
}

/**
 * Gracefully close all BullMQ queues
 */
export async function closeAllQueues(): Promise<void> {
  for (const [name, queue] of Object.entries(allQueues)) {
    try {
      await queue.close();
      console.log(`[Queue] Queue ${name} closed successfully.`);
    } catch (err: any) {
      console.error(`[Queue] Failed to close queue ${name}:`, err.message);
    }
  }
}
