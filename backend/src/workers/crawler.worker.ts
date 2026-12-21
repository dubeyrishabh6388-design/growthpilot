import { Worker, Job } from 'bullmq';
import { CRAWLER_QUEUE_NAME, CrawlerJobPayload, CrawlerJobResult } from '../queues/crawler.queue.js';
import { createWorkerConnection } from '../config/redis.js';
import { prisma } from '../config/database.js';
import { AuditRepository } from '../repositories/audit.repository.js';
import { CrawlerEngine } from '../modules/crawler/engine/index.js';

export function createCrawlerWorker(): Worker<CrawlerJobPayload, CrawlerJobResult> {
  const connection = createWorkerConnection();
  const concurrency = parseInt(process.env.CRAWLER_CONCURRENCY || '2', 10);

  const worker = new Worker<CrawlerJobPayload, CrawlerJobResult>(
    CRAWLER_QUEUE_NAME,
    async (job: Job<CrawlerJobPayload, CrawlerJobResult>) => {
      const { crawlRunId, websiteId, organizationId, url, domain, maxDepth, pageCap, allowedPaths } = job.data;
      console.log(`[CrawlerWorker] Starting real crawl job ${job.id} for ${domain} (Run: ${crawlRunId})...`);

      // 1. Mark run as RUNNING in PostgreSQL
      await prisma.crawlRun.update({
        where: { id: crawlRunId },
        data: {
          status: 'RUNNING',
          startedAt: new Date(),
        },
      });

      await job.updateProgress(5);

      // 2. Execute Real Crawler Engine
      const engine = new CrawlerEngine();
      const allowLocalTest = domain === 'localhost' || domain === '127.0.0.1';

      const crawlResult = await engine.execute({
        crawlRunId,
        websiteId,
        url,
        domain,
        maxDepth: maxDepth || 3,
        pageCap: pageCap || 50,
        allowedPaths: allowedPaths || [],
        allowLocalTest,
        onProgress: async (percent, message) => {
          await job.updateProgress(percent);
          console.log(`[CrawlerWorker][${domain}] ${percent}% - ${message}`);
        },
      });

      // 3. Persist Crawled Pages in PostgreSQL
      for (const page of crawlResult.pages) {
        try {
          await prisma.crawlPage.create({
            data: {
              crawlRunId,
              url: page.url,
              statusCode: page.statusCode,
              loadTimeMs: page.loadTimeMs,
              title: page.title,
              metaDescription: page.metaDescription,
              canonicalUrl: page.canonicalUrl,
              h1Headings: page.h1Headings,
              metaRobots: page.metaRobots,
              inlinksCount: page.internalLinks.length,
              outlinksCount: page.externalLinks.length,
            },
          });
        } catch (pageErr: any) {
          console.warn(`[CrawlerWorker] Failed to persist page ${page.url}:`, pageErr.message);
        }
      }

      // 4. Persist or Update Detected SEO Issues in PostgreSQL
      for (const issue of crawlResult.issues) {
        try {
          const existing = await prisma.seoIssue.findFirst({
            where: {
              websiteId,
              ruleKey: issue.ruleKey,
              url: issue.url,
            },
          });

          if (existing) {
            await prisma.seoIssue.update({
              where: { id: existing.id },
              data: {
                severity: issue.severity,
                evidence: issue.evidence,
                recommendation: issue.recommendation,
                lastSeenAt: new Date(),
                // If it was resolved, re-open it
                status: existing.status === 'RESOLVED' ? 'OPEN' : existing.status,
              },
            });
          } else {
            await prisma.seoIssue.create({
              data: {
                websiteId,
                ruleKey: issue.ruleKey,
                url: issue.url,
                severity: issue.severity,
                evidence: issue.evidence,
                recommendation: issue.recommendation,
                status: 'OPEN',
              },
            });
          }
        } catch (issueErr: any) {
          console.warn(`[CrawlerWorker] Failed to persist issue ${issue.ruleKey}:`, issueErr.message);
        }
      }

      // 5. Update crawl run status to COMPLETED in PostgreSQL
      const completedRun = await prisma.crawlRun.update({
        where: { id: crawlRunId },
        data: {
          status: 'COMPLETED',
          pagesCrawled: crawlResult.pagesCrawled,
          pagesWithIssues: crawlResult.pagesWithIssues,
          healthScore: crawlResult.healthScore,
          completedAt: new Date(),
        },
      });

      // 6. Record Audit Log
      await AuditRepository.log({
        organizationId,
        action: 'CRAWL_JOB_COMPLETED',
        entityType: 'CRAWL_RUN',
        entityId: crawlRunId,
        outcome: 'SUCCESS',
        metadata: {
          jobId: job.id,
          pagesCrawled: completedRun.pagesCrawled,
          pagesWithIssues: completedRun.pagesWithIssues,
          healthScore: completedRun.healthScore,
          issuesDetected: crawlResult.issues.length,
          sitemapsFound: crawlResult.sitemapsFound.length,
        },
      });

      await job.updateProgress(100);

      return {
        crawlRunId,
        websiteId,
        pagesCrawled: completedRun.pagesCrawled,
        pagesWithIssues: completedRun.pagesWithIssues,
        healthScore: completedRun.healthScore != null ? completedRun.healthScore : 0,
        completedAt: new Date().toISOString(),
      };
    },
    {
      connection,
      concurrency,
    }
  );

  worker.on('failed', async (job, err) => {
    console.error(`[CrawlerWorker] Job ${job?.id} failed:`, err.message);
    if (job?.data?.crawlRunId) {
      try {
        await prisma.crawlRun.update({
          where: { id: job.data.crawlRunId },
          data: {
            status: 'FAILED',
            errorMessage: err.message,
            completedAt: new Date(),
          },
        });
      } catch (dbErr: any) {
        console.error('[CrawlerWorker] Failed to update error state in DB:', dbErr.message);
      }
    }
  });

  return worker;
}
