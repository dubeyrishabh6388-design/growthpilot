import crypto from 'node:crypto';
import { prisma } from '../config/database.js';
import { getRedisConnection } from '../config/redis.js';
import { AuditRepository } from '../repositories/audit.repository.js';
import { encryptToken, decryptToken } from '../common/utils/crypto.js';

export type GoogleService = 'GSC' | 'GA4' | 'GOOGLE_ADS';

export const GOOGLE_SERVICE_SCOPES: Record<GoogleService, string[]> = {
  GSC: ['https://www.googleapis.com/auth/webmasters.readonly'],
  GA4: ['https://www.googleapis.com/auth/analytics.readonly'],
  GOOGLE_ADS: ['https://www.googleapis.com/auth/adwords'],
};

export interface GoogleOAuthStateRecord {
  state: string;
  service: GoogleService;
  organizationId: string;
  userId: string;
  redirectUri: string;
  codeVerifier: string;
  createdAt: number;
}

export interface GoogleTokenPayload {
  accessToken: string;
  refreshToken?: string | null;
  tokenExpiresAt?: string | null;
  scopes: string[];
  tokenType?: string;
  provider: GoogleService;
}

export class GoogleOAuthService {
  private static readonly OAUTH_STATE_TTL_SECONDS = 600; // 10 minutes

  /**
   * Helper: Base64URL encoding without padding (RFC 7636)
   */
  public static base64UrlEncode(buffer: Buffer): string {
    return buffer
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  /**
   * Generates PKCE code verifier and code challenge (S256)
   */
  public static generatePKCE(): { verifier: string; challenge: string } {
    const verifier = this.base64UrlEncode(crypto.randomBytes(32));
    const challenge = this.base64UrlEncode(
      crypto.createHash('sha256').update(verifier).digest()
    );
    return { verifier, challenge };
  }

  /**
   * Checks whether Google OAuth is configured in the environment
   */
  public static isConfigured(): boolean {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    return Boolean(
      clientId &&
      clientId.trim().length > 0 &&
      clientId !== 'GP_GOOGLE_CLIENT_ID' &&
      clientSecret &&
      clientSecret.trim().length > 0
    );
  }

  /**
   * Initiates Google OAuth flow for a specific service.
   * Generates secure PKCE + cryptographic state and caches in Redis with TTL.
   */
  public static async initiateOAuth(params: {
    service: GoogleService;
    organizationId: string;
    userId: string;
    redirectUriOverride?: string;
    allowMockInTest?: boolean;
  }): Promise<{ authUrl: string; state: string; service: GoogleService }> {
    const { service, organizationId, userId, redirectUriOverride, allowMockInTest } = params;

    if (!GOOGLE_SERVICE_SCOPES[service]) {
      throw new Error(`UNSUPPORTED_GOOGLE_SERVICE: Service ${service} is not supported`);
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const isTestEnv = process.env.NODE_ENV === 'test' || allowMockInTest;

    if (!this.isConfigured() && !isTestEnv) {
      const err: any = new Error(
        `GOOGLE_OAUTH_NOT_CONFIGURED: Google OAuth credentials (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET) are missing from environment configuration.`
      );
      err.code = 'CONFIG_REQUIRED';
      err.statusCode = 422;
      throw err;
    }

    const effectiveClientId = clientId || 'mock_google_client_id_for_testing.apps.googleusercontent.com';
    const redirectUri =
      redirectUriOverride ||
      process.env.GOOGLE_REDIRECT_URI ||
      'http://localhost:4000/api/v1/integrations/google/callback';

    const pkce = this.generatePKCE();
    const state = crypto.randomBytes(32).toString('hex');

    const statePayload: GoogleOAuthStateRecord = {
      state,
      service,
      organizationId,
      userId,
      redirectUri,
      codeVerifier: pkce.verifier,
      createdAt: Date.now(),
    };

    const redis = getRedisConnection();
    const stateKey = `oauth:google:state:${state}`;
    await redis.set(stateKey, JSON.stringify(statePayload), 'EX', this.OAUTH_STATE_TTL_SECONDS);

    const scopes = GOOGLE_SERVICE_SCOPES[service].join(' ');
    const authUrl =
      `https://accounts.google.com/o/oauth2/v2/auth?` +
      `response_type=code` +
      `&client_id=${encodeURIComponent(effectiveClientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&scope=${encodeURIComponent(scopes)}` +
      `&state=${encodeURIComponent(state)}` +
      `&access_type=offline` +
      `&prompt=consent` +
      `&code_challenge=${encodeURIComponent(pkce.challenge)}` +
      `&code_challenge_method=S256`;

    return {
      authUrl,
      state,
      service,
    };
  }

  /**
   * Validates state against Redis, consumes it atomically, exchanges code for tokens,
   * encrypts credentials into the vault, and records the Integration entity.
   */
  public static async handleCallback(params: {
    service?: GoogleService;
    code: string;
    state: string;
    organizationId?: string;
    userId?: string;
    mockTokensForTesting?: {
      accessToken: string;
      refreshToken?: string;
      expiresIn?: number;
      externalAccountId?: string;
      displayName?: string;
    };
  }): Promise<{
    integration: {
      id: string;
      organizationId: string;
      provider: string;
      externalAccountId: string | null;
      displayName: string | null;
      scopes: string[];
      status: string;
      lastSyncedAt: Date | null;
      createdAt: Date;
      updatedAt: Date;
    };
    service: GoogleService;
  }> {
    const { service, code, state, organizationId, mockTokensForTesting } = params;

    const redis = getRedisConnection();
    const stateKey = `oauth:google:state:${state}`;
    const rawState = await redis.get(stateKey);

    if (!rawState) {
      throw new Error(
        'OAUTH_STATE_INVALID_OR_EXPIRED: The Google OAuth state parameter is invalid, expired, or has already been consumed.'
      );
    }

    // Atomic one-time state consumption to defeat replay attacks
    await redis.del(stateKey);

    const storedState: GoogleOAuthStateRecord = JSON.parse(rawState);

    // Cross-tenant verification: enforce that the requesting tenant matches the initiated state
    if (organizationId && storedState.organizationId !== organizationId) {
      throw new Error(
        `CROSS_TENANT_OAUTH_REJECTION: State initiated for organization ${storedState.organizationId} cannot be completed by ${organizationId}.`
      );
    }

    // Service alignment verification
    if (service && storedState.service !== service) {
      throw new Error(
        `OAUTH_SERVICE_MISMATCH: State initiated for ${storedState.service} but received callback for ${service}.`
      );
    }

    let tokenData: {
      accessToken: string;
      refreshToken?: string | null;
      expiresIn?: number;
      tokenType?: string;
      externalAccountId?: string;
      displayName?: string;
      scopes?: string[];
    };

    if (mockTokensForTesting) {
      tokenData = {
        accessToken: mockTokensForTesting.accessToken,
        refreshToken: mockTokensForTesting.refreshToken || null,
        expiresIn: mockTokensForTesting.expiresIn || 3600,
        tokenType: 'Bearer',
        externalAccountId: mockTokensForTesting.externalAccountId || `g-${storedState.service.toLowerCase()}-verified`,
        displayName: mockTokensForTesting.displayName || `Google ${storedState.service} (Production)`,
        scopes: GOOGLE_SERVICE_SCOPES[storedState.service],
      };
    } else {
      // Live token exchange with Google OAuth 2.0 Token Endpoint
      const clientId = process.env.GOOGLE_CLIENT_ID;
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

      if (!clientId || !clientSecret) {
        throw new Error('GOOGLE_CONFIG_MISSING: Google Client ID or Secret is not configured.');
      }

      const postParams = new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: storedState.redirectUri,
        grant_type: 'authorization_code',
        code_verifier: storedState.codeVerifier,
      });

      const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: postParams.toString(),
      });

