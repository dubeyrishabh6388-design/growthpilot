import { Router, Request, Response, CookieOptions } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../../config/database.js';
import { UserRepository } from '../../repositories/user.repository.js';
import { AuditRepository } from '../../repositories/audit.repository.js';
import { hashPassword, verifyPassword, hashToken } from '../../common/utils/crypto.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  authMiddleware,
} from '../../common/middleware/auth.js';
import { csrfProtection } from '../../common/middleware/csrf.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';
import { authLimiter } from '../../common/middleware/rate-limiter.js';

export const authRouter = Router();

export function getRefreshTokenCookieOptions(rememberSession: boolean = true): CookieOptions {
  const isProduction = process.env.NODE_ENV === 'production';
  const options: CookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    path: '/',
  };

  if (rememberSession) {
    options.maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days in ms
  }
  return options;
}

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  rememberSession: z.boolean().optional(),
});

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2),
  organizationName: z.string().optional(),
});

// POST /api/v1/auth/register
authRouter.post('/register', authLimiter, async (req: Request, res: Response) => {
  const result = RegisterSchema.safeParse(req.body);
  if (!result.success) {
    return sendError(res, 'VALIDATION_FAILED', 'Invalid registration payload', 400, result.error.errors);
  }

  const { email, password, name, organizationName } = result.data;
  const existing = await UserRepository.findByEmail(email);
  if (existing) {
    return sendError(res, 'USER_EXISTS', 'A user with this email address already exists', 409);
  }

  const passwordHash = await hashPassword(password);
  const user = await UserRepository.create({
    email,
    passwordHash,
    name,
  });

  const defaultOrgId = 'org-growthpilot-demo-01';
  let orgId = defaultOrgId;

  if (organizationName) {
    const slug = organizationName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const newOrg = await prisma.organization.create({
      data: {
        name: organizationName,
        slug: `${slug}-${Date.now().toString(36)}`,
        status: 'ACTIVE',
      },
    });
    orgId = newOrg.id;
  }

  await prisma.membership.create({
    data: {
      organizationId: orgId,
      userId: user.id,
      role: 'ORG_ADMIN',
      status: 'ACTIVE',
    },
  });

  const authUserPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    organizationId: orgId,
    role: 'ORG_ADMIN',
  };

  const accessToken = signAccessToken(authUserPayload);
  const tokenId = uuidv4();
  const family = uuidv4();
  const refreshToken = signRefreshToken({
    userId: user.id,
    tokenId,
    family,
  });

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await UserRepository.createRefreshToken({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    family,
    expiresAt,
  });

  res.cookie('gp_refresh_token', refreshToken, getRefreshTokenCookieOptions(true));

  return sendSuccess(res, {
    token: accessToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: 'ORG_ADMIN',
      organizationId: orgId,
    },
  }, undefined, 201);
});

// POST /api/v1/auth/login
authRouter.post('/login', authLimiter, async (req: Request, res: Response) => {
  const result = LoginSchema.safeParse(req.body);
  if (!result.success) {
    return sendError(res, 'VALIDATION_FAILED', 'Invalid email or password payload', 400, result.error.errors);
  }

  const { email, password } = result.data;
  const user = await UserRepository.findByEmail(email);

  if (!user || (process.env.GP_FREE_HOST === 'true' && (user.id !== process.env.REEL_OWNER_ID ||
      !user.memberships.some(m => m.organizationId === process.env.REEL_ORG_ID && m.status === 'ACTIVE')))) {
    return sendError(res, 'INVALID_CREDENTIALS', 'Invalid email or password', 401);
  }

  const isPasswordValid = await verifyPassword(password, user.passwordHash);
  if (!isPasswordValid) {
    return sendError(res, 'INVALID_CREDENTIALS', 'Invalid email or password', 401);
  }

  // Find user's active membership
  const membership = user.memberships.find((m) => m.status === 'ACTIVE');
  const org = membership?.organization || null;

  const authUserPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    organizationId: membership?.organizationId || '',
    role: membership?.role || 'EXECUTIVE_VIEWER',
  };

  const accessToken = signAccessToken(authUserPayload);

  // Generate Refresh Token with Family tracking for rotation and reuse detection
  const tokenId = uuidv4();
  const family = uuidv4();
  const refreshToken = signRefreshToken({
    userId: user.id,
    tokenId,
    family,
  });

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await UserRepository.createRefreshToken({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    family,
    expiresAt,
  });

  // Record audit log
  if (membership?.organizationId) {
    await AuditRepository.log({
      organizationId: membership.organizationId,
      actorId: user.id,
      action: 'USER_LOGGED_IN',
      entityType: 'USER',
      entityId: user.id,
      outcome: 'SUCCESS',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { email: user.email },
    });
  }

  // Set secure HttpOnly cookie
  const rememberSession = result.data.rememberSession !== false;
  const cookieOpts = getRefreshTokenCookieOptions(rememberSession);
  console.log('[AUTH LOGIN SUCCESS] Setting gp_refresh_token with options:', cookieOpts);
  res.cookie('gp_refresh_token', refreshToken, cookieOpts);

  const isBrowserTransport = req.headers['x-auth-transport'] === 'cookie';

  return sendSuccess(res, {
    token: accessToken,
    ...(isBrowserTransport ? {} : { refreshToken }),
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      role: authUserPayload.role,
      organization: org ? { id: org.id, name: org.name, slug: org.slug } : null,
    },
  });
});

