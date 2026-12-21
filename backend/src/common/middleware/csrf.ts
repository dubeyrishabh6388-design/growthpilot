import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response.js';

export const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:4000',
  'http://127.0.0.1:4000',
];

if (process.env.FRONTEND_URL) {
  ALLOWED_ORIGINS.push(process.env.FRONTEND_URL);
}
if (process.env.ALLOWED_ORIGINS) {
  const extra = process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean);
  ALLOWED_ORIGINS.push(...extra);
}

/**
 * CSRF Protection Middleware for cookie-authenticated endpoints.
 * Validates:
 * 1. Strict custom header presence (X-Requested-With: XMLHttpRequest or X-GrowthPilot-CSRF: 1)
 * 2. Origin / Referer validation against explicit allowlist
 * 3. Prevention of bypasses when Origin/Referer are suppressed
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction) {
  // If no refresh token cookie is present (e.g. pure JSON payload from programmatic clients), skip
  if (!req.cookies?.gp_refresh_token) {
    return next();
  }

  // 1. Mandatory Custom Header Check for all cookie-authenticated requests
  const reqWith = req.headers['x-requested-with'];
  const gpCsrf = req.headers['x-growthpilot-csrf'];

  const isValidCustomHeader =
    reqWith === 'XMLHttpRequest' || gpCsrf === '1';

  if (!isValidCustomHeader) {
    return sendError(
      res,
      'CSRF_VALIDATION_FAILED',
      'Missing or invalid required CSRF header. Must provide X-Requested-With: XMLHttpRequest or X-GrowthPilot-CSRF: 1',
      403
    );
  }

  // 2. Validate Origin if present
  const origin = req.headers.origin;
  if (origin) {
    const isOriginAllowed = ALLOWED_ORIGINS.some(
      (allowed) =>
        origin.toLowerCase() === allowed.toLowerCase() ||
        origin.toLowerCase().startsWith(allowed.toLowerCase())
    );
    if (!isOriginAllowed) {
      return sendError(
        res,
        'CSRF_VALIDATION_FAILED',
        `Origin '${origin}' is not authorized for cookie operations`,
        403
      );
    }
  }

  // 3. When Origin is absent, validate Referer if present
  const referer = req.headers.referer;
  if (!origin && referer) {
    const isRefererAllowed = ALLOWED_ORIGINS.some((allowed) =>
      referer.toLowerCase().startsWith(allowed.toLowerCase())
    );
    if (!isRefererAllowed) {
      return sendError(
        res,
        'CSRF_VALIDATION_FAILED',
        `Referer '${referer}' is not authorized for cookie operations`,
        403
      );
    }
  }

  // 4. Safe pass: valid custom header and any present origin/referer verified
  next();
}
