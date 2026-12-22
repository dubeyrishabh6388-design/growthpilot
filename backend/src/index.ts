import express from 'express';
import path from 'node:path';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { connectDatabase, prisma } from './config/database.js';
import { ALLOWED_ORIGINS } from './common/middleware/csrf.js';

import { authRouter } from './modules/auth/auth.controller.js';
import { orgRouter } from './modules/organizations/organizations.controller.js';
import { websitesRouter } from './modules/websites/websites.controller.js';
import { crawlerRouter } from './modules/crawler/crawler.controller.js';
import { seoIssuesRouter } from './modules/seo-issues/seo-issues.controller.js';
import { integrationsRouter } from './modules/integrations/integrations.controller.js';
import { analyticsRouter } from './modules/analytics/analytics.controller.js';
import { contentRouter, approvalsRouter } from './modules/content/content.controller.js';
import { socialRouter } from './modules/social/social.controller.js';
import { tasksRouter } from './modules/tasks/tasks.controller.js';
import { aiRouter } from './modules/ai/ai.controller.js';
import { auditRouter } from './modules/audit/audit.controller.js';
import { reportsRouter } from './modules/reports/reports.controller.js';
import { backlinksRouter } from './modules/backlinks/backlinks.controller.js';
import { competitorRouter } from './modules/competitors/competitor.controller.js';
import { jobsRouter } from './modules/jobs/jobs.controller.js';
import { startWorkers, stopWorkers, getWorkerStatus } from './workers/index.js';
import { reels, delivery } from './modules/reels/controller.js';
import { checkRedisConnection, closeRedisConnection } from './config/redis.js';
import { closeAllQueues, getQueueMetrics } from './queues/index.js';
import { generalApiLimiter } from './common/middleware/rate-limiter.js';

dotenv.config();

// Startup Environment Validation
const requiredEnvVars = ['DATABASE_URL', 'JWT_SECRET'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.warn(`[Config] WARNING: Missing environment variable ${envVar}. Falling back to safe default.`);
  }
}

// Production Security Guard: Reject unsafe test configurations
if (process.env.NODE_ENV === 'production' && process.env.ALLOW_LOCAL_CRAWLER_TESTS === 'true') {
  throw new Error('[Security Exception] ALLOW_LOCAL_CRAWLER_TESTS cannot be enabled in production environment.');
}

export const app = express();
const PORT = process.env.PORT || 4000;

// Configure Express trust proxy safely
app.set('trust proxy', process.env.TRUST_PROXY || 'loopback');

// Security & Parsing Middleware
const cloud = process.env.GP_FREE_HOST === 'true';
app.use(helmet(cloud ? {contentSecurityPolicy:{directives:{
  imgSrc:["'self'",'data:','blob:','https:'],mediaSrc:["'self'",'blob:'],
}}} : {}));
if (cloud) {
  const root=path.resolve('web');
  app.set('trust proxy',1);
  app.use('/api/v1/auth/register',(_req,res)=>{res.sendStatus(403);});
  app.post('/api/v1/organizations/:id/members/invite',(_req,res)=>{res.sendStatus(403);});
  app.use(express.static(root));
  app.get(/^(?!\/api(?:\/|$)|\/health$).*/,(_req,res)=>res.sendFile(path.join(root,'index.html')));
}
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser requests (no origin header, e.g. curl, tests, mobile)
      if (!origin) {
        return callback(null, true);
      }
      const isAllowed = ALLOWED_ORIGINS.some(
        (allowed) =>
          origin.toLowerCase() === allowed.toLowerCase() ||
          (!cloud && origin.toLowerCase().startsWith(allowed.toLowerCase()))
      );
      if (isAllowed) {
        return callback(null, true);
      }
      // Untrusted origins are rejected without Access-Control-Allow-Origin
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-GrowthPilot-CSRF',
      'X-Auth-Transport',
    ],
  })
);
app.use(cookieParser());
app.use(express.json());

