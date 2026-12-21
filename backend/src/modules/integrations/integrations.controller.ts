import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { AuditRepository } from '../../repositories/audit.repository.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { requireRoles } from '../../common/middleware/rbac.js';
import { sendSuccess, sendError } from '../../common/utils/response.js';
import { encryptToken } from '../../common/utils/crypto.js';
import { GoogleOAuthService, GoogleService, GOOGLE_SERVICE_SCOPES } from '../../services/google-oauth.service.js';
import { GoogleSearchConsoleService } from '../../services/google-search-console.service.js';
import { GoogleAnalyticsService } from '../../services/google-analytics.service.js';
import { oauthLimiter } from '../../common/middleware/rate-limiter.js';

export const integrationsRouter = Router();

// ============================================================================
// 1. PUBLIC BROWSER REDIRECT OAUTH CALLBACK
// Mounted before authMiddleware so external browser redirects without auth headers succeed.
// Security: State parameter is cryptographically signed, bound to tenant/user, and verified via Redis.
// ============================================================================
integrationsRouter.get('/google/callback', oauthLimiter, async (req: Request, res: Response) => {
  const code = req.query.code as string;
  const state = req.query.state as string;
  const error = req.query.error as string;

  if (error || !code || !state) {
    const errorMsg = error || 'Missing authorization code or state parameter';
    return res.status(400).send(`
      <!DOCTYPE html>
      <html>
      <head><title>OAuth Authorization Failed</title></head>
      <body style="font-family: sans-serif; background: #0f172a; color: #f87171; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
        <div style="text-align: center; max-width: 400px; padding: 24px; background: #1e293b; border-radius: 12px; border: 1px solid #334155;">
          <h2 style="margin-top: 0; color: #ef4444;">Authorization Failed</h2>
          <p style="color: #94a3b8; font-size: 14px;">${errorMsg}</p>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'GOOGLE_OAUTH_ERROR', error: ${JSON.stringify(errorMsg)} }, '*');
              setTimeout(() => window.close(), 2500);
            }
          </script>
        </div>
      </body>
      </html>
    `);
  }

  try {
    const result = await GoogleOAuthService.handleCallback({ code, state });

    return res.status(200).send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>OAuth Authorization Successful</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0b0f19; color: #34d399; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
        <div style="text-align: center; max-width: 440px; padding: 32px 24px; background: #131c2e; border-radius: 16px; border: 1px solid #1e293b; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);">
          <div style="width: 56px; height: 56px; margin: 0 auto 16px; background: rgba(16, 185, 129, 0.15); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 28px;">
            ✓
          </div>
          <h2 style="margin: 0 0 8px 0; color: #10b981; font-size: 22px; font-weight: 700;">Connected Successfully!</h2>
          <p style="color: #94a3b8; font-size: 14px; margin: 0 0 20px 0; line-height: 1.5;">Google <strong>${result.service}</strong> has been linked to your GrowthPilot workspace.</p>
          <button onclick="handleClose()" style="background: #4f46e5; color: white; border: none; padding: 10px 24px; border-radius: 8px; font-weight: 600; font-size: 14px; cursor: pointer; transition: background 0.2s;">
            Return to GrowthPilot
          </button>
          <script>
            function handleClose() {
              try {
                if (window.opener && !window.opener.closed) {
                  window.opener.postMessage({
                    type: 'GOOGLE_OAUTH_SUCCESS',
                    provider: ${JSON.stringify(result.service)},
                    integrationId: ${JSON.stringify(result.integration.id)}
                  }, '*');
                  window.close();
                } else {
                  window.location.href = 'http://localhost:3000/settings';
                }
              } catch (e) {
                window.location.href = 'http://localhost:3000/settings';
              }
            }
            try {
              if (window.opener && !window.opener.closed) {
                window.opener.postMessage({
                  type: 'GOOGLE_OAUTH_SUCCESS',
                  provider: ${JSON.stringify(result.service)},
                  integrationId: ${JSON.stringify(result.integration.id)}
                }, '*');
                setTimeout(() => { try { window.close(); } catch(e){} }, 1500);
              }
            } catch(e) {}
          </script>
        </div>
      </body>
      </html>
    `);
  } catch (err: any) {
    return res.status(400).send(`
      <!DOCTYPE html>
      <html>
      <head><title>OAuth Authorization Error</title></head>
      <body style="font-family: sans-serif; background: #0f172a; color: #f87171; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
        <div style="text-align: center; max-width: 400px; padding: 24px; background: #1e293b; border-radius: 12px; border: 1px solid #334155;">
          <h2 style="margin-top: 0; color: #ef4444;">Verification Error</h2>
          <p style="color: #94a3b8; font-size: 14px;">${err.message}</p>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'GOOGLE_OAUTH_ERROR', error: ${JSON.stringify(err.message)} }, '*');
              setTimeout(() => window.close(), 3000);
            }
          </script>
        </div>
      </body>
      </html>
    `);
  }
});

// ============================================================================
// 2. PROTECTED INTEGRATION ROUTES
// All subsequent routes require JWT authentication and workspace context.
// ============================================================================
integrationsRouter.use(authMiddleware);

// GET /api/v1/integrations - List integrations for organization
integrationsRouter.get('/', async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const list = await prisma.integration.findMany({
    where: { organizationId: orgId },
    select: {
      id: true,
      organizationId: true,
      provider: true,
      externalAccountId: true,
      displayName: true,
      scopes: true,
      status: true,
      lastSyncedAt: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return sendSuccess(res, list);
});

// GET /api/v1/integrations/google/oauth/initiate
// Initiates OAuth for Google Search Console, GA4, or Google Ads
integrationsRouter.get(
  '/google/oauth/initiate',
  oauthLimiter,
  requireRoles('ORG_ADMIN'),
  async (req: Request, res: Response) => {
    const service = (req.query.service as string)?.toUpperCase() as GoogleService;

    if (!service || !['GSC', 'GA4', 'GOOGLE_ADS'].includes(service)) {
      return sendError(
        res,
        'VALIDATION_FAILED',
        'Valid Google service (GSC, GA4, GOOGLE_ADS) is required in query parameters',
        400
      );
    }

    try {
      const result = await GoogleOAuthService.initiateOAuth({
        service,
        organizationId: req.user!.organizationId,
        userId: req.user!.userId,
        redirectUriOverride: req.query.redirectUri as string,
        allowMockInTest: req.query.allowMock === 'true',
      });

      return sendSuccess(res, result);
    } catch (err: any) {
      if (err.code === 'CONFIG_REQUIRED') {
        return sendError(res, 'CONFIG_REQUIRED', err.message, 422);
      }
      return sendError(res, 'OAUTH_INITIATION_FAILED', err.message, 400);
    }
  }
);

// POST /api/v1/integrations/google/oauth/callback (or /google/callback JSON endpoint)
// Handles API-driven OAuth callback submission with PKCE & state verification
integrationsRouter.post(
  ['/google/oauth/callback', '/google/callback'],
  oauthLimiter,
  requireRoles('ORG_ADMIN'),
  async (req: Request, res: Response) => {
    const { service, code, state, mockTokensForTesting } = req.body;

    if (!code || !state) {
      return sendError(res, 'VALIDATION_FAILED', 'Both code and state are required', 400);
    }

    try {
      const result = await GoogleOAuthService.handleCallback({
        service,
        code,
        state,
        organizationId: req.user!.organizationId,
        userId: req.user!.userId,
        mockTokensForTesting,
      });

      return sendSuccess(res, result);
    } catch (err: any) {
      return sendError(res, 'OAUTH_CALLBACK_FAILED', err.message, 400);
    }
  }
);

// POST /api/v1/integrations/connect - Connect or update manual/legacy integration
integrationsRouter.post('/connect', requireRoles('ORG_ADMIN'), async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const { provider, externalAccountId, displayName, token } = req.body;

  if (!provider) {
    return sendError(res, 'VALIDATION_FAILED', 'Provider is required', 400);
  }

  const existing = await prisma.integration.findFirst({
    where: { organizationId: orgId, provider },
  });

  if (existing) {
    const updated = await prisma.integration.update({
      where: { id: existing.id },
      data: {
        status: 'CONNECTED',
        encryptedCredentials: token ? encryptToken(token) : existing.encryptedCredentials,
        lastSyncedAt: new Date(),
      },
      select: {
        id: true,
        organizationId: true,
        provider: true,
        externalAccountId: true,
        displayName: true,
        scopes: true,
        status: true,
        lastSyncedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return sendSuccess(res, updated);
  }

  const newIntegration = await prisma.integration.create({
    data: {
      organizationId: orgId,
      provider,
      externalAccountId: externalAccountId || `acc-${provider.toLowerCase()}-default`,
      displayName: displayName || `${provider} Connection`,
      scopes: ['readonly'],
      encryptedCredentials: encryptToken(token || 'mock_access_token_sample'),
      status: 'CONNECTED',
      lastSyncedAt: new Date(),
    },
    select: {
      id: true,
      organizationId: true,
      provider: true,
      externalAccountId: true,
      displayName: true,
      scopes: true,
      status: true,
      lastSyncedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  await AuditRepository.log({
    organizationId: orgId,
    actorId: req.user!.userId,
    action: 'INTEGRATION_CONNECTED',
    entityType: 'INTEGRATION',
    entityId: newIntegration.id,
    outcome: 'SUCCESS',
    metadata: { provider },
  });

  return sendSuccess(res, newIntegration, undefined, 201);
});

// DELETE /api/v1/integrations/:id - Secure, idempotent integration disconnect workflow (SEC-02, SEC-03)
integrationsRouter.delete('/:id', requireRoles('ORG_ADMIN'), async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const orgId = req.user!.organizationId;

  // 1. Locate integration across system to detect cross-tenant attempts
  const target = await prisma.integration.findUnique({
    where: { id },
  });

  // Idempotency: If already deleted, return clean 200 confirmation
  if (!target) {
    return sendSuccess(res, {
      id,
      disconnected: true,
      alreadyDisconnected: true,
      message: 'Integration is already disconnected or does not exist.',
    });
  }

  // Cross-tenant guard: deny if target belongs to a different organization
  if (target.organizationId !== orgId) {
    return sendError(
      res,
      'FORBIDDEN',
      'Access denied: You do not have permission to disconnect an integration belonging to another organization.',
      403
    );
  }

  // 2. Attempt provider-side remote revocation where supported (SEC-03)
  let remoteRevocationSuccess = false;
  try {
    if (['GSC', 'GA4', 'GOOGLE_ADS', 'YOUTUBE'].includes(target.provider)) {
      remoteRevocationSuccess = await GoogleOAuthService.revokeToken(target);
    } else {
      // Other providers (or unconfigured) treated as clean local disconnect
      remoteRevocationSuccess = true;
    }
  } catch (err: any) {
    console.warn(`[Integrations] Remote revocation failed for ${target.provider}:`, err.message);
    remoteRevocationSuccess = false;
  }

  // 3. Delete integration record locally (clears encrypted credentials and cascades associated accounts)
  await prisma.integration.delete({
    where: { id },
  });

  // 4. Record immutable audit log
  await AuditRepository.log({
    organizationId: orgId,
    actorId: req.user!.userId,
    action: 'INTEGRATION_DISCONNECTED',
    entityType: 'INTEGRATION',
    entityId: id,
    outcome: 'SUCCESS',
    metadata: {
      provider: target.provider,
      externalAccountId: target.externalAccountId,
      remoteRevocationSuccess,
    },
  });

  return sendSuccess(res, {
    id,
    disconnected: true,
    provider: target.provider,
    remoteRevocationSuccess,
  });
});

// POST /api/v1/integrations/:id/sync - Asynchronous sync dispatch
integrationsRouter.post('/:id/sync', async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const integration = await prisma.integration.findFirst({
    where: { id, organizationId: req.user!.organizationId },
  });

  if (!integration) {
    return sendError(res, 'NOT_FOUND', 'Integration not found', 404);
  }

  const syncRun = await prisma.syncRun.create({
    data: {
      integrationId: integration.id,
      resource: 'DAILY_METRICS',
      status: 'PENDING',
      recordsSynced: 0,
      startedAt: new Date(),
    },
  });

  const { addSyncJob } = await import('../../queues/sync.queue.js');
  const job = await addSyncJob({
    syncRunId: syncRun.id,
    integrationId: integration.id,
    organizationId: req.user!.organizationId,
    provider: integration.provider as any,
    resource: 'DAILY_METRICS',
  });

  return sendSuccess(
    res,
    {
      ...syncRun,
      jobId: job.id,
      queueName: 'sync-queue',
    },
    undefined,
    202
  );
});

// GET /api/v1/integrations/google/gsc/sites - List verified GSC properties
integrationsRouter.get('/google/gsc/sites', async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  try {
    const sites = await GoogleSearchConsoleService.listVerifiedSites({
      organizationId: orgId,
    });
    return sendSuccess(res, { sites });
  } catch (err: any) {
    return sendError(res, 'GSC_SITES_FAILED', err.message, 400);
  }
});

// POST /api/v1/integrations/google/gsc/bind - Bind GSC property to Website entity
integrationsRouter.post('/google/gsc/bind', requireRoles('ORG_ADMIN'), async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const { websiteId, siteUrl } = req.body;

  if (!websiteId || !siteUrl) {
    return sendError(res, 'VALIDATION_FAILED', 'websiteId and siteUrl are required', 400);
  }

  try {
    const updated = await GoogleSearchConsoleService.bindWebsiteProperty({
      organizationId: orgId,
      websiteId,
      siteUrl,
    });
    return sendSuccess(res, updated);
  } catch (err: any) {
    return sendError(res, 'GSC_BIND_FAILED', err.message, 400);
  }
});

// POST /api/v1/integrations/google/gsc/sync - Trigger sync or 90-day backfill for a website
integrationsRouter.post('/google/gsc/sync', requireRoles('ORG_ADMIN'), async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const { websiteId, isBackfill } = req.body;

  if (!websiteId) {
    return sendError(res, 'VALIDATION_FAILED', 'websiteId is required', 400);
  }

  const integration = await prisma.integration.findFirst({
    where: { organizationId: orgId, provider: { in: ['GSC', 'GOOGLE_SEARCH_CONSOLE'] } },
  });

  if (!integration) {
    return sendError(res, 'NOT_FOUND', 'Google Search Console integration not found', 404);
  }

  const syncRun = await prisma.syncRun.create({
    data: {
      integrationId: integration.id,
      resource: isBackfill ? 'GSC_BACKFILL_90D' : 'GSC_INCREMENTAL_3D',
      status: 'PENDING',
      recordsSynced: 0,
      startedAt: new Date(),
    },
  });

  const { addSyncJob } = await import('../../queues/sync.queue.js');
  const job = await addSyncJob({
    syncRunId: syncRun.id,
    integrationId: integration.id,
    organizationId: orgId,
    provider: 'GSC',
    resource: isBackfill ? 'GSC_BACKFILL_90D' : 'GSC_INCREMENTAL_3D',
    websiteId,
    isBackfill: Boolean(isBackfill),
  });

  return sendSuccess(
    res,
    {
      ...syncRun,
      jobId: job.id,
      queueName: 'sync-queue',
    },
    undefined,
    202
  );
});

// GET /api/v1/integrations/google/ga4/properties - List verified GA4 properties
integrationsRouter.get('/google/ga4/properties', async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  try {
    const properties = await GoogleAnalyticsService.listProperties({
      organizationId: orgId,
    });
    return sendSuccess(res, { properties });
  } catch (err: any) {
    return sendError(res, 'GA4_PROPERTIES_FAILED', err.message, 400);
  }
});

// POST /api/v1/integrations/google/ga4/bind - Bind GA4 property to Website entity
integrationsRouter.post('/google/ga4/bind', requireRoles('ORG_ADMIN'), async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const { websiteId, propertyId, propertyName } = req.body;

  if (!websiteId || !propertyId) {
    return sendError(res, 'VALIDATION_FAILED', 'websiteId and propertyId are required', 400);
  }

  try {
    const updated = await GoogleAnalyticsService.bindWebsiteProperty({
      organizationId: orgId,
      websiteId,
      propertyId,
      propertyName,
    });
    return sendSuccess(res, updated);
  } catch (err: any) {
    return sendError(res, 'GA4_BIND_FAILED', err.message, 400);
  }
});

// POST /api/v1/integrations/google/ga4/sync - Trigger sync or 90-day backfill for GA4
integrationsRouter.post('/google/ga4/sync', requireRoles('ORG_ADMIN'), async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const { websiteId, isBackfill } = req.body;

  if (!websiteId) {
    return sendError(res, 'VALIDATION_FAILED', 'websiteId is required', 400);
  }

  const integration = await prisma.integration.findFirst({
    where: { organizationId: orgId, provider: { in: ['GA4', 'GOOGLE_ANALYTICS_4'] } },
  });

  if (!integration) {
    return sendError(res, 'NOT_FOUND', 'Google Analytics 4 integration not found', 404);
  }

  const syncRun = await prisma.syncRun.create({
    data: {
      integrationId: integration.id,
      resource: isBackfill ? 'GA4_BACKFILL_90D' : 'GA4_INCREMENTAL_3D',
      status: 'PENDING',
      recordsSynced: 0,
      startedAt: new Date(),
    },
  });

  const { addSyncJob } = await import('../../queues/sync.queue.js');
  const job = await addSyncJob({
    syncRunId: syncRun.id,
    integrationId: integration.id,
    organizationId: orgId,
    provider: 'GA4',
    resource: isBackfill ? 'GA4_BACKFILL_90D' : 'GA4_INCREMENTAL_3D',
    websiteId,
    isBackfill: Boolean(isBackfill),
  });

  return sendSuccess(
    res,
    {
      ...syncRun,
      jobId: job.id,
      queueName: 'sync-queue',
    },
    undefined,
    202
  );
});

// POST /api/v1/integrations/google/sandbox-connect
// Connects Google service in developer demonstration / sandbox mode without requiring Google Cloud Console
integrationsRouter.post('/google/sandbox-connect', requireRoles('ORG_ADMIN'), async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const service = (req.body.service as string)?.toUpperCase() as GoogleService;

  if (!service || !['GSC', 'GA4'].includes(service)) {
    return sendError(res, 'VALIDATION_FAILED', 'Valid service (GSC, GA4) is required', 400);
  }

  const tokenPayload = {
    accessToken: `mock_${service.toLowerCase()}_sandbox_token_${Date.now()}`,
    refreshToken: `mock_${service.toLowerCase()}_refresh_token`,
    tokenExpiresAt: new Date(Date.now() + 86400000 * 365).toISOString(),
    scopes: GOOGLE_SERVICE_SCOPES[service],
    provider: service,
  };

  const encryptedCredentials = encryptToken(JSON.stringify(tokenPayload));
  const displayName = service === 'GSC' ? 'Google Search Console (Sandbox)' : 'Google Analytics 4 (Sandbox)';
  const externalAccountId = service === 'GSC' ? 'sc-domain:sandbox-verified' : 'ga4-prop-sandbox-301482';

  const existing = await prisma.integration.findFirst({
    where: { organizationId: orgId, provider: service },
  });

  let integration;
  if (existing) {
    integration = await prisma.integration.update({
      where: { id: existing.id },
      data: {
        status: 'CONNECTED',
        displayName,
        externalAccountId,
        encryptedCredentials,
        lastSyncedAt: new Date(),
      },
    });
  } else {
    integration = await prisma.integration.create({
      data: {
        organizationId: orgId,
        provider: service,
        status: 'CONNECTED',
        displayName,
        externalAccountId,
        scopes: GOOGLE_SERVICE_SCOPES[service],
        encryptedCredentials,
        lastSyncedAt: new Date(),
      },
    });
  }

  // Auto-bind property to website and trigger initial sync
  const website = await prisma.website.findFirst({
    where: { organizationId: orgId },
  });

  if (website) {
    if (service === 'GSC') {
      await GoogleSearchConsoleService.bindWebsiteProperty({
        organizationId: orgId,
        websiteId: website.id,
        siteUrl: `sc-domain:${website.domain}`,
      }).catch(() => {});

      await GoogleSearchConsoleService.syncGscData({
        organizationId: orgId,
        websiteId: website.id,
      }).catch((err) => console.warn('[Sandbox] GSC sync warning:', err.message));
    } else if (service === 'GA4') {
      await GoogleAnalyticsService.bindWebsiteProperty({
        organizationId: orgId,
        websiteId: website.id,
        propertyId: '301482910',
        propertyName: `${website.domain} (GA4 Sandbox)`,
      }).catch(() => {});

      await GoogleAnalyticsService.syncGa4Data({
        organizationId: orgId,
        websiteId: website.id,
      }).catch((err) => console.warn('[Sandbox] GA4 sync warning:', err.message));
    }
  }

  await AuditRepository.log({
    organizationId: orgId,
    actorId: req.user!.userId,
    action: 'INTEGRATION_CONNECTED',
    entityType: 'INTEGRATION',
    entityId: integration.id,
    outcome: 'SUCCESS',
    metadata: {
      provider: service,
      mode: 'SANDBOX_DEV',
      displayName,
    },
  });

  return sendSuccess(res, {
    integration,
    message: `Connected ${displayName} successfully in Developer Sandbox mode!`,
  });
});
