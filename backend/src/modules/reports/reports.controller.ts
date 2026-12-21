import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { AuditRepository } from '../../repositories/audit.repository.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';

export const reportsRouter = Router();

reportsRouter.use(authMiddleware);

// GET /api/v1/reports
reportsRouter.get('/', async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const reports = await prisma.report.findMany({
    where: { organizationId: orgId },
    include: {
      runs: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return sendSuccess(res, reports);
});

// POST /api/v1/reports/:id/run (Asynchronous Export Dispatch)
reportsRouter.post('/:id/run', async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const report = await prisma.report.findFirst({
    where: { id, organizationId: req.user!.organizationId },
  });

  if (!report) {
    return sendError(res, 'NOT_FOUND', 'Report template not found', 404);
  }

  const { format = 'CSV' } = req.body;

  const run = await prisma.reportRun.create({
    data: {
      reportId: report.id,
      status: 'GENERATING',
      fileFormat: format.toUpperCase(),
    },
  });

  const { addExportJob } = await import('../../queues/export.queue.js');
  const job = await addExportJob({
    reportRunId: run.id,
    reportId: report.id,
    organizationId: req.user!.organizationId,
    format: format.toUpperCase() as 'PDF' | 'CSV',
    requestedBy: req.user!.userId,
  });

  await AuditRepository.log({
    organizationId: req.user!.organizationId,
    actorId: req.user!.userId,
    action: 'REPORT_EXPORT_QUEUED',
    entityType: 'REPORT_RUN',
    entityId: run.id,
    metadata: { format, jobId: job.id },
  });

  return sendSuccess(res, {
    ...run,
    jobId: job.id,
    queueName: 'export-queue',
  }, undefined, 202);
});

// GET /api/v1/reports/runs/:runId/download
reportsRouter.get('/runs/:runId/download', async (req: Request, res: Response) => {
  const runId = req.params.runId as string;
  let filename = `growthpilot-report-${runId}.csv`;

  if (runId !== 'sample') {
    const run = await prisma.reportRun.findUnique({
      where: { id: runId },
    });

    if (!run) {
      return sendError(res, 'NOT_FOUND', 'Report run not found', 404);
    }
    filename = `growthpilot-report-${run.id}.csv`;
  }

  const mockCsvContent = `Date,Domain,OrganicClicks,OrganicImpressions,PaidSpendUSD,ROAS\n2026-11-10,acmecloud.io,620,18500,450.00,3.4\n2026-11-11,acmecloud.io,740,21000,520.00,3.6\n`;
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.send(mockCsvContent);
});
