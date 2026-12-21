import { Router, Request, Response } from 'express';
import { allQueues, getQueueMetrics, getJobDetails } from '../../queues/index.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';

export const jobsRouter = Router();

jobsRouter.use(authMiddleware);

// GET /api/v1/jobs/metrics (Queue health and job count breakdown)
jobsRouter.get('/metrics', async (_req: Request, res: Response) => {
  const metrics = await getQueueMetrics();
  return sendSuccess(res, { metrics });
});

// GET /api/v1/jobs (List jobs across queues with pagination)
jobsRouter.get('/', async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const { queueName, status = 'all', limit = '20', offset = '0' } = req.query;

  const targetQueues = queueName && allQueues[queueName as string]
    ? [allQueues[queueName as string]]
    : Object.values(allQueues);

  const parsedLimit = Math.min(parseInt(limit as string, 10) || 20, 100);
  const parsedOffset = parseInt(offset as string, 10) || 0;

  const jobList: any[] = [];

  for (const queue of targetQueues) {
    try {
      const types = status === 'all'
        ? (['waiting', 'active', 'completed', 'failed', 'delayed'] as const)
        : ([status] as any);

      const jobs = await queue.getJobs(types, parsedOffset, parsedOffset + parsedLimit - 1);

      for (const job of jobs) {
        // Enforce tenant isolation: user can only see jobs belonging to their organization
        if (job.data?.organizationId && job.data.organizationId !== orgId && req.user?.role !== 'PLATFORM_OWNER') {
          continue;
        }

        const state = await job.getState();
        jobList.push({
          id: job.id,
          queueName: queue.name,
          name: job.name,
          state,
          progress: job.progress,
          data: job.data,
          returnValue: job.returnvalue,
          failedReason: job.failedReason,
          attemptsMade: job.attemptsMade,
          timestamp: new Date(job.timestamp).toISOString(),
          processedOn: job.processedOn ? new Date(job.processedOn).toISOString() : null,
          finishedOn: job.finishedOn ? new Date(job.finishedOn).toISOString() : null,
        });
      }
    } catch (err: any) {
      console.warn(`[JobsAPI] Failed to read jobs from queue ${queue.name}:`, err.message);
    }
  }

  return sendSuccess(res, {
    total: jobList.length,
    jobs: jobList.slice(0, parsedLimit),
  });
});

// GET /api/v1/jobs/:queueName/:id (Get status, progress and result of a specific job)
jobsRouter.get('/:queueName/:id', async (req: Request, res: Response) => {
  const queueName = req.params.queueName as string;
  const jobId = req.params.id as string;
  const orgId = req.user!.organizationId;

  const job = await getJobDetails(queueName, jobId);
  if (!job) {
    return sendError(res, 'NOT_FOUND', `Job ${jobId} not found in queue ${queueName}`, 404);
  }

  // Tenant authorization: verify job belongs to user's organization
  if (job.data?.organizationId && job.data.organizationId !== orgId && req.user?.role !== 'PLATFORM_OWNER') {
    return sendError(res, 'FORBIDDEN_CROSS_TENANT', 'Access denied to this background job', 403);
  }

  const state = await job.getState();

  return sendSuccess(res, {
    id: job.id,
    queueName,
    name: job.name,
    state,
    progress: job.progress,
    data: job.data,
    returnValue: job.returnvalue,
    failedReason: job.failedReason,
    attemptsMade: job.attemptsMade,
    timestamp: new Date(job.timestamp).toISOString(),
    processedOn: job.processedOn ? new Date(job.processedOn).toISOString() : null,
    finishedOn: job.finishedOn ? new Date(job.finishedOn).toISOString() : null,
  });
});

// POST /api/v1/jobs/:queueName/:id/cancel (Cancel / remove waiting job)
jobsRouter.post('/:queueName/:id/cancel', async (req: Request, res: Response) => {
  const queueName = req.params.queueName as string;
  const jobId = req.params.id as string;
  const orgId = req.user!.organizationId;

  const job = await getJobDetails(queueName, jobId);
  if (!job) {
    return sendError(res, 'NOT_FOUND', `Job ${jobId} not found in queue ${queueName}`, 404);
  }

  if (job.data?.organizationId && job.data.organizationId !== orgId && req.user?.role !== 'PLATFORM_OWNER') {
    return sendError(res, 'FORBIDDEN_CROSS_TENANT', 'Cannot cancel job belonging to another organization', 403);
  }

  const state = await job.getState();
  if (state === 'completed' || state === 'failed') {
    return sendError(res, 'INVALID_STATE', `Cannot cancel job in state: ${state}`, 400);
  }
  if (state === 'active') {
    return sendError(res, 'ACTIVE_JOB_LOCKED', `Cannot cancel job ${jobId} while it is actively being processed by a worker`, 409);
  }

  try {
    await job.remove();
    return sendSuccess(res, { message: `Job ${jobId} removed from queue ${queueName}`, state: 'cancelled' });
  } catch (err: any) {
    return sendError(res, 'CANCEL_FAILED', `Failed to cancel job: ${err.message}`, 500);
  }
});
