import { Queue } from 'bullmq';
import { createQueue } from './base.queue.js';

export interface VerifyBacklinkPayload {
  backlinkId: string;
  organizationId: string;
  websiteId: string;
  sourceUrl: string;
  targetUrl: string;
  expectedAnchor?: string | null;
  allowLocalTest?: boolean;
}

export interface VerifyWebsiteBacklinksPayload {
  websiteId: string;
  organizationId: string;
  allowLocalTest?: boolean;
}

export interface BacklinkJobResult {
  backlinkId?: string;
  websiteId?: string;
  status?: 'ACTIVE' | 'LOST' | 'REDIRECTED' | 'UNKNOWN';
  httpStatus?: number | null;
  relAttribute?: string;
  verifiedCount?: number;
  message?: string;
  error?: string;
}

export const BACKLINK_QUEUE_NAME = 'backlink-queue';

export const backlinkQueue: Queue<any, BacklinkJobResult> = createQueue<any, BacklinkJobResult>(
  BACKLINK_QUEUE_NAME
);

/**
 * Producer: Enqueue a single backlink verification job
 */
export async function addBacklinkVerificationJob(
  payload: VerifyBacklinkPayload,
  deduplicationKey?: string
) {
  const jobId = deduplicationKey || `verify_bl_${payload.backlinkId}_${Date.now()}`;
  return backlinkQueue.add('VERIFY_BACKLINK', payload, {
    jobId,
    attempts: 2,
    backoff: { type: 'exponential', delay: 1000 },
  });
}

/**
 * Producer: Enqueue a bulk verification job for all backlinks of a website
 */
export async function addWebsiteBacklinkVerificationJob(
  payload: VerifyWebsiteBacklinksPayload,
  deduplicationKey?: string
) {
  const jobId = deduplicationKey || `verify_site_bl_${payload.websiteId}_${Date.now()}`;
  return backlinkQueue.add('VERIFY_WEBSITE_BACKLINKS', payload, {
    jobId,
    attempts: 2,
    backoff: { type: 'exponential', delay: 2000 },
  });
}
