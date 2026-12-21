import { createCrawlerWorker } from './crawler.worker.js';
import { createSyncWorker } from './sync.worker.js';
import { createExportWorker } from './export.worker.js';
import { createSocialPublishWorker } from './social.worker.js';
import { createContentPublishWorker } from './content.worker.js';
import { createSocialAnalyticsWorker } from './social-analytics.worker.js';
import { createBacklinkWorker } from './backlink.worker.js';
import { createRecommendationWorker } from './recommendation.worker.js';
import { createCompetitorWorker } from './competitor.worker.js';
import { Worker } from 'bullmq';
import { reelWorkers } from '../modules/reels/worker.js';

export * from './crawler.worker.js';
export * from './sync.worker.js';
export * from './export.worker.js';
export * from './social.worker.js';
export * from './content.worker.js';
export * from './social-analytics.worker.js';
export * from './backlink.worker.js';
export * from './recommendation.worker.js';
export * from './competitor.worker.js';

let activeWorkers: Worker[] = [];

/**
 * Initialize and start all background BullMQ workers
 */
export function startWorkers(): Worker[] {
  if (activeWorkers.length > 0) {
    return activeWorkers;
  }

  console.log('[Workers] Initializing GrowthPilot BullMQ Worker Subsystem...');
  try {
    const crawlerWorker = createCrawlerWorker();
    const syncWorker = createSyncWorker();
    const exportWorker = createExportWorker();
    const socialWorker = createSocialPublishWorker();
    const contentWorker = createContentPublishWorker();
    const socialAnalyticsWorker = createSocialAnalyticsWorker();
    const backlinkWorker = createBacklinkWorker();
    const recommendationWorker = createRecommendationWorker();
    const competitorWorker = createCompetitorWorker();

    activeWorkers = [
      crawlerWorker,
      syncWorker,
      exportWorker,
      socialWorker,
      contentWorker,
      socialAnalyticsWorker,
      backlinkWorker,
      recommendationWorker,
      competitorWorker,
      ...reelWorkers(),
    ];
    console.log(`[Workers] ${activeWorkers.length} background workers active and listening for jobs.`);
    return activeWorkers;
  } catch (err: any) {
    console.error('[Workers] Failed to start background workers:', err.message);
    return [];
  }
}

/**
 * Gracefully stop all active BullMQ workers
 */
export async function stopWorkers(): Promise<void> {
  console.log(`[Workers] Stopping ${activeWorkers.length} background workers...`);
  for (const worker of activeWorkers) {
    try {
      await worker.close();
    } catch (err: any) {
      console.error(`[Workers] Error closing worker ${worker.name}:`, err.message);
    }
  }
  activeWorkers = [];
  console.log('[Workers] All background workers stopped cleanly.');
}

/**
 * Get live status of all registered BullMQ workers
 */
export function getWorkerStatus() {
  return {
    count: activeWorkers.length,
    active: activeWorkers.length > 0,
    workers: activeWorkers.map((w) => ({
      name: w.name,
      isRunning: w.isRunning(),
      isPaused: w.isPaused(),
    })),
  };
}
