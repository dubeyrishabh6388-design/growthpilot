import { Request, Response, NextFunction } from 'express';
import { prisma } from '../../config/database.js';
import { sendError } from '../utils/response.js';

/**
 * Tenant Isolation Middleware
 * Prevents horizontal privilege escalation across organizations.
 * Ensures the requesting user belongs to the requested organization.
 */
export async function tenantGuard(req: Request, res: Response, next: NextFunction) {
  const requestingUser = req.user;
  if (!requestingUser) {
    return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
  }

  // Extract requested organizationId from params, headers, query, or body
  const rawTargetOrgId =
    req.params.organizationId ||
    req.params.orgId ||
    req.params.id ||
    (req.headers['x-organization-id'] as string) ||
    (req.query.organizationId as string) ||
    req.body?.organizationId;

  const targetOrgId = Array.isArray(rawTargetOrgId) ? rawTargetOrgId[0] : rawTargetOrgId;

  // If no specific organization is targeted by ID, default to the user's active organization
  if (!targetOrgId) {
    return next();
  }

  // Fast path: matches token's current active organization
  if (requestingUser.organizationId === targetOrgId) {
    return next();
  }

  // Deep check: verify database membership
  try {
    const membership = await prisma.membership.findUnique({
      where: {
        organizationId_userId: {
          organizationId: targetOrgId,
          userId: requestingUser.userId,
        },
      },
    });

    if (!membership || membership.status !== 'ACTIVE') {
      return sendError(
        res,
        'FORBIDDEN_CROSS_TENANT',
        'Access denied: You do not have permission to access resources in this organization',
        403
      );
    }

    next();
  } catch (error) {
    console.error('[TenantGuard] Error verifying tenant access:', error);
    return sendError(res, 'INTERNAL_ERROR', 'Failed to verify organization authorization', 500);
  }
}
