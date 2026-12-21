import { Worker, Job } from 'bullmq';
import * as cheerio from 'cheerio';
import { BACKLINK_QUEUE_NAME, BacklinkJobResult } from '../queues/backlink.queue.js';
import { createWorkerConnection } from '../config/redis.js';
import { prisma } from '../config/database.js';
import { BacklinkRepository } from '../repositories/backlink.repository.js';
import { validateCrawlerUrl } from '../modules/crawler/engine/ssrf.guard.js';

export interface VerifySingleLinkResult {
  status: 'ACTIVE' | 'LOST' | 'REDIRECTED' | 'UNKNOWN';
  httpStatus?: number | null;
  relAttribute?: string;
  anchorText?: string;
  verificationResult: string;
  reason?: string;
}

/**
 * Normalizes a URL for comparison (protocol/www stripping, trailing slash trimming).
 */
function normalizeUrlForComparison(rawUrl: string): { host: string; path: string; full: string } | null {
  try {
    const u = new URL(rawUrl.trim());
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    let path = u.pathname;
    if (path.length > 1 && path.endsWith('/')) {
      path = path.slice(0, -1);
    }
    return { host, path, full: `${host}${path}`.toLowerCase() };
  } catch {
    return null;
  }
}

/**
 * Core verification logic for a single backlink target on a source page.
 */
export async function verifyBacklinkOnSource(
  sourceUrl: string,
  targetUrl: string,
  allowLocalTest: boolean = false
): Promise<VerifySingleLinkResult> {
  // 1. SSRF Guard Check
  const ssrfCheck = await validateCrawlerUrl(sourceUrl, undefined, allowLocalTest);
  if (!ssrfCheck.safe) {
    return {
      status: 'UNKNOWN',
      httpStatus: null,
      verificationResult: `Blocked by SSRF Guard: ${ssrfCheck.reason}`,
      reason: 'SSRF policy violation prevented outbound verification',
    };
  }

  // 2. Fetch the source page with safe headers, timeout, size limit, and manual redirect validation
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

  try {
    let currentUrl = sourceUrl;
    let res: Response | null = null;
    let hopCount = 0;
    const maxHops = 5;

    while (hopCount <= maxHops) {
      // Validate every hop against socket-level SSRF rules
      const hopCheck = await validateCrawlerUrl(currentUrl, undefined, allowLocalTest);
      if (!hopCheck.safe) {
        clearTimeout(timeoutId);
        return {
          status: 'UNKNOWN',
          httpStatus: null,
          verificationResult: `Blocked by SSRF Guard on redirect hop (${currentUrl}): ${hopCheck.reason}`,
          reason: 'SSRF policy violation prevented redirect traversal',
        };
      }

      res = await fetch(currentUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'GrowthPilot-BacklinkBot/1.0 (+https://growthpilot.dev/bot)',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        redirect: 'manual',
      });

      // Handle HTTP redirects manually to enforce SSRF validation at every step
      if ([301, 302, 303, 307, 308].includes(res.status)) {
        const location = res.headers.get('location');
        if (!location) {
          break; // Malformed redirect header, treat current response as final
        }
        try {
          currentUrl = new URL(location, currentUrl).toString();
          hopCount++;
          if (hopCount > maxHops) {
            clearTimeout(timeoutId);
            return {
              status: 'UNKNOWN',
              httpStatus: res.status,
              verificationResult: `Maximum redirect hops (${maxHops}) exceeded.`,
              reason: 'Too many redirects',
            };
          }
          continue;
        } catch {
          break; // Invalid redirect URL
        }
      }

      break;
    }

    clearTimeout(timeoutId);

    if (!res) {
      return {
        status: 'UNKNOWN',
        httpStatus: null,
        verificationResult: 'Failed to establish connection to source URL',
        reason: 'Connection failure',
      };
    }

    const httpStatus = res.status;

    // 3. Handle Transient Errors (429, 500, 502, 503, 504) -> MUST NOT be marked LOST
    if ([429, 500, 502, 503, 504].includes(httpStatus)) {
      return {
        status: 'UNKNOWN',
        httpStatus,
        verificationResult: `Transient HTTP ${httpStatus} received. Link status preserved.`,
        reason: `Server returned temporary status code ${httpStatus}`,
      };
    }

    // 4. Handle Definite Not Found / Gone (404, 410) -> LOST
    if (httpStatus === 404 || httpStatus === 410) {
      return {
        status: 'LOST',
        httpStatus,
        verificationResult: `Source page returned HTTP ${httpStatus} Not Found.`,
        reason: `Source page is no longer accessible (${httpStatus})`,
      };
    }

    // 5. Handle Other Non-200 Codes
    if (!res.ok) {
      return {
        status: 'UNKNOWN',
        httpStatus,
        verificationResult: `HTTP ${httpStatus} returned from source page.`,
        reason: `HTTP ${httpStatus} error`,
      };
    }

    // 6. Read and limit HTML body size (max 4MB)
    const text = await res.text();
    const html = text.slice(0, 4 * 1024 * 1024);

    // 7. Parse HTML with Cheerio to search for matching outbound links
    const $ = cheerio.load(html);
    const targetNormalized = normalizeUrlForComparison(targetUrl);
    if (!targetNormalized) {
      return {
        status: 'UNKNOWN',
        httpStatus,
        verificationResult: 'Invalid target URL format for comparison.',
        reason: 'Malformed target URL',
      };
    }

    let linkFound = false;
    let extractedRel = 'dofollow';
    let extractedAnchor = '';

    $('a').each((_, elem) => {
      if (linkFound) return; // already found match

      const href = $(elem).attr('href');
      if (!href) return;

      let hrefNormalized: { host: string; path: string; full: string } | null = null;
      try {
        const resolvedHref = new URL(href, sourceUrl).toString();
        hrefNormalized = normalizeUrlForComparison(resolvedHref);
      } catch {
        return;
      }

      if (hrefNormalized && hrefNormalized.full === targetNormalized.full) {
        linkFound = true;
        const rel = $(elem).attr('rel');
        if (rel) {
          const lowerRel = rel.toLowerCase();
          if (lowerRel.includes('sponsored')) extractedRel = 'sponsored';
          else if (lowerRel.includes('ugc')) extractedRel = 'ugc';
          else if (lowerRel.includes('nofollow')) extractedRel = 'nofollow';
          else extractedRel = 'dofollow';
        } else {
          extractedRel = 'dofollow';
        }

        const rawText = $(elem).text().trim();
        if (rawText) {
          extractedAnchor = rawText;
        } else {
          const imgAlt = $(elem).find('img').attr('alt');
          extractedAnchor = imgAlt ? `[Image: ${imgAlt.trim()}]` : '[Image: (no alt)]';
        }
      }
    });

    if (linkFound) {
      return {
        status: 'ACTIVE',
        httpStatus,
        relAttribute: extractedRel,
        anchorText: extractedAnchor || undefined,
        verificationResult: `Verified active. Link confirmed present in source HTML.`,
        reason: `Link found with rel="${extractedRel}"`,
      };
    } else {
      return {
        status: 'LOST',
        httpStatus,
        verificationResult: `Link not found in source HTML (HTTP ${httpStatus}). Marked LOST.`,
        reason: `Outbound target link ${targetUrl} was removed from ${sourceUrl}`,
      };
    }
  } catch (err: any) {
    clearTimeout(timeoutId);
    // Timeout or network errors -> MUST NOT be marked LOST
    const isTimeout = err.name === 'AbortError' || err.message?.includes('timeout');
    return {
      status: 'UNKNOWN',
      httpStatus: null,
      verificationResult: isTimeout
        ? 'Verification timed out after 10s. Link status preserved.'
        : `Network fetch failed: ${err.message}. Link status preserved.`,
      reason: isTimeout ? 'Request timed out' : `Connection error: ${err.message}`,
    };
  }
}

