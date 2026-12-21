import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { addCrawlJob } from '../../queues/crawler.queue.js';
import { AuditRepository } from '../../repositories/audit.repository.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { requireRoles } from '../../common/middleware/rbac.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';
import { validateSafeCrawlerTarget } from '../../common/utils/ssrf.js';
import { crawlerLimiter } from '../../common/middleware/rate-limiter.js';

export const crawlerRouter = Router();

crawlerRouter.use(authMiddleware);

// POST /api/v1/websites/:id/crawls (Asynchronous Crawl Dispatch)
crawlerRouter.post(['/websites/:id/crawls', '/crawl'], crawlerLimiter, requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'SEO_SPECIALIST'), async (req: Request, res: Response) => {
  const websiteId = (req.params.id || req.body.websiteId) as string;
  if (!websiteId) {
    return sendError(res, 'VALIDATION_FAILED', 'websiteId is required', 400);
  }
  const site = await prisma.website.findFirst({
    where: { id: websiteId, organizationId: req.user!.organizationId },
  });

  if (!site) {
    return sendError(res, 'NOT_FOUND', 'Website not found', 404);
  }

  const { maxDepth = 3, pageCap = 100, allowedPaths = [] } = req.body;

  // SSRF Security Check
  const ssrfCheck = await validateSafeCrawlerTarget(site.url, site.domain);
  if (!ssrfCheck.safe) {
    return sendError(res, 'SSRF_BLOCKED', `Crawler aborted: ${ssrfCheck.reason}`, 400);
  }

  // 1. Create crawl run record in PostgreSQL with QUEUED state
  const crawlRun = await prisma.crawlRun.create({
    data: {
      websiteId: site.id,
      config: {
        maxDepth: Math.min(maxDepth, 5),
        pageCap: Math.min(pageCap, 1000),
        allowedPaths,
      },
      status: 'QUEUED',
      pagesCrawled: 0,
      pagesWithIssues: 0,
    },
  });

  // 2. Dispatch to BullMQ crawler-queue
  const job = await addCrawlJob({
    crawlRunId: crawlRun.id,
    websiteId: site.id,
    organizationId: req.user!.organizationId,
    url: site.url,
    domain: site.domain,
    maxDepth: Math.min(maxDepth, 5),
    pageCap: Math.min(pageCap, 1000),
    allowedPaths,
  });

  await AuditRepository.log({
    organizationId: req.user!.organizationId,
    actorId: req.user!.userId,
    action: 'CRAWL_JOB_ENQUEUED',
    entityType: 'CRAWL_RUN',
    entityId: crawlRun.id,
    metadata: {
      jobId: job.id,
      websiteId: site.id,
      queue: 'crawler-queue',
    },
  });

  return sendSuccess(res, {
    ...crawlRun,
    jobId: job.id,
    queueName: 'crawler-queue',
  }, undefined, 202);
});

// GET /api/v1/crawls/:id
crawlerRouter.get('/crawls/:id', async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const crawl = await prisma.crawlRun.findUnique({
    where: { id },
  });

  if (!crawl) {
    return sendError(res, 'NOT_FOUND', 'Crawl run not found', 404);
  }

  return sendSuccess(res, crawl);
});

// GET /api/v1/crawls/:id/pages
crawlerRouter.get('/crawls/:id/pages', async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const pages = await prisma.crawlPage.findMany({
    where: { crawlRunId: id },
  });

  return sendSuccess(res, pages);
});