      if (!tokenResp.ok) {
        const errText = await tokenResp.text().catch(() => '');
        throw new Error(
          `GOOGLE_TOKEN_EXCHANGE_FAILED: Google token endpoint returned HTTP ${tokenResp.status}: ${errText}`
        );
      }

      const parsed: any = await tokenResp.json();
      tokenData = {
        accessToken: parsed.access_token,
        refreshToken: parsed.refresh_token || null,
        expiresIn: parsed.expires_in,
        tokenType: parsed.token_type || 'Bearer',
        externalAccountId: `g-${storedState.service.toLowerCase()}-${Date.now().toString(36)}`,
        displayName: `Google ${storedState.service}`,
        scopes: parsed.scope ? parsed.scope.split(' ') : GOOGLE_SERVICE_SCOPES[storedState.service],
      };
    }

    // Encrypt sensitive token envelope into vault
    const tokenEnvelope: GoogleTokenPayload = {
      accessToken: tokenData.accessToken,
      refreshToken: tokenData.refreshToken,
      tokenExpiresAt: tokenData.expiresIn
        ? new Date(Date.now() + tokenData.expiresIn * 1000).toISOString()
        : null,
      scopes: tokenData.scopes || GOOGLE_SERVICE_SCOPES[storedState.service],
      tokenType: tokenData.tokenType || 'Bearer',
      provider: storedState.service,
    };

    const encryptedCredentials = encryptToken(JSON.stringify(tokenEnvelope));

    // Persist or update Integration in PostgreSQL
    const existing = await prisma.integration.findFirst({
      where: {
        organizationId: storedState.organizationId,
        provider: storedState.service,
      },
    });

    let integration;
    if (existing) {
      integration = await prisma.integration.update({
        where: { id: existing.id },
        data: {
          status: 'CONNECTED',
          encryptedCredentials,
          scopes: tokenEnvelope.scopes,
          externalAccountId: tokenData.externalAccountId || existing.externalAccountId,
          displayName: tokenData.displayName || existing.displayName,
          lastSyncedAt: new Date(),
          updatedAt: new Date(),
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
    } else {
      integration = await prisma.integration.create({
        data: {
          organizationId: storedState.organizationId,
          provider: storedState.service,
          status: 'CONNECTED',
          encryptedCredentials,
          scopes: tokenEnvelope.scopes,
          externalAccountId: tokenData.externalAccountId || `g-${storedState.service.toLowerCase()}`,
          displayName: tokenData.displayName || `Google ${storedState.service}`,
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
    }

    // Log immutable audit trail without exposing secrets
    await AuditRepository.log({
      organizationId: storedState.organizationId,
      actorId: storedState.userId,
      action: 'INTEGRATION_CONNECTED',
      entityType: 'INTEGRATION',
      entityId: integration.id,
      outcome: 'SUCCESS',
      metadata: {
        provider: storedState.service,
        scopes: integration.scopes,
        hasRefreshToken: Boolean(tokenData.refreshToken),
      },
    });

    return {
      integration,
      service: storedState.service,
    };
  }

  /**
   * Refreshes an expired Google access token using the stored refresh token.
   */
  public static async refreshGoogleToken(integrationId: string): Promise<string> {
    const integration = await prisma.integration.findUnique({
      where: { id: integrationId },
    });

    if (!integration) {
      throw new Error(`Integration ${integrationId} not found`);
    }

    let payload: GoogleTokenPayload;
    try {
      const decrypted = decryptToken(integration.encryptedCredentials);
      payload = JSON.parse(decrypted);
    } catch {
      await prisma.integration.update({
        where: { id: integrationId },
        data: { status: 'EXPIRED' },
      });
      throw new Error('FAILED_DECRYPT_CREDENTIALS: Re-authorization required.');
    }

    if (!payload.refreshToken || payload.refreshToken.startsWith('mock_')) {
      await prisma.integration.update({
        where: { id: integrationId },
        data: { status: 'EXPIRED' },
      });
      throw new Error('NO_REFRESH_TOKEN: Refresh token is missing or invalid. Re-authorization required.');
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error('GOOGLE_CONFIG_MISSING: Client ID or Secret missing.');
    }

    const postParams = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: payload.refreshToken,
      grant_type: 'refresh_token',
    });

    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: postParams.toString(),
    });

    if (!res.ok) {
      await prisma.integration.update({
        where: { id: integrationId },
        data: { status: 'EXPIRED' },
      });
      throw new Error(`REFRESH_FAILED: Google returned HTTP ${res.status}`);
    }

    const data: any = await res.json();
    payload.accessToken = data.access_token;
    if (data.expires_in) {
      payload.tokenExpiresAt = new Date(Date.now() + data.expires_in * 1000).toISOString();
    }

    await prisma.integration.update({
      where: { id: integrationId },
      data: {
        encryptedCredentials: encryptToken(JSON.stringify(payload)),
        status: 'CONNECTED',
        updatedAt: new Date(),
      },
    });

    return data.access_token;
  }

  /**
   * Attempts remote token revocation with Google OAuth Revocation Endpoint.
   * Returns true on success or if token is mock/unconfigured; false on network/provider error.
   */
  public static async revokeToken(integration: { encryptedCredentials?: string }): Promise<boolean> {
    if (!integration.encryptedCredentials) {
      return true;
    }

    let tokenToRevoke: string | null = null;
    try {
      const decrypted = decryptToken(integration.encryptedCredentials);
      try {
        const payload = JSON.parse(decrypted);
        tokenToRevoke = payload.refreshToken || payload.accessToken;
      } catch {
        // Plain string fallback
        tokenToRevoke = decrypted;
      }
    } catch {
      return false;
    }

    if (!tokenToRevoke || tokenToRevoke.startsWith('mock_')) {
      return true;
    }

    try {
      const res = await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(tokenToRevoke)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      return res.ok;
    } catch (err: any) {
      console.warn('[GoogleOAuthService] Remote revocation attempt failed:', err.message);
      return false;
    }
  }
}
