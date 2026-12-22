import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { sendError } from '../utils/response.js';

export interface AuthUser {
  userId: string;
  email: string;
  name: string;
  organizationId: string;
  role: string;
}

export interface RefreshTokenPayload {
  userId: string;
  tokenId: string;
  family: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'growthpilot_super_secret_jwt_key_2026_dev';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'growthpilot_super_secret_refresh_key_2026_dev';

export function signAccessToken(payload: AuthUser): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function signRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: '7d' });
}

export function verifyAccessToken(token: string): AuthUser {
  return jwt.verify(token, JWT_SECRET) as AuthUser;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, JWT_REFRESH_SECRET) as RefreshTokenPayload;
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendError(res, 'UNAUTHORIZED', 'Missing or invalid authorization header', 401);
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyAccessToken(token);
    if (process.env.GP_FREE_HOST === 'true' && (decoded.userId !== process.env.REEL_OWNER_ID ||
        decoded.organizationId !== process.env.REEL_ORG_ID ||
        decoded.email !== (process.env.GP_OWNER_EMAIL || 'owner@trycorane.invalid').trim().toLowerCase())) {
      return sendError(res, 'UNAUTHORIZED', 'Sign in again.', 401);
    }
    req.user = decoded;
    next();
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      return sendError(res, 'TOKEN_EXPIRED', 'Access token has expired', 401);
    }
    return sendError(res, 'INVALID_TOKEN', 'Access token is invalid or corrupt', 401);
  }
}
