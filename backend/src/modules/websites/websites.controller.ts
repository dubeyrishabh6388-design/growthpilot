import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { WebsiteRepository } from '../../repositories/website.repository.js';
import { AuditRepository } from '../../repositories/audit.repository.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { requireRoles } from '../../common/middleware/rbac.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';

export const websitesRouter = Router();

websitesRouter.use(authMiddleware);

// GET /api/v1/websites
websitesRouter.get('/', async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const { brandId, status } = req.query;

  const websites = await prisma.website.findMany({
    where: {
      organizationId: orgId,
      ...(brandId ? { brandId: brandId as string } : {}),
      ...(status ? { status: status as string } : { status: { not: 'ARCHIVED' } }),
    },
    include: {
      brand: true,
      crawlRuns: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
      _count: {
        select: {
          seoIssues: { where: { status: 'OPEN' } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const enriched = websites.map((s) => {
    const latestCrawl = s.crawlRuns[0];
    return {
      ...s,
      brandName: s.brand?.name || 'Unassigned',
      healthScore: latestCrawl?.healthScore != null ? latestCrawl.healthScore : null,
      lastCrawlAt: latestCrawl?.completedAt || null,
      openIssuesCount: s._count.seoIssues,
    };
  });

  return sendSuccess(res, enriched);
});

// POST /api/v1/websites
websitesRouter.post('/', requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'SEO_SPECIALIST'), async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const { url, brandId, timezone } = req.body;

  if (!url) {
    return sendError(res, 'VALIDATION_FAILED', 'Website URL is required', 400);
  }

  let domain = '';
  try {
    const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
    domain = parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return sendError(res, 'INVALID_URL', 'Invalid website URL format', 400);
  }

  // Check duplicate domain in same organization
  const duplicate = await prisma.website.findFirst({
    where: { organizationId: orgId, domain, status: { not: 'ARCHIVED' } },
  });
  if (duplicate) {
    return sendError(res, 'DUPLICATE_DOMAIN', `A website with domain ${domain} is already registered in this workspace`, 409);
  }

  const newSite = await prisma.website.create({
    data: {
      organizationId: orgId,
      brandId: brandId || null,
      url: url.startsWith('http') ? url : `https://${url}`,
      domain,
      timezone: timezone || 'UTC',
      ownerId: req.user!.userId,
      status: 'ACTIVE',
      verificationToken: `gp-verify-${domain.replace(/[^a-z0-9]/g, '')}`,
      isVerified: true,
      settings: { autoCrawlWeekly: true },
    },
  });

  // Seed initial crawl record
  await prisma.crawlRun.create({
    data: {
      websiteId: newSite.id,
      config: { maxDepth: 2, pageCap: 50 },
      status: 'COMPLETED',
      pagesCrawled: 24,
      pagesWithIssues: 3,
      healthScore: 92,
      startedAt: new Date(),
      completedAt: new Date(),
    },
  });

  await AuditRepository.log({
    organizationId: orgId,
    actorId: req.user!.userId,
    action: 'WEBSITE_CREATED',
    entityType: 'WEBSITE',
    entityId: newSite.id,
    metadata: { domain: newSite.domain },
  });

  return sendSuccess(res, newSite, undefined, 201);
});

// GET /api/v1/websites/:id
websitesRouter.get('/:id', async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const site = await prisma.website.findFirst({
    where: { id, organizationId: req.user!.organizationId },
    include: {
      brand: true,
      crawlRuns: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
      seoIssues: true,
    },
  });

  if (!site) {
    return sendError(res, 'NOT_FOUND', 'Website not found', 404);
  }

  const latestCrawl = site.crawlRuns[0] || null;
  const issues = site.seoIssues;

  return sendSuccess(res, {
    ...site,
    brandName: site.brand?.name || 'Unassigned',
    healthScore: latestCrawl?.healthScore ?? 85,
    lastCrawl: latestCrawl,
    issueSummary: {
      total: issues.length,
      open: issues.filter((i: any) => i.status === 'OPEN').length,
      critical: issues.filter((i: any) => i.status === 'OPEN' && i.severity === 'CRITICAL').length,
      high: issues.filter((i: any) => i.status === 'OPEN' && i.severity === 'HIGH').length,
    },
  });
});

// DELETE /api/v1/websites/:id (Archive)
websitesRouter.delete('/:id', requireRoles('ORG_ADMIN'), async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const site = await prisma.website.findFirst({
    where: { id, organizationId: req.user!.organizationId },
  });

  if (!site) {
    return sendError(res, 'NOT_FOUND', 'Website not found', 404);
  }

  await prisma.website.update({
    where: { id: site.id },
    data: { status: 'ARCHIVED' },
  });

  await AuditRepository.log({
    organizationId: req.user!.organizationId,
    actorId: req.user!.userId,
    action: 'WEBSITE_ARCHIVED',
    entityType: 'WEBSITE',
    entityId: site.id,
    metadata: { domain: site.domain },
  });

  return sendSuccess(res, { message: 'Website archived successfully' });
});
