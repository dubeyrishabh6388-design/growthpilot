import { Worker, Job } from 'bullmq';
import {
  SOCIAL_ANALYTICS_QUEUE_NAME,
  SocialAnalyticsJobPayload,
  SocialAnalyticsJobResult,
} from '../queues/social-analytics.queue.js';
import { createWorkerConnection } from '../config/redis.js';
import { prisma } from '../config/database.js';

export function createSocialAnalyticsWorker(): Worker<SocialAnalyticsJobPayload, SocialAnalyticsJobResult> {
  const connection = createWorkerConnection();
  const concurrency = 2;

  const worker = new Worker<SocialAnalyticsJobPayload, SocialAnalyticsJobResult>(
    SOCIAL_ANALYTICS_QUEUE_NAME,
    async (job: Job<SocialAnalyticsJobPayload, SocialAnalyticsJobResult>) => {
      const { organizationId, postId } = job.data;
      console.log(`[SocialAnalyticsWorker] Syncing analytics for org ${organizationId}...`);

      const where: any = {
        organizationId,
        status: { in: ['PUBLISHED', 'PARTIALLY_PUBLISHED'] },
      };
      if (postId) where.id = postId;

      const posts = await prisma.socialPost.findMany({
        where,
        include: {
          targets: {
            where: { status: 'PUBLISHED' },
            include: { socialAccount: { include: { credentials: true } } },
          },
        },
      });

      // Phase 7.2.1 Honest Metric Handling:
      // Do not treat missing analytics as actual zero performance, and do not insert
      // fabricated placeholder records into SocialPostMetric.
      // Live social platform insights adapters (Twitter, Meta, LinkedIn) will ingest
      // authentic metrics in Phase 7.2.5.
      const hasLiveProviderMetrics = false;

      return {
        organizationId,
        syncedPostsCount: posts.length,
        syncedMetricsCount: 0,
        status: 'DATA_UNAVAILABLE',
        message: 'Live social platform insights ingestion scheduled for Phase 7.2.5. Zero fabricated metric records created.',
        syncedAt: new Date().toISOString(),
      };
    },
    {
      connection,
      concurrency,
    }
  );

  return worker;
}
