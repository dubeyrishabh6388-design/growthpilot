import { JobsOptions } from 'bullmq';
import { createQueue } from './base.queue.js';

export const COMPETITOR_QUEUE_NAME = 'competitor-analysis-queue';

export interface CompetitorAnalysisJobPayload {
  analysisRunId: string;
  organizationId: string;
  websiteId: string;
  competitorDomainId: string;
  analysisType: 'FULL' | 'KEYWORD_GAP' | 'CONTENT_GAP' | 'BACKLINK_GAP';
  allowSyntheticFixtures?: boolean;
}

export interface CompetitorJobResult {
  success?: boolean;
  keywordsDiscovered?: number;
  contentPagesAudited?: number;
  backlinkGapsFound?: number;
  opportunitiesGenerated?: number;
  error?: string;
}

export const competitorQueue = createQueue<CompetitorAnalysisJobPayload, CompetitorJobResult>(
  COMPETITOR_QUEUE_NAME
);

/**
 * Enqueues a competitor analysis job with deterministic daily deduplication.
 */
export async function addCompetitorAnalysisJob(
  payload: CompetitorAnalysisJobPayload,
  opts?: JobsOptions
) {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const deterministicJobId = `comp_analysis_${payload.websiteId}_${payload.competitorDomainId}_${payload.analysisType}_${dateStr}`;

  return competitorQueue.add('ANALYZE_COMPETITOR', payload, {
    jobId: deterministicJobId,
    ...opts,
  });
}
