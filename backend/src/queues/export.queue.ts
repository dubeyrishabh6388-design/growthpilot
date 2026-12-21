import { Queue } from 'bullmq';
import { createQueue } from './base.queue.js';

export interface ExportJobPayload {
  reportRunId: string;
  reportId: string;
  organizationId: string;
  format: 'PDF' | 'CSV';
  requestedBy: string;
}

export interface ExportJobResult {
  reportRunId: string;
  filePath: string;
  fileFormat: string;
  fileSizeBytes: number;
  completedAt: string;
}

export const EXPORT_QUEUE_NAME = 'export-queue';

export const exportQueue: Queue<ExportJobPayload, ExportJobResult> = createQueue<ExportJobPayload, ExportJobResult>(
  EXPORT_QUEUE_NAME
);

/**
 * Producer: Enqueue asynchronous document/report generation
 */
export async function addExportJob(payload: ExportJobPayload) {
  const jobId = `export_${payload.reportId}_${payload.reportRunId}`;
  return exportQueue.add('GENERATE_REPORT', payload, {
    jobId,
    attempts: 2,
    backoff: { type: 'fixed', delay: 3000 },
  });
}
