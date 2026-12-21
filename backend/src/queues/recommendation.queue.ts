import { Queue } from 'bullmq';
import { createQueue } from './base.queue.js';

export interface RecommendationJobPayload {
  websiteId: string;
  organizationId: string;
  userId: string;
  categories?: string[];
  forceRefresh?: boolean;
}

export interface RecommendationJobResult {
  websiteId: string;
  generatedCount: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  completedAt: string;
}

export const RECOMMENDATION_QUEUE_NAME = 'recommendation-queue';

export const recommendationQueue: Queue<RecommendationJobPayload, RecommendationJobResult> =
  createQueue<RecommendationJobPayload, RecommendationJobResult>(RECOMMENDATION_QUEUE_NAME);

/**
 * Producer: Enqueues an asynchronous recommendation synthesis job.
 */
export async function addRecommendationGenerationJob(
  payload: RecommendationJobPayload,
  deduplicationKey?: string
) {
  const jobId = deduplicationKey || `rec_gen_${payload.websiteId}_${Date.now()}`;
  return recommendationQueue.add('GENERATE_RECOMMENDATIONS', payload, {
    jobId,
    attempts: 2,
    backoff: { type: 'exponential', delay: 3000 },
  });
}