/**
 * BullMQ Worker instance factory for backlink verification queue.
 */
export function createBacklinkWorker(): Worker<any, BacklinkJobResult> {
  const connection = createWorkerConnection();
  const concurrency = parseInt(process.env.BACKLINK_CONCURRENCY || '2', 10);

  const worker = new Worker<any, BacklinkJobResult>(
    BACKLINK_QUEUE_NAME,
    async (job: Job) => {
      console.log(`[BacklinkWorker] Processing job ${job.id} (${job.name})...`);

      if (job.name === 'VERIFY_BACKLINK') {
        const { backlinkId, organizationId, sourceUrl, targetUrl, allowLocalTest } = job.data;

        const result = await verifyBacklinkOnSource(sourceUrl, targetUrl, Boolean(allowLocalTest));

        await BacklinkRepository.recordVerificationResult({
          backlinkId,
          organizationId,
          status: result.status,
          httpStatus: result.httpStatus,
          relAttribute: result.relAttribute,
          anchorText: result.anchorText,
          verificationResult: result.verificationResult,
          reason: result.reason,
        });

        return {
          backlinkId,
          status: result.status,
          httpStatus: result.httpStatus,
          relAttribute: result.relAttribute,
          message: result.verificationResult,
        };
      }

      if (job.name === 'VERIFY_WEBSITE_BACKLINKS') {
        const { websiteId, organizationId, allowLocalTest } = job.data;

        // Verify website ownership first
        await BacklinkRepository.verifyWebsiteOwnership(websiteId, organizationId);

        // Fetch all backlinks for website
        const backlinks = await prisma.backlink.findMany({
          where: { websiteId, organizationId },
        });

        console.log(`[BacklinkWorker] Verifying ${backlinks.length} backlinks for website ${websiteId}...`);

        let verifiedCount = 0;
        for (const bl of backlinks) {
          try {
            const result = await verifyBacklinkOnSource(bl.sourceUrl, bl.targetUrl, Boolean(allowLocalTest));
            await BacklinkRepository.recordVerificationResult({
              backlinkId: bl.id,
              organizationId,
              status: result.status,
              httpStatus: result.httpStatus,
              relAttribute: result.relAttribute,
              anchorText: result.anchorText,
              verificationResult: result.verificationResult,
              reason: result.reason,
            });
            verifiedCount++;
          } catch (err: any) {
            console.error(`[BacklinkWorker] Error verifying link ${bl.id}:`, err.message);
          }
        }

        return {
          websiteId,
          verifiedCount,
          message: `Successfully verified ${verifiedCount} / ${backlinks.length} backlinks.`,
        };
      }

      throw new Error(`Unsupported job type: ${job.name}`);
    },
    {
      connection,
      concurrency,
    }
  );

  worker.on('completed', (job: Job, result: BacklinkJobResult) => {
    console.log(`[BacklinkWorker] Job ${job.id} completed. Status: ${result?.status || 'DONE'}`);
  });

  worker.on('failed', (job: Job | undefined, err: Error) => {
    console.error(`[BacklinkWorker] Job ${job?.id} failed:`, err.message);
  });

  return worker;
}
