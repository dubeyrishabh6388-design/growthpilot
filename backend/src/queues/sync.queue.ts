import { Queue } from 'bullmq';
import { createQueue } from './base.queue.js';

export interface SyncJobPayload {
  syncRunId: string;
  integrationId: string;
  organizationId: string;
  provider: 'GSC' | 'GA4' | 'GOOGLE_ADS' | 'META';
  resource: string;
  websiteId?: string;
  isBackfill?: boolean;
}

export interface SyncJobResult {
  syncRunId: string;
  integrationId: string;
  recordsSynced: number;
  status: 'SUCCEEDED' | 'FAILED' | 'CREDENTIALS_REQUIRED';
  message: string;
  completedAt: string;
}

export const SYNC_QUEUE_NAME = 'sync-queue';

export const syncQueue: Queue<SyncJobPayload, SyncJobResult> = createQueue<SyncJobPayload, SyncJobResult>(
  SYNC_QUEUE_NAME
);

/**
 * Producer: Enqueue provider data sync job
 */
export async function addSyncJob(payload: SyncJobPayload) {
  const jobId = `sync_${payload.integrationId}_${Date.now()}`;
  return syncQueue.add('SYNC_PROVIDER', payload, {
    jobId,
    attempts: 5,
    backoff: { type: 'exponential', delay: 5000 },
  });
}