// GET /api/v1/auth/me
authRouter.get('/me', authMiddleware, async (req: Request, res: Response) => {
  if (!req.user?.userId) {
    return sendError(res, 'UNAUTHORIZED', 'Not authenticated', 401);
  }

  const user = await UserRepository.findById(req.user.userId);
  if (!user) {
    return sendError(res, 'NOT_FOUND', 'User record not found', 404);
  }

  const membership = user.memberships.find((m) => m.organizationId === req.user?.organizationId);
  const org = membership?.organization || null;

  return sendSuccess(res, {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    role: membership?.role || req.user.role,
    organization: org
      ? {
          id: org.id,
          name: org.name,
          slug: org.slug,
          timezone: org.timezone,
          currency: org.currency,
        }
      : null,
  });
});

// POST /api/v1/auth/refresh (Secure Refresh Token Rotation with Reuse Detection & HttpOnly Cookie)
authRouter.post('/refresh', authLimiter, csrfProtection, async (req: Request, res: Response) => {
  console.log('[AUTH REFRESH HIT] Cookies:', Object.keys(req.cookies || {}), 'Body:', req.body, 'IP:', req.ip);
  const refreshToken = req.cookies?.gp_refresh_token || req.body?.refreshToken;
  if (!refreshToken) {
    console.warn('[AUTH REFRESH FAILED] Missing refreshToken cookie or payload');
    return sendError(res, 'BAD_REQUEST', 'Missing refreshToken in cookie or payload', 400);
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err: any) {
    res.clearCookie('gp_refresh_token', {
      path: '/',
      httpOnly: true,
      sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
      secure: process.env.NODE_ENV === 'production',
    });
    return sendError(res, 'INVALID_REFRESH_TOKEN', 'Refresh token is expired or invalid', 401);
  }

  const tokenHashed = hashToken(refreshToken);
  const storedToken = await UserRepository.findRefreshTokenByHash(tokenHashed);
  if (process.env.GP_FREE_HOST === 'true' && (decoded.userId !== process.env.REEL_OWNER_ID ||
      !storedToken || storedToken.isRevoked || storedToken.userId !== decoded.userId)) {
    return sendError(res, 'UNAUTHORIZED', 'Sign in again.', 401);
  }

  // Token reuse detection: if token is not found or already revoked, compromise detected!
  if (!storedToken || storedToken.isRevoked) {
    const isRecentRace = storedToken && (Date.now() - new Date(storedToken.createdAt).getTime() < 30000);
    if (!isRecentRace) {
      if (storedToken?.family || decoded.family) {
        await UserRepository.revokeTokenFamily(storedToken?.family || decoded.family);
      }
      res.clearCookie('gp_refresh_token', {
        path: '/',
        httpOnly: true,
        sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
        secure: process.env.NODE_ENV === 'production',
      });
      return sendError(
        res,
        'TOKEN_REUSE_DETECTED',
        'Security alert: Revoked or invalid refresh token presented. All session tokens invalidated.',
        401
      );
    }
  }

  // Check expiration
  if (new Date() > storedToken.expiresAt) {
    await UserRepository.revokeRefreshToken(storedToken.id);
    res.clearCookie('gp_refresh_token', {
      path: '/',
      httpOnly: true,
      sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
      secure: process.env.NODE_ENV === 'production',
    });
    return sendError(res, 'TOKEN_EXPIRED', 'Refresh token has expired', 401);
  }

  // Revoke the old token (single-use guarantee)
  await UserRepository.revokeRefreshToken(storedToken.id);

  // Look up user details
  const user = await UserRepository.findById(decoded.userId);
  if (!user) {
    return sendError(res, 'NOT_FOUND', 'User record not found', 404);
  }

  const membership = user.memberships.find((m) => m.status === 'ACTIVE');

  // Issue new access token
  const authUserPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    organizationId: membership?.organizationId || '',
    role: membership?.role || 'EXECUTIVE_VIEWER',
  };
  const newAccessToken = signAccessToken(authUserPayload);

  // Rotate to a new refresh token within the same token family
  const nextTokenId = uuidv4();
  const newRefreshToken = signRefreshToken({
    userId: user.id,
    tokenId: nextTokenId,
    family: decoded.family,
  });

  const nextExpiresAt = new Date();
  nextExpiresAt.setDate(nextExpiresAt.getDate() + 7);

  await UserRepository.createRefreshToken({
    userId: user.id,
    tokenHash: hashToken(newRefreshToken),
    family: decoded.family,
    expiresAt: nextExpiresAt,
  });

  // Preserve rememberSession preference if specified in payload or keep persistent
  const isPersistent = req.body?.rememberSession !== false;
  res.cookie('gp_refresh_token', newRefreshToken, getRefreshTokenCookieOptions(isPersistent));

  const isBrowserTransport = req.headers['x-auth-transport'] === 'cookie' || !!req.cookies?.gp_refresh_token;

  return sendSuccess(res, {
    token: newAccessToken,
    ...(isBrowserTransport ? {} : { refreshToken: newRefreshToken }),
  });
});

// POST /api/v1/auth/logout
authRouter.post('/logout', csrfProtection, authMiddleware, async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.gp_refresh_token || req.body?.refreshToken;
  if (refreshToken) {
    const tokenHashed = hashToken(refreshToken);
    const stored = await UserRepository.findRefreshTokenByHash(tokenHashed);
    if (stored) {
      await UserRepository.revokeRefreshToken(stored.id);
    }
  }

  res.clearCookie('gp_refresh_token', {
    path: '/',
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    secure: process.env.NODE_ENV === 'production',
  });

  if (req.user?.organizationId) {
    await AuditRepository.log({
      organizationId: req.user.organizationId,
      actorId: req.user.userId,
      action: 'USER_LOGGED_OUT',
      entityType: 'USER',
      entityId: req.user.userId,
      outcome: 'SUCCESS',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: {},
    });
  }

  return sendSuccess(res, { message: 'Logged out successfully' });
});
