import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { OrganizationRepository } from '../../repositories/organization.repository.js';
import { AuditRepository } from '../../repositories/audit.repository.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { tenantGuard } from '../../common/middleware/tenant.js';
import { requireRoles } from '../../common/middleware/rbac.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';

export const orgRouter = Router();

orgRouter.use(authMiddleware);

// GET /api/v1/organizations (List organizations user belongs to)
orgRouter.get('/', async (req: Request, res: Response) => {
  if (!req.user?.userId) {
    return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
  }

  const orgs = await OrganizationRepository.findAllForUser(req.user.userId);
  return sendSuccess(res, orgs);
});

// POST /api/v1/organizations (Create new organization + assign creator as ORG_ADMIN)
orgRouter.post('/', async (req: Request, res: Response) => {
  const { name, slug, timezone, currency } = req.body;
  if (!name || !slug) {
    return sendError(res, 'VALIDATION_FAILED', 'Organization name and slug are required', 400);
  }

  const existing = await prisma.organization.findUnique({
    where: { slug },
  });
  if (existing) {
    return sendError(res, 'DUPLICATE_SLUG', 'An organization with this slug already exists', 409);
  }

  const newOrg = await OrganizationRepository.createWithAdmin({
    name,
    slug,
    userId: req.user!.userId,
    timezone,
    currency,
  });

  await AuditRepository.log({
    organizationId: newOrg.id,
    actorId: req.user!.userId,
    action: 'ORGANIZATION_CREATED',
    entityType: 'ORGANIZATION',
    entityId: newOrg.id,
    metadata: { name, slug },
  });

  return sendSuccess(res, newOrg, undefined, 201);
});

// GET /api/v1/organizations/:id/members (Enforce tenant boundary)
orgRouter.get('/:id/members', tenantGuard, async (req: Request, res: Response) => {
  const orgId = req.params.id as string;

  const members = await OrganizationRepository.getMembers(orgId);
  const formatted = members.map((m) => ({
    membershipId: m.id,
    userId: m.userId,
    role: m.role,
    status: m.status,
    name: m.user.name,
    email: m.user.email,
    avatarUrl: m.user.avatarUrl,
    joinedAt: m.createdAt,
  }));

  return sendSuccess(res, formatted);
});

// POST /api/v1/organizations/:id/members/invite
orgRouter.post('/:id/members/invite', tenantGuard, requireRoles('ORG_ADMIN'), async (req: Request, res: Response) => {
  const orgId = req.params.id as string;
  const { email, role, name } = req.body;

  if (!email || !role) {
    return sendError(res, 'VALIDATION_FAILED', 'Email and role are required', 400);
  }

  // Find or create invited user
  let user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        name: name || email.split('@')[0],
        passwordHash: 'INVITED_PENDING_ACTIVATION',
        status: 'INVITED',
      },
    });
  }

  const existingMembership = await prisma.membership.findUnique({
    where: {
      organizationId_userId: { organizationId: orgId, userId: user.id },
    },
  });

  if (existingMembership) {
    return sendError(res, 'ALREADY_MEMBER', 'User is already a member of this organization', 409);
  }

  const newMembership = await OrganizationRepository.addMember(orgId, user.id, role);

  await AuditRepository.log({
    organizationId: orgId,
    actorId: req.user!.userId,
    action: 'USER_INVITED',
    entityType: 'MEMBERSHIP',
    entityId: newMembership.id,
    metadata: { invitedEmail: email, role },
  });

  return sendSuccess(res, { message: 'Member invited successfully', membership: newMembership }, undefined, 201);
});

// GET /api/v1/organizations/brands/all
orgRouter.get('/brands/all', async (req: Request, res: Response) => {
  const orgId = req.user?.organizationId;
  if (!orgId) {
    return sendError(res, 'BAD_REQUEST', 'No active organization selected', 400);
  }

  const brands = await prisma.brand.findMany({
    where: { organizationId: orgId },
    include: { websites: true },
    orderBy: { createdAt: 'desc' },
  });

  return sendSuccess(res, brands);
});

// POST /api/v1/organizations/brands/create
orgRouter.post('/brands/create', requireRoles('ORG_ADMIN', 'MARKETING_MANAGER'), async (req: Request, res: Response) => {
  const { name, market, language, tags } = req.body;
  if (!name) {
    return sendError(res, 'VALIDATION_FAILED', 'Brand name is required', 400);
  }

  const orgId = req.user?.organizationId;
  if (!orgId) {
    return sendError(res, 'BAD_REQUEST', 'No active organization selected', 400);
  }

  const newBrand = await prisma.brand.create({
    data: {
      organizationId: orgId,
      name,
      market: market || 'Global',
      language: language || 'en',
      tags: tags || [],
    },
  });

  return sendSuccess(res, newBrand, undefined, 201);
});
