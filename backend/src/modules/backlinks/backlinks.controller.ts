import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';
import { BacklinkRepository } from '../../repositories/backlink.repository.js';
import { addBacklinkVerificationJob, addWebsiteBacklinkVerificationJob } from '../../queues/backlink.queue.js';
import { DataForSeoBacklinkAdapter } from '../../services/dataforseo-backlink.adapter.js';

export const backlinksRouter = Router();

backlinksRouter.use(authMiddleware);

/**
 * Robust CSV parser that handles quotes, delimiters, and optional headers
 */
export function parseBacklinkCsv(csvText: string): Array<{
  sourceUrl: string;
  targetUrl: string;
  anchorText?: string;
  attributes?: string[];
}> {
  if (!csvText || typeof csvText !== 'string') return [];
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];

  const parseRow = (row: string): string[] => {
    const fields: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const char = row[i];
      if (char === '"') {
        if (inQuotes && row[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        fields.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    fields.push(current.trim());
    return fields;
  };

  let startIndex = 0;
  const firstRow = parseRow(lines[0]).map((f) => f.toLowerCase());
  let sourceIdx = 0;
  let targetIdx = 1;
  let anchorIdx = 2;
  let relIdx = 3;

  const isHeader = firstRow.some(
    (f) => f.includes('source') || f.includes('target') || f.includes('url') || f.includes('anchor')
  );

  if (isHeader) {
    startIndex = 1;
    const sIdx = firstRow.findIndex((f) => f.includes('source'));
    const tIdx = firstRow.findIndex((f) => f.includes('target'));
    const aIdx = firstRow.findIndex((f) => f.includes('anchor'));
    const rIdx = firstRow.findIndex((f) => f.includes('rel') || f.includes('attr'));
    if (sIdx !== -1) sourceIdx = sIdx;
    if (tIdx !== -1) targetIdx = tIdx;
    if (aIdx !== -1) anchorIdx = aIdx;
    if (rIdx !== -1) relIdx = rIdx;
  }

  const results: Array<{
    sourceUrl: string;
    targetUrl: string;
    anchorText?: string;
    attributes?: string[];
  }> = [];

  for (let i = startIndex; i < lines.length; i++) {
    const cols = parseRow(lines[i]);
    const sourceUrl = cols[sourceIdx]?.replace(/^["']|["']$/g, '').trim();
    const targetUrl = cols[targetIdx]?.replace(/^["']|["']$/g, '').trim();
    const anchorText = cols[anchorIdx]?.replace(/^["']|["']$/g, '').trim();
    const rel = cols[relIdx]?.replace(/^["']|["']$/g, '').trim();

    if (sourceUrl && targetUrl && (sourceUrl.startsWith('http://') || sourceUrl.startsWith('https://'))) {
      results.push({
        sourceUrl,
        targetUrl,
        anchorText: anchorText || undefined,
        attributes: rel ? [rel.toLowerCase()] : ['dofollow'],
      });
    }
  }

  return results;
}

// GET /api/v1/websites/:id/backlinks (Strict Tenant Isolation)
backlinksRouter.get('/websites/:id/backlinks', async (req: Request, res: Response) => {
  const websiteId = req.params.id as string;
  const organizationId = req.user!.organizationId;

  const status = req.query.status as string | undefined;
  const attribute = req.query.attribute as string | undefined;
  const search = req.query.search as string | undefined;
  const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;

  try {
    const result = await BacklinkRepository.list({
      websiteId,
      organizationId,
      status,
      attribute,
      search,
      page,
      limit,
    });
    return sendSuccess(res, result);
  } catch (err: any) {
    if (err.statusCode === 404 || err.code === 'WEBSITE_NOT_FOUND') {
      return sendError(res, 'WEBSITE_NOT_FOUND', 'Website not found or does not belong to your organization', 404);
    }
    return sendError(res, 'INTERNAL_SERVER_ERROR', err.message, 500);
  }
});

// GET /api/v1/websites/:id/backlinks/analytics (Strict Tenant Isolation)
backlinksRouter.get('/websites/:id/backlinks/analytics', async (req: Request, res: Response) => {
  const websiteId = req.params.id as string;
  const organizationId = req.user!.organizationId;

  try {
    const analytics = await BacklinkRepository.getAnalytics(websiteId, organizationId);
    return sendSuccess(res, analytics);
  } catch (err: any) {
    if (err.statusCode === 404 || err.code === 'WEBSITE_NOT_FOUND') {
      return sendError(res, 'WEBSITE_NOT_FOUND', 'Website not found or does not belong to your organization', 404);
    }
    return sendError(res, 'INTERNAL_SERVER_ERROR', err.message, 500);
  }
});

// POST /api/v1/backlinks/import & POST /api/v1/import (CSV / JSON Bulk Import)
const handleImport = async (req: Request, res: Response) => {
  const { websiteId, csvData, items } = req.body;
  const organizationId = req.user!.organizationId;

  if (!websiteId) {
    return sendError(res, 'VALIDATION_FAILED', 'websiteId is required', 400);
  }

  let itemsToIngest: Array<{
    sourceUrl: string;
    targetUrl: string;
    anchorText?: string;
    attributes?: string[];
  }> = [];

  if (Array.isArray(items) && items.length > 0) {
    itemsToIngest = items;
  } else if (typeof csvData === 'string' && csvData.trim()) {
    itemsToIngest = parseBacklinkCsv(csvData);
  } else {
    return sendError(res, 'VALIDATION_FAILED', 'Either valid csvData or items array is required', 400);
  }

  try {
    const importResult = await BacklinkRepository.importBatch(websiteId, organizationId, itemsToIngest);
    return sendSuccess(res, {
      message: `Successfully processed ${itemsToIngest.length} records (${importResult.importedCount} created, ${importResult.updatedCount} updated, ${importResult.skippedCount} skipped)`,
      ...importResult,
    });
  } catch (err: any) {
    if (err.statusCode === 404 || err.code === 'WEBSITE_NOT_FOUND') {
      return sendError(res, 'WEBSITE_NOT_FOUND', 'Website not found or does not belong to your organization', 404);
    }
    return sendError(res, 'INTERNAL_SERVER_ERROR', err.message, 500);
  }
};

backlinksRouter.post('/backlinks/import', handleImport);
backlinksRouter.post('/import', handleImport);

// POST /api/v1/websites/:id/backlinks/verify (Trigger Verification Queue)
backlinksRouter.post('/websites/:id/backlinks/verify', async (req: Request, res: Response) => {
  const websiteId = req.params.id as string;
  const organizationId = req.user!.organizationId;
  const { backlinkId, allowLocalTest } = req.body || {};

  try {
    await BacklinkRepository.verifyWebsiteOwnership(websiteId, organizationId);

    if (backlinkId) {
      const bl = await prisma.backlink.findFirst({
        where: { id: backlinkId, websiteId, organizationId },
      });
      if (!bl) {
        return sendError(res, 'NOT_FOUND', 'Backlink record not found', 404);
      }
      await addBacklinkVerificationJob({
        backlinkId: bl.id,
        organizationId,
        websiteId,
        sourceUrl: bl.sourceUrl,
        targetUrl: bl.targetUrl,
        expectedAnchor: bl.anchorText,
        allowLocalTest: Boolean(allowLocalTest),
      });
      return sendSuccess(res, {
        message: 'Backlink verification job queued successfully',
        backlinkId: bl.id,
      });
    }

    // Trigger full website backlink verification
    await addWebsiteBacklinkVerificationJob({
      websiteId,
      organizationId,
      allowLocalTest: Boolean(allowLocalTest),
    });

    return sendSuccess(res, {
      message: 'Website backlink verification job queued successfully for all tracked links',
      websiteId,
    });
  } catch (err: any) {
    if (err.statusCode === 404 || err.code === 'WEBSITE_NOT_FOUND') {
      return sendError(res, 'WEBSITE_NOT_FOUND', 'Website not found or does not belong to your organization', 404);
    }
    return sendError(res, 'INTERNAL_SERVER_ERROR', err.message, 500);
  }
});

// POST /api/v1/websites/:id/backlinks/fetch-provider (DataForSEO Integration)
backlinksRouter.post('/websites/:id/backlinks/fetch-provider', async (req: Request, res: Response) => {
  const websiteId = req.params.id as string;
  const organizationId = req.user!.organizationId;

  try {
    const site = await BacklinkRepository.verifyWebsiteOwnership(websiteId, organizationId);
    const adapter = new DataForSeoBacklinkAdapter();

    if (!adapter.isConfigured()) {
      return sendError(
        res,
        'DATA_PROVIDER_NOT_CONFIGURED',
        'DataForSEO provider credentials (DATAFORSEO_LOGIN / DATAFORSEO_PASSWORD) are not configured. Please use CSV import or supply API keys.',
        400
      );
    }

    const providerResult = await adapter.fetchBacklinks(site.domain);
    if (!providerResult.success) {
      return sendError(
        res,
        providerResult.code || 'DATA_PROVIDER_ERROR',
        providerResult.message || 'Failed to fetch backlinks from provider',
        502
      );
    }

    const importResult = await BacklinkRepository.importBatch(
      websiteId,
      organizationId,
      providerResult.items.map((i) => ({
        sourceUrl: i.sourceUrl,
        targetUrl: i.targetUrl,
        anchorText: i.anchorText,
        attributes: i.attributes,
        provider: 'DATAFORSEO',
      }))
    );

    return sendSuccess(res, {
      message: `Fetched ${providerResult.items.length} backlinks from DataForSEO`,
      providerCount: providerResult.items.length,
      ...importResult,
    });
  } catch (err: any) {
    if (err.statusCode === 404 || err.code === 'WEBSITE_NOT_FOUND') {
      return sendError(res, 'WEBSITE_NOT_FOUND', 'Website not found or does not belong to your organization', 404);
    }
    return sendError(res, 'INTERNAL_SERVER_ERROR', err.message, 500);
  }
});

// DELETE /api/v1/backlinks/:id
const handleDeleteBacklink = async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const organizationId = req.user!.organizationId;

  try {
    await BacklinkRepository.delete(id, organizationId);
    return sendSuccess(res, { message: 'Backlink deleted successfully' });
  } catch (err: any) {
    if (err.statusCode === 404 || err.code === 'NOT_FOUND') {
      return sendError(res, 'NOT_FOUND', 'Backlink not found or does not belong to your organization', 404);
    }
    return sendError(res, 'INTERNAL_SERVER_ERROR', err.message, 500);
  }
};

backlinksRouter.delete('/backlinks/:id', handleDeleteBacklink);
backlinksRouter.delete('/:id', handleDeleteBacklink);

// GET /api/v1/outreach-prospects
backlinksRouter.get('/outreach-prospects', async (req: Request, res: Response) => {
  const prospects = await prisma.outreachProspect.findMany({
    where: {
      website: { organizationId: req.user!.organizationId },
    },
    include: { website: true },
    orderBy: { createdAt: 'desc' },
  });
  return sendSuccess(res, prospects);
});

// POST /api/v1/outreach-prospects
backlinksRouter.post('/outreach-prospects', async (req: Request, res: Response) => {
  const { websiteId, domain, contactName, contactEmail, stage, notes } = req.body;
  if (!websiteId || !domain) {
    return sendError(res, 'VALIDATION_FAILED', 'websiteId and domain are required', 400);
  }

  // Check website ownership
  const site = await prisma.website.findFirst({
    where: { id: websiteId, organizationId: req.user!.organizationId },
  });
  if (!site) {
    return sendError(res, 'NOT_FOUND', 'Website not found or does not belong to your organization', 404);
  }

  const newProspect = await prisma.outreachProspect.create({
    data: {
      websiteId,
      domain,
      contactName: contactName || '',
      contactEmail: contactEmail || '',
      stage: stage || 'IDENTIFIED',
      ownerId: req.user!.userId,
      nextActionDate: new Date(Date.now() + 7 * 86400000),
      notes: notes || '',
    },
  });

  return sendSuccess(res, newProspect, undefined, 201);
});
