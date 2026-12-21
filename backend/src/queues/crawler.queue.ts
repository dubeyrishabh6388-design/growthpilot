import { Queue } from 'bullmq';
import { createQueue } from './base.queue.js';

export interface CrawlerJobPayload {
  crawlRunId: string;
  websiteId: string;
  organizationId: string;
  url: string;
  domain: string;
  maxDepth: number;
  pageCap: number;
  allowedPaths?: string[];
}

export interface CrawlerJobResult {
  crawlRunId: string;
  websiteId: string;
  pagesCrawled: number;
  pagesWithIssues: number;
  healthScore: number;
  completedAt: string;
}

export const CRAWLER_QUEUE_NAME = 'crawler-queue';

export const crawlerQueue: Queue<CrawlerJobPayload, CrawlerJobResult> = createQueue<CrawlerJobPayload, CrawlerJobResult>(
  CRAWLER_QUEUE_NAME
);

/**
 * Producer: Enqueue an asynchronous website crawl job
 */
export async function addCrawlJob(payload: CrawlerJobPayload, deduplicationKey?: string) {
  const jobId = deduplicationKey || `crawl_${payload.websiteId}_${payload.crawlRunId}`;
  return crawlerQueue.add('EXECUTE_CRAWL', payload, {
    jobId,
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
  });
}
