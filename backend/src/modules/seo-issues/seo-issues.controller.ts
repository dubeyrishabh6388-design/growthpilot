import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { AuditRepository } from '../../repositories/audit.repository.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { requireRoles } from '../../common/middleware/rbac.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';

export const seoIssuesRouter = Router();

seoIssuesRouter.use(authMiddleware);

// GET /api/v1/seo-issues
seoIssuesRouter.get('/', async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const { websiteId, severity, status, ruleKey } = req.query;

  const issues = await prisma.seoIssue.findMany({
    where: {
      website: { organizationId: orgId },
      ...(websiteId ? { websiteId: websiteId as string } : {}),
      ...(severity ? { severity: severity as string } : {}),
      ...(status ? { status: status as string } : {}),
      ...(ruleKey ? { ruleKey: ruleKey as string } : {}),
    },
    include: {
      website: true,
      owner: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { severity: 'asc' },
  });

  const enriched = issues.map((i) => ({
    ...i,
    websiteDomain: i.website?.domain || 'Unknown',
    ownerName: i.owner?.name || 'Unassigned',
  }));

  return sendSuccess(res, enriched);
});

// GET /api/v1/seo-issues/:id
seoIssuesRouter.get('/:id', async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const issue = await prisma.seoIssue.findFirst({
    where: {
      id,
      website: { organizationId: req.user!.organizationId },
    },
    include: {
      website: true,
      owner: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  if (!issue) {
    return sendError(res, 'NOT_FOUND', 'SEO issue not found', 404);
  }

  return sendSuccess(res, {
    ...issue,
    websiteDomain: issue.website?.domain,
    ownerName: issue.owner?.name || 'Unassigned',
  });
});

// PATCH /api/v1/seo-issues/:id
seoIssuesRouter.patch('/:id', requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'SEO_SPECIALIST'), async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const issue = await prisma.seoIssue.findFirst({
    where: {
      id,
      website: { organizationId: req.user!.organizationId },
    },
  });

  if (!issue) {
    return sendError(res, 'NOT_FOUND', 'SEO issue not found', 404);
  }

  const { status, ownerId, dueDate } = req.body;
  const updated = await prisma.seoIssue.update({
    where: { id: issue.id },
    data: {
      ...(status ? { status } : {}),
      ...(ownerId !== undefined ? { ownerId } : {}),
      ...(dueDate ? { dueDate: new Date(dueDate) } : {}),
    },
  });

  return sendSuccess(res, updated);
});

// POST /api/v1/seo-issues/:id/create-task
seoIssuesRouter.post('/:id/create-task', requireRoles('ORG_ADMIN', 'MARKETING_MANAGER', 'SEO_SPECIALIST'), async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const issue = await prisma.seoIssue.findFirst({
    where: {
      id,
      website: { organizationId: req.user!.organizationId },
    },
    include: { website: true },
  });

  if (!issue) {
    return sendError(res, 'NOT_FOUND', 'SEO issue not found', 404);
  }

  const orgId = req.user!.organizationId;

  const result = await prisma.$transaction(async (tx) => {
    const newTask = await tx.task.create({
      data: {
        organizationId: orgId,
        title: `Resolve SEO: ${issue.ruleKey} on ${issue.website?.domain || 'site'}`,
        description: `Recommendation: ${issue.recommendation}\nTarget URL: ${issue.url}`,
        status: 'TODO',
        priority: issue.severity === 'CRITICAL' ? 'URGENT' : issue.severity === 'HIGH' ? 'HIGH' : 'MEDIUM',
        ownerId: req.user!.userId,
        assigneeId: issue.ownerId || req.user!.userId,
        dueAt: issue.dueDate || new Date(Date.now() + 7 * 86400000),
        labels: ['SEO', issue.severity],
        linkedEntityType: 'SEO_ISSUE',
        linkedEntityId: issue.id,
      },
    });

    await tx.seoIssue.update({
      where: { id: issue.id },
      data: {
        taskId: newTask.id,
        status: 'IN_PROGRESS',
      },
    });

    return newTask;
  });

  await AuditRepository.log({
    organizationId: orgId,
    actorId: req.user!.userId,
    action: 'TASK_CREATED_FROM_SEO_ISSUE',
    entityType: 'TASK',
    entityId: result.id,
    metadata: { issueId: issue.id },
  });

  return sendSuccess(res, result, undefined, 201);
});
