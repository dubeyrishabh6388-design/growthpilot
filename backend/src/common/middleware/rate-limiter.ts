import { Request, Response, NextFunction } from 'express';
import { getRedisConnection } from '../../config/redis.js';
import { sendError } from '../utils/response.js';

export interface RateLimiterOptions {
  windowMs: number;
  max: number;
  prefix: string;
  keyGenerator?: (req: Request) => string;
  skip?: (req: Request) => boolean;
}

// In-memory fallback bucket for environments where Redis is offline
interface MemoryBucket {
  count: number;
  resetAt: number;
}
const memoryStore = new Map<string, MemoryBucket>();

// Periodic memory store cleanup
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of memoryStore.entries()) {
    if (bucket.resetAt <= now) {
      memoryStore.delete(key);
    }
  }
}, 60000).unref();

/**
 * Extracts a safe client IP without blindly trusting spoofed X-Forwarded-For headers.
 */
export function getSafeClientIp(req: Request): string {
  // If trust proxy is configured, req.ip will reflect the validated client IP
  if (req.ip) {
    return req.ip;
  }
  return req.socket.remoteAddress || '127.0.0.1';
}

/**
 * Factory for route-specific rate-limiting middleware.
 * Uses atomic Redis store when available, falling back gracefully to local memory.
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const {
    windowMs,
    max,
    prefix,
    keyGenerator = (req: Request) => {
      const ip = getSafeClientIp(req);
      const user = (req as any).user;
      if (user?.organizationId && user?.userId) {
        return `${prefix}:${user.organizationId}:${user.userId}`;
      }
      return `${prefix}:${ip}`;
    },
    skip = (_req: Request) => false,
  } = options;

  return async function rateLimiterMiddleware(req: Request, res: Response, next: NextFunction) {
    if (skip(req)) {
      return next();
    }

    const key = keyGenerator(req);
    const windowSeconds = Math.ceil(windowMs / 1000);
    const now = Date.now();

    let currentCount = 0;
    let ttlSeconds = windowSeconds;

    let redisClient: any = null;
    try {
      redisClient = getRedisConnection();
    } catch {
      redisClient = null;
    }

    // Try Redis Store First
    if (redisClient && redisClient.status === 'ready') {
      try {
        const redisKey = `rl:${key}`;
        const multi = redisClient.multi();
        multi.incr(redisKey);
        multi.ttl(redisKey);
        const results = await multi.exec();

        if (results && results[0] && results[1]) {
          currentCount = Number(results[0][1]);
          const currentTtl = Number(results[1][1]);

          // Set expiration if newly created key
          if (currentTtl === -1 || currentCount === 1) {
            await redisClient.expire(redisKey, windowSeconds);
            ttlSeconds = windowSeconds;
          } else if (currentTtl > 0) {
            ttlSeconds = currentTtl;
          }
        }
      } catch (redisErr) {
        // Fall back to memoryStore below
        currentCount = 0;
      }
    }

    // Fallback to In-Memory Store if Redis was unavailable or failed
    if (currentCount === 0) {
      let bucket = memoryStore.get(key);
      if (!bucket || bucket.resetAt <= now) {
        bucket = { count: 1, resetAt: now + windowMs };
        memoryStore.set(key, bucket);
        currentCount = 1;
        ttlSeconds = windowSeconds;
      } else {
        bucket.count++;
        currentCount = bucket.count;
        ttlSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      }
    }

    const remaining = Math.max(0, max - currentCount);
    const resetTime = Math.ceil(now / 1000) + ttlSeconds;

    // Standard RFC RateLimit headers
    res.setHeader('RateLimit-Limit', max);
    res.setHeader('RateLimit-Remaining', remaining);
    res.setHeader('RateLimit-Reset', resetTime);
    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', resetTime);

    if (currentCount > max) {
      res.setHeader('Retry-After', ttlSeconds);
      return sendError(
        res,
        'TOO_MANY_REQUESTS',
        `Too many requests. Please try again after ${ttlSeconds} seconds.`,
        429,
        { retryAfterSeconds: ttlSeconds }
      );
    }

    next();
  };
}

// 1. General API Limiter (100 req/min default in production, 1000 in test)
export const generalApiLimiter = createRateLimiter({
  windowMs: parseInt(process.env.RATE_LIMIT_GENERAL_WINDOW_MS || '60000', 10),
  max: parseInt(
    process.env.RATE_LIMIT_GENERAL_MAX || (process.env.NODE_ENV === 'test' ? '1000' : '100'),
    10
  ),
  prefix: 'gen',
  skip: (req) => {
    // Exempt health probes and static docs
    const path = req.path.toLowerCase();
    return path === '/health' || path === '/api/v1/health' || path === '/favicon.ico';
  },
});

// 2. Sensitive Authentication Limiter (10 req/min default in production, 100 in dev, 1000 in test)
export const authLimiter = createRateLimiter({
  windowMs: parseInt(process.env.RATE_LIMIT_AUTH_WINDOW_MS || '60000', 10),
  max: parseInt(
    process.env.RATE_LIMIT_AUTH_MAX || (process.env.NODE_ENV === 'production' ? '10' : '100'),
    10
  ),
  prefix: 'auth',
  keyGenerator: (req) => `auth:${getSafeClientIp(req)}`,
});

// 3. Crawler Dispatch Limiter (10 req/min default in production, 1000 in test, tenant and IP keyed)
export const crawlerLimiter = createRateLimiter({
  windowMs: parseInt(process.env.RATE_LIMIT_CRAWLER_WINDOW_MS || '60000', 10),
  max: parseInt(
    process.env.RATE_LIMIT_CRAWLER_MAX || (process.env.NODE_ENV === 'test' ? '1000' : '10'),
    10
  ),
  prefix: 'crawl',
});

// 4. Expensive AI Synthesis & Gap Analysis Limiter (10 req/min default in production, 1000 in test)
export const aiLimiter = createRateLimiter({
  windowMs: parseInt(process.env.RATE_LIMIT_AI_WINDOW_MS || '60000', 10),
  max: parseInt(
    process.env.RATE_LIMIT_AI_MAX || (process.env.NODE_ENV === 'test' ? '1000' : '10'),
    10
  ),
  prefix: 'ai',
});

// 5. Sensitive OAuth Initiation & Callback Limiter (10 req/min default in production, 1000 in test)
export const oauthLimiter = createRateLimiter({
  windowMs: parseInt(process.env.RATE_LIMIT_OAUTH_WINDOW_MS || '60000', 10),
  max: parseInt(
    process.env.RATE_LIMIT_OAUTH_MAX || (process.env.NODE_ENV === 'test' ? '1000' : '10'),
    10
  ),
  prefix: 'oauth',
  keyGenerator: (req) => `oauth:${getSafeClientIp(req)}`,
});
