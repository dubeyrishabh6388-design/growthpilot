import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response.js';

export const ROLES = {
  PLATFORM_OWNER: 'PLATFORM_OWNER',
  ORG_ADMIN: 'ORG_ADMIN',
  MARKETING_MANAGER: 'MARKETING_MANAGER',
  SEO_SPECIALIST: 'SEO_SPECIALIST',
  CONTENT_MANAGER: 'CONTENT_MANAGER',
  SOCIAL_MANAGER: 'SOCIAL_MANAGER',
  PAID_ADS_SPECIALIST: 'PAID_ADS_SPECIALIST',
  ANALYST: 'ANALYST',
  APPROVER: 'APPROVER',
  EXECUTIVE_VIEWER: 'EXECUTIVE_VIEWER',
} as const;

export type Role = keyof typeof ROLES;

/**
 * Middleware that restricts route access to specified roles.
 * Admins and Platform Owners always pass.
 */
export function requireRoles(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }

    const { role } = req.user;
    if (role === ROLES.PLATFORM_OWNER || role === ROLES.ORG_ADMIN) {
      return next();
    }

    if (!allowedRoles.includes(role)) {
      return sendError(
        res,
        'FORBIDDEN',
        `Access denied. Role '${role}' lacks required permissions for this action.`,
        403
      );
    }

    next();
  };
}
