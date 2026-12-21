import { Worker, Job } from 'bullmq';
import { EXPORT_QUEUE_NAME, ExportJobPayload, ExportJobResult } from '../queues/export.queue.js';
import { createWorkerConnection } from '../config/redis.js';
import { prisma } from '../config/database.js';
import { AuditRepository } from '../repositories/audit.repository.js';

export function createExportWorker(): Worker<ExportJobPayload, ExportJobResult> {
  const connection = createWorkerConnection();
  const concurrency = parseInt(process.env.EXPORT_CONCURRENCY || '2', 10);

  const worker = new Worker<ExportJobPayload, ExportJobResult>(
    EXPORT_QUEUE_NAME,
    async (job: Job<ExportJobPayload, ExportJobResult>) => {
      const { reportRunId, reportId, organizationId, format } = job.data;
      console.log(`[ExportWorker] Generating export for Report ${reportId} (Format: ${format})...`);

      await job.updateProgress(25);

      // Verify report template
      const report = await prisma.report.findUnique({
        where: { id: reportId },
      });

      if (!report) {
        throw new Error(`Report ${reportId} not found in database`);
      }

      await job.updateProgress(50);

      const generatedFileName = `report-${reportId}-${Date.now()}.${format.toLowerCase()}`;
      const virtualFilePath = `/exports/${generatedFileName}`;
      const mockFileSize = format === 'PDF' ? 1048576 : 32768; // 1MB or 32KB

      await job.updateProgress(75);

      // Update report run in PostgreSQL
      await prisma.reportRun.update({
        where: { id: reportRunId },
        data: {
          status: 'COMPLETED',
          filePath: virtualFilePath,
          fileFormat: format,
          generatedAt: new Date(),
        },
      });

      // Record audit log
      await AuditRepository.log({
        organizationId,
        action: 'REPORT_EXPORTED_ASYNC',
        entityType: 'REPORT_RUN',
        entityId: reportRunId,
        outcome: 'SUCCESS',
        metadata: { format, filePath: virtualFilePath },
      });

      await job.updateProgress(100);

      return {
        reportRunId,
        filePath: virtualFilePath,
        fileFormat: format,
        fileSizeBytes: mockFileSize,
        completedAt: new Date().toISOString(),
      };
    },
    {
      connection,
      concurrency,
    }
  );

  worker.on('failed', async (job, err) => {
    console.error(`[ExportWorker] Job ${job?.id} failed:`, err.message);
    if (job?.data?.reportRunId) {
      try {
        await prisma.reportRun.update({
          where: { id: job.data.reportRunId },
          data: { status: 'FAILED' },
        });
      } catch (dbErr: any) {
        console.error('[ExportWorker] Error updating failure state:', dbErr.message);
      }
    }
  });

  return worker;
}