// Health Check Endpoints
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'GrowthPilot API (PostgreSQL + Prisma)',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/v1/health', async (_req, res) => {
  let dbStatus = 'disconnected';
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected (PostgreSQL 18)';
  } catch (err: any) {
    dbStatus = `error: ${err.message}`;
  }

  const redisProbe = await checkRedisConnection();
  const workerStatus = getWorkerStatus();
  const queueMetrics = await getQueueMetrics();

  const isFullyHealthy = dbStatus.startsWith('connected') && redisProbe.connected;

  res.status(isFullyHealthy ? 200 : 503).json({
    status: isFullyHealthy ? 'ok' : 'degraded',
    version: '1.0.0',
    database: dbStatus,
    redis: redisProbe.connected ? `connected (Redis ${redisProbe.version || '7.2.5'})` : 'offline',
    timestamp: new Date().toISOString(),
    components: {
      database: {
        status: dbStatus.startsWith('connected') ? 'connected' : 'disconnected',
        engine: 'PostgreSQL 18 (Prisma ORM)',
        details: dbStatus,
      },
      redis: {
        status: redisProbe.connected ? 'connected' : 'disconnected',
        engine: redisProbe.connected ? `Redis ${redisProbe.version || '7.2.5'} (Memurai Engine)` : 'none',
        host: process.env.REDIS_HOST || '127.0.0.1',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        ping: redisProbe.connected ? 'PONG' : 'FAILED',
        latencyMs: redisProbe.latencyMs,
        error: redisProbe.error,
      },
      workers: {
        status: workerStatus.active ? 'active' : 'idle',
        registeredCount: workerStatus.count,
        workers: workerStatus.workers,
      },
      queues: {
        status: redisProbe.connected ? 'operational' : 'offline',
        activeQueues: Object.keys(queueMetrics),
        metrics: queueMetrics,
      },
    },
  });
});

// Mount Versioned /api/v1 Endpoints
app.get('/api/v1/reel-delivery/:id', delivery);
app.use('/api/v1', generalApiLimiter);
app.use('/api/v1/social/reels', reels);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/organizations', orgRouter);
app.use('/api/v1/websites', websitesRouter);
app.use('/api/v1/seo-issues', seoIssuesRouter);
app.use('/api/v1/integrations', integrationsRouter);
app.use('/api/v1/analytics', analyticsRouter);
app.use(['/api/v1/content', '/api/v1/content-items'], contentRouter);
app.use('/api/v1/approvals', approvalsRouter);
app.use(['/api/v1/social', '/api/v1/social-posts'], socialRouter);
app.use('/api/v1/tasks', tasksRouter);
app.use(['/api/v1/ai', '/api/v1'], aiRouter);
app.use('/api/v1/audit-logs', auditRouter);
app.use('/api/v1/reports', reportsRouter);
app.use('/api/v1/jobs', jobsRouter);
app.use('/api/v1', crawlerRouter);
app.use(['/api/v1/backlinks', '/api/v1'], backlinksRouter);
app.use('/api/v1', competitorRouter);

// Initialize DB, background workers, and start server
export async function startServer() {
  await connectDatabase();

  if (process.env.NODE_ENV !== 'test') {
    const redisProbe = await checkRedisConnection().catch((err) => ({ connected: false, error: err.message, latencyMs: 0, version: undefined }));
    if (redisProbe.connected) {
      console.log(`[Redis] Live Redis connection verified via PING (Latency: ${redisProbe.latencyMs}ms). Initializing workers.`);
      startWorkers();
    } else {
      console.warn(`[Workers] Redis server not connected (${redisProbe.error}). Background workers in standby mode.`);
    }
    const server = app.listen(PORT, () => {
      console.log(`[GrowthPilot API] Server running on http://localhost:${PORT}/api/v1 (PostgreSQL 18 Persistence Active)`);
    });

    const shutdown = async (signal: string) => {
      console.log(`[Lifecycle] Received ${signal}. Initiating graceful shutdown...`);
      server.close(async () => {
        await stopWorkers();
        await closeAllQueues();
        await closeRedisConnection();
        await prisma.$disconnect();
        console.log('[Lifecycle] Graceful shutdown complete.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  }
}

if (process.env.NODE_ENV !== 'test') {
  startServer().catch((err) => {
    console.error('[Startup] Failed to start GrowthPilot backend:', err);
  });
}
