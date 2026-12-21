import { Worker, Job } from 'bullmq';
import {
  RECOMMENDATION_QUEUE_NAME,
  RecommendationJobPayload,
  RecommendationJobResult,
} from '../queues/recommendation.queue.js';
import { createWorkerConnection } from '../config/redis.js';
import { EvidenceCollectorService } from '../services/evidence-collector.service.js';
import { RecommendationEngineService } from '../services/recommendation-engine.service.js';
import { RecommendationRepository } from '../repositories/recommendation.repository.js';
import { AuditRepository } from '../repositories/audit.repository.js';

/**
 * Core job execution logic for recommendation generation.
 */
export async function processRecommendationJob(job: {
  id?: string;
  data: RecommendationJobPayload;
  updateProgress: (progress: number) => Promise<any>;
}): Promise<RecommendationJobResult> {
  const { websiteId, organizationId, userId } = job.data;
  console.log(`[RecommendationWorker] Starting recommendation generation job ${job.id || 'direct'} for website ${websiteId}...`);

  await job.updateProgress(10);

  // 1. Collect empirical evidence context
  const evidence = await EvidenceCollectorService.collectWebsiteEvidence(websiteId, organizationId);
  await job.updateProgress(35);

  const hasActionableData =
    evidence.technicalSeo.criticalIssues.length > 0 ||
    evidence.technicalSeo.highIssues.length > 0 ||
    evidence.backlinks.recentlyLost.length > 0 ||
    evidence.technicalSeo.slowPages.length > 0 ||
    evidence.keywords.unassignedOrHighPriority.length > 0;

  if (!hasActionableData) {
    console.log(`[RecommendationWorker] Website ${websiteId} has no open issues or backlink losses. Completing cleanly.`);
    return {
      websiteId,
      generatedCount: 0,
      createdCount: 0,
      updatedCount: 0,
      skippedCount: 0,
      completedAt: new Date().toISOString(),
    };
  }

  // 2. Build structured reasoning prompt
  const prompt = RecommendationEngineService.buildPrompt(evidence);
  await job.updateProgress(50);

  // 3. Call Google Gemini with graceful deterministic fallback
  let candidates: any[] = [];
  try {
    const rawResponse = await RecommendationEngineService.callGemini(prompt);
    await job.updateProgress(75);
    candidates = RecommendationEngineService.processCandidates(rawResponse, evidence);
  } catch (err: any) {
    console.warn(
      `[RecommendationWorker] LLM synthesis temporarily unavailable or timed out: ${err.message}. Generating deterministic recommendations from ground-truth evidence.`
    );
    candidates = RecommendationEngineService.generateDeterministicRecommendations(evidence);
    await job.updateProgress(75);
  }

  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  // 5. Upsert candidates with atomic deduplication
  for (const cand of candidates) {
    try {
      const res = await RecommendationRepository.upsertRecommendation(cand);
      if (res.action === 'CREATED') createdCount++;
      else if (res.action === 'UPDATED') updatedCount++;
      else skippedCount++;
    } catch (err: any) {
      console.error(`[RecommendationWorker] Error upserting recommendation "${cand.title}":`, err.message);
    }
  }

  await job.updateProgress(95);

  // 6. Record Audit Log
  await AuditRepository.log({
    organizationId,
    actorId: userId,
    action: 'RECOMMENDATIONS_GENERATED',
    entityType: 'RECOMMENDATION',
    entityId: websiteId,
    outcome: 'SUCCESS',
    metadata: {
      websiteId,
      candidatesCount: candidates.length,
      createdCount,
      updatedCount,
      skippedCount,
    },
  });

  await job.updateProgress(100);

  return {
    websiteId,
    generatedCount: candidates.length,
    createdCount,
    updatedCount,
    skippedCount,
    completedAt: new Date().toISOString(),
  };
}

/**
 * Worker for processing asynchronous recommendation synthesis jobs.
 */
export function createRecommendationWorker(): Worker<RecommendationJobPayload, RecommendationJobResult> {
  const connection = createWorkerConnection();
  const concurrency = parseInt(process.env.RECOMMENDATION_CONCURRENCY || '1', 10);

  const worker = new Worker<RecommendationJobPayload, RecommendationJobResult>(
    RECOMMENDATION_QUEUE_NAME,
    async (job: Job<RecommendationJobPayload, RecommendationJobResult>) => {
      return processRecommendationJob(job);
    },
    {
      connection,
      concurrency,
    }
  );

  worker.on('completed', (job: Job, result: RecommendationJobResult) => {
    console.log(`[RecommendationWorker] Job ${job.id} completed. Created: ${result?.createdCount}, Updated: ${result?.updatedCount}`);
  });

  worker.on('failed', (job: Job | undefined, err: Error) => {
    console.error(`[RecommendationWorker] Job ${job?.id} failed:`, err.message);
  });

  return worker;
}
