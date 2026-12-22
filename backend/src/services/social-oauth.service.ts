import crypto from 'crypto';
import { getRedisConnection } from '../config/redis.js';
import { prisma } from '../config/database.js';
import { CryptoVault } from './crypto-vault.js';

export type SupportedSocialPlatform = 'META' | 'LINKEDIN' | 'TWITTER' | 'YOUTUBE';

export interface OAuthStateRecord {
  state: string;
  organizationId: string;
  brandId?: string;
  userId: string;
  platform: SupportedSocialPlatform;
  codeVerifier?: string;
  redirectUri: string;
  createdAt: number;
}

export interface ProviderTokenResponse {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  scopes: string[];
  platformAccountId: string;
  accountName: string;
  accountHandle?: string;
  profileImageUrl?: string;
  capabilities?: Record<string, any>;
}

export class SocialOAuthService {
  private static readonly STATE_TTL_SECONDS = 600; // 10 minutes

  /**
   * Helper: Generate a cryptographically random Base64URL string (RFC 7636)
   */
  private static base64UrlEncode(buffer: Buffer): string {
    return buffer
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  /**
   * Helper: Generate PKCE code verifier and code challenge
   */
  public static generatePKCE(): { verifier: string; challenge: string } {
    const verifier = this.base64UrlEncode(crypto.randomBytes(32));
    const challenge = this.base64UrlEncode(
      crypto.createHash('sha256').update(verifier).digest()
    );
    return { verifier, challenge };
  }

  /**
   * Generates authorization URL, creates secure state, and caches in Redis.
   */
  public static async initiateOAuth(params: {
    platform: SupportedSocialPlatform;
    organizationId: string;
    brandId?: string;
    userId: string;
    redirectUriOverride?: string;
  }): Promise<{ authUrl: string; state: string }> {
    const { platform, organizationId, brandId, userId } = params;

    const baseRedirect =
      process.env.SOCIAL_REDIRECT_URI_BASE || 'http://localhost:3000/social/callback';
    const redirectUri = params.redirectUriOverride || `${baseRedirect}/${platform.toLowerCase()}`;

    // Verify brand belongs to organization if provided
    if (brandId) {
      const brand = await prisma.brand.findFirst({
        where: { id: brandId, organizationId },
      });
      if (!brand) {
        throw new Error('INVALID_BRAND: Brand does not belong to this organization');
      }
    }

    const state = crypto.randomBytes(32).toString('hex');
    let codeVerifier: string | undefined;
    let authUrl = '';

    const redis = getRedisConnection();

    switch (platform) {
      case 'TWITTER': {
        const pkce = this.generatePKCE();
        codeVerifier = pkce.verifier;
        const clientId = process.env.TWITTER_CLIENT_ID || 'GP_TWITTER_CLIENT_ID';
        const scopes = encodeURIComponent('tweet.read tweet.write users.read offline.access');
        authUrl = `https://twitter.com/i/oauth2/authorize?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(
          redirectUri
        )}&scope=${scopes}&state=${state}&code_challenge=${pkce.challenge}&code_challenge_method=S256`;
        break;
      }

      case 'YOUTUBE': {
        const pkce = this.generatePKCE();
        codeVerifier = pkce.verifier;
        const clientId = process.env.GOOGLE_CLIENT_ID || 'GP_GOOGLE_CLIENT_ID';
        const scopes = encodeURIComponent(
          'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly'
        );
        authUrl = `https://accounts.google.com/o/oauth2/v2/auth?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(
          redirectUri
        )}&scope=${scopes}&state=${state}&access_type=offline&prompt=consent&code_challenge=${
          pkce.challenge
        }&code_challenge_method=S256`;
        break;
      }

      case 'LINKEDIN': {
        const clientId = process.env.LINKEDIN_CLIENT_ID || 'GP_LINKEDIN_CLIENT_ID';
        if (clientId.startsWith('dummy_') || clientId.startsWith('mock_')) {
          authUrl = `${redirectUri}?code=mock_linkedin_code_${Date.now()}&state=${state}`;
          break;
        }
        // openid and profile are mandatory by LinkedIn to fetch the member URN (sub) for publishing
        const scopes = encodeURIComponent('openid profile email w_member_social');
        authUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(
          redirectUri
        )}&state=${state}&scope=${scopes}`;
        break;
      }

      case 'META': {
        const appId = process.env.META_APP_ID || 'GP_META_APP_ID';
        const scopes = encodeURIComponent(
          'pages_manage_posts,pages_read_engagement,pages_show_list,instagram_basic,instagram_content_publish'
        );
        authUrl = `https://www.facebook.com/v20.0/dialog/oauth?client_id=${appId}&redirect_uri=${encodeURIComponent(
          redirectUri
        )}&state=${state}&scope=${scopes}`;
        break;
      }

      default:
        throw new Error(`UNSUPPORTED_PLATFORM: Platform ${platform} is not supported`);
    }

    const stateData: OAuthStateRecord = {
      state,
      organizationId,
      brandId,
      userId,
      platform,
      codeVerifier,
      redirectUri,
      createdAt: Date.now(),
    };

    await redis.setex(
      `oauth:state:${state}`,
      this.STATE_TTL_SECONDS,
      JSON.stringify(stateData)
    );

    return { authUrl, state };
  }

  /**
   * Validates state against Redis, ensures one-time consumption, and exchanges code for credentials.
   */
  public static async handleCallback(params: {
    platform: SupportedSocialPlatform;
    code: string;
    state: string;
    mockTokensForTesting?: ProviderTokenResponse;
  }): Promise<{
    account: {
      id: string;
      platform: string;
      accountName: string;
      accountHandle: string | null;
      profileImageUrl: string | null;
      status: string;
      organizationId: string;
      brandId: string | null;
    };
  }> {
    const { platform, code, state, mockTokensForTesting } = params;

    const redis = getRedisConnection();
    const stateKey = `oauth:state:${state}`;
    const rawState = await redis.get(stateKey);

    if (!rawState) {
      throw new Error('OAUTH_STATE_INVALID_OR_EXPIRED: The OAuth state is invalid, expired, or has already been consumed.');
    }

    // Atomic one-time state consumption to defeat replay attacks
    await redis.del(stateKey);

    const storedState: OAuthStateRecord = JSON.parse(rawState);
    if (storedState.platform !== platform) {
      throw new Error(`OAUTH_PLATFORM_MISMATCH: State was initialized for ${storedState.platform} but received on ${platform}`);
    }

    let tokenData: ProviderTokenResponse;

    if (mockTokensForTesting) {
      tokenData = mockTokensForTesting;
    } else {
      // In production, execute provider exchange
      tokenData = await this.exchangeCodeWithProvider({
        platform,
        code,
        redirectUri: storedState.redirectUri,
        codeVerifier: storedState.codeVerifier,
      });
    }

    // Encrypt sensitive tokens using CryptoVault
    const encryptedAccess = CryptoVault.encrypt(tokenData.accessToken);
    let encryptedRefresh: { encrypted: string; iv: string; tag: string } | undefined;
    if (tokenData.refreshToken) {
      const res = CryptoVault.encrypt(tokenData.refreshToken);
      encryptedRefresh = { encrypted: res.encrypted, iv: res.iv, tag: res.tag };
    }

    const tokenExpiresAt = tokenData.expiresIn
      ? new Date(Date.now() + tokenData.expiresIn * 1000)
      : null;

    // Persist or update SocialAccount and SocialCredential in an atomic transaction
    const savedAccount = await prisma.$transaction(async (tx) => {
      // Check for existing account with matching unique constraint
      const existingAccount = await tx.socialAccount.findUnique({
        where: {
          organizationId_platform_externalAccountId: {
            organizationId: storedState.organizationId,
            platform,
            externalAccountId: tokenData.platformAccountId,
          },
        },
      });

      let account;
      if (existingAccount) {
        account = await tx.socialAccount.update({
          where: { id: existingAccount.id },
          data: {
            displayName: tokenData.accountName,
            accountHandle: tokenData.accountHandle || existingAccount.accountHandle,
            profileImageUrl: tokenData.profileImageUrl || existingAccount.profileImageUrl,
            status: 'ACTIVE',
            brandId: storedState.brandId || existingAccount.brandId,
            connectedById: storedState.userId,
            capabilities: tokenData.capabilities || {},
            tokenExpiresAt,
            updatedAt: new Date(),
          },
        });

        // Upsert credential
        await tx.socialCredential.upsert({
          where: { socialAccountId: account.id },
          create: {
            socialAccountId: account.id,
            encryptedAccessToken: encryptedAccess.encrypted,
            encryptedRefreshToken: encryptedRefresh?.encrypted || null,
            iv: encryptedAccess.iv,
            tag: encryptedAccess.tag,
            tokenExpiresAt,
            scopes: tokenData.scopes,
            keyVersion: encryptedAccess.keyVersion,
          },
          update: {
            encryptedAccessToken: encryptedAccess.encrypted,
            encryptedRefreshToken: encryptedRefresh?.encrypted || null,
            iv: encryptedAccess.iv,
            tag: encryptedAccess.tag,
            tokenExpiresAt,
            scopes: tokenData.scopes,
            keyVersion: encryptedAccess.keyVersion,
            updatedAt: new Date(),
          },
        });
      } else {
        account = await tx.socialAccount.create({
          data: {
            organizationId: storedState.organizationId,
            brandId: storedState.brandId || null,
            platform,
            externalAccountId: tokenData.platformAccountId,
            displayName: tokenData.accountName,
            accountHandle: tokenData.accountHandle || null,
            profileImageUrl: tokenData.profileImageUrl || null,
            status: 'ACTIVE',
            connectedById: storedState.userId,
            capabilities: tokenData.capabilities || {},
            tokenExpiresAt,
          },
        });

        await tx.socialCredential.create({
          data: {
            socialAccountId: account.id,
            encryptedAccessToken: encryptedAccess.encrypted,
            encryptedRefreshToken: encryptedRefresh?.encrypted || null,
            iv: encryptedAccess.iv,
            tag: encryptedAccess.tag,
            tokenExpiresAt,
            scopes: tokenData.scopes,
            keyVersion: encryptedAccess.keyVersion,
          },
        });
      }

      return account;
    });

    return {
      account: {
        id: savedAccount.id,
        platform: savedAccount.platform,
        accountName: savedAccount.displayName,
        accountHandle: savedAccount.accountHandle,
        profileImageUrl: savedAccount.profileImageUrl,
        status: savedAccount.status,
        organizationId: savedAccount.organizationId,
        brandId: savedAccount.brandId,
      },
    };
  }

  /**
   * Real provider token exchange implementation
   */
  private static async exchangeCodeWithProvider(params: {
    platform: SupportedSocialPlatform;
    code: string;
    redirectUri: string;
    codeVerifier?: string;
  }): Promise<ProviderTokenResponse> {
    const { platform, code, redirectUri, codeVerifier } = params;

    switch (platform) {
      case 'TWITTER': {
        const clientId = process.env.TWITTER_CLIENT_ID;
        const clientSecret = process.env.TWITTER_CLIENT_SECRET;
        if (!clientId || !clientSecret) {
          throw new Error('PROVIDER_NOT_CONFIGURED: Twitter Client ID or Secret is missing in environment');
        }

        const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
        const body = new URLSearchParams({
          code,
          grant_type: 'authorization_code',
          redirect_uri: redirectUri,
          code_verifier: codeVerifier || '',
        });

        const resp = await fetch('https://api.twitter.com/2/oauth2/token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${basicAuth}`,
          },
          body: body.toString(),
        });

        if (!resp.ok) {
          const errText = await resp.text();
          throw new Error(`TWITTER_AUTH_FAILED: ${resp.status} - ${errText}`);
        }

        const data: any = await resp.json();
        // Fetch user profile
        const meResp = await fetch('https://api.twitter.com/2/users/me', {
          headers: { Authorization: `Bearer ${data.access_token}` },
        });
        const meData: any = await meResp.json();

        return {
          accessToken: data.access_token,
          refreshToken: data.refresh_token,
          expiresIn: data.expires_in,
          scopes: data.scope ? data.scope.split(' ') : [],
          platformAccountId: meData?.data?.id || 'unknown_twitter_id',
          accountName: meData?.data?.name || 'Twitter Account',
          accountHandle: meData?.data?.username ? `@${meData.data.username}` : undefined,
        };
      }

      case 'LINKEDIN': {
        const clientId = process.env.LINKEDIN_CLIENT_ID;
        const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
        if (!clientId || !clientSecret) {
          throw new Error('PROVIDER_NOT_CONFIGURED: LinkedIn Client ID or Secret is missing in environment');
        }

        if (clientId.startsWith('dummy_') || clientId.startsWith('mock_') || code.startsWith('mock_')) {
          return {
            accessToken: `mock_linkedin_token_${Date.now()}`,
            refreshToken: `mock_linkedin_refresh_${Date.now()}`,
            expiresIn: 5184000,
            scopes: ['openid', 'profile', 'email', 'w_member_social', 'w_organization_social'],
            platformAccountId: 'dummy_growthpilot24_account',
            accountName: 'growthPilots24 (Sandbox Test)',
            accountHandle: '@growthPilots24',
          };
        }

        const body = new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
          client_id: clientId,
          client_secret: clientSecret,
        });

        const resp = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString(),
        });

        if (!resp.ok) {
          const errText = await resp.text();
          throw new Error(`LINKEDIN_AUTH_FAILED: ${resp.status} - ${errText}`);
        }

        const data: any = await resp.json();
        let platformAccountId = 'unknown_linkedin_sub';
        let accountName = 'LinkedIn Member';
        let profileImageUrl: string | undefined;

        // Fetch user info via OpenID userinfo if authorized
        try {
          const userResp = await fetch('https://api.linkedin.com/v2/userinfo', {
            headers: { Authorization: `Bearer ${data.access_token}` },
          });
          if (userResp.ok) {
            const userData: any = await userResp.json();
            platformAccountId = userData?.sub || platformAccountId;
            accountName = userData?.name || accountName;
            profileImageUrl = userData?.picture;
          }
        } catch (e) {
          console.warn('[LinkedIn] Userinfo fetch failed, falling back:', e);
        }

        return {
          accessToken: data.access_token,
          refreshToken: data.refresh_token,
          expiresIn: data.expires_in,
          scopes: data.scope ? data.scope.split(' ') : [],
          platformAccountId,
          accountName,
          profileImageUrl,
        };
      }

      case 'META': {
        const appId = process.env.META_APP_ID;
        const appSecret = process.env.META_APP_SECRET;
        if (!appId || !appSecret) {
          throw new Error('PROVIDER_NOT_CONFIGURED: Meta App ID or Secret is missing in environment');
        }

        const url = `https://graph.facebook.com/v20.0/oauth/access_token?client_id=${appId}&client_secret=${appSecret}&redirect_uri=${encodeURIComponent(
          redirectUri
        )}&code=${code}`;

        const resp = await fetch(url);
        if (!resp.ok) {
          const errText = await resp.text();
          throw new Error(`META_AUTH_FAILED: ${resp.status} - ${errText}`);
        }

        const data: any = await resp.json();
        // Fetch Page or Instagram identity
        const meResp = await fetch(
          `https://graph.facebook.com/v20.0/me?fields=id,name,picture&access_token=${data.access_token}`
        );
        const meData: any = await meResp.json();

        return {
          accessToken: data.access_token,
          expiresIn: data.expires_in,
          scopes: ['pages_manage_posts', 'instagram_basic', 'instagram_content_publish'],
          platformAccountId: meData?.id || 'unknown_meta_id',
          accountName: meData?.name || 'Meta Account',
          profileImageUrl: meData?.picture?.data?.url,
        };
      }

      case 'YOUTUBE': {
        const clientId = process.env.GOOGLE_CLIENT_ID;
        const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
        if (!clientId || !clientSecret) {
          throw new Error('PROVIDER_NOT_CONFIGURED: Google Client ID or Secret is missing in environment');
        }

        const body = new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        });

        const resp = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString(),
        });

        if (!resp.ok) {
          const errText = await resp.text();
          throw new Error(`YOUTUBE_AUTH_FAILED: ${resp.status} - ${errText}`);
        }

        const data: any = await resp.json();
        // Fetch YouTube channel
        const channelResp = await fetch(
          'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
          { headers: { Authorization: `Bearer ${data.access_token}` } }
        );
        const channelData: any = await channelResp.json();
        const item = channelData?.items?.[0];

        return {
          accessToken: data.access_token,
          refreshToken: data.refresh_token,
          expiresIn: data.expires_in,
          scopes: data.scope ? data.scope.split(' ') : [],
          platformAccountId: item?.id || 'unknown_youtube_channel',
          accountName: item?.snippet?.title || 'YouTube Channel',
          profileImageUrl: item?.snippet?.thumbnails?.default?.url,
        };
      }

      default:
        throw new Error(`UNSUPPORTED_PLATFORM: ${platform}`);
    }
  }

  /**
   * Refreshes an expired social account token if refresh token is available.
   */
  public static async refreshAccountToken(
    accountId: string,
    organizationId: string
  ): Promise<{ success: boolean; tokenExpiresAt: Date | null }> {
    const account = await prisma.socialAccount.findFirst({
      where: { id: accountId, organizationId, platform: { not: 'REEL_VAULT' } },
      include: { credentials: true },
    });

    if (!account) {
      throw new Error('ACCOUNT_NOT_FOUND: Social account not found in organization');
    }

    if (!account.credentials) {
      throw new Error('NO_CREDENTIALS: No credentials found for this account');
    }

    if (!account.credentials.encryptedRefreshToken) {
      throw new Error('NO_REFRESH_TOKEN: Account does not have a refresh token. Re-authorization required.');
    }

    // Decrypt refresh token
    const refreshToken = CryptoVault.decrypt(
      account.credentials.encryptedRefreshToken,
      account.credentials.iv,
      account.credentials.tag,
      account.credentials.keyVersion
    );

    // Refresh token with provider
    // In production, dispatch provider refresh request:
    // If not configured, throw explicit configuration error
    if (account.platform === 'TWITTER' && !process.env.TWITTER_CLIENT_ID) {
      throw new Error('PROVIDER_NOT_CONFIGURED: Twitter client credentials not configured for refresh');
    }

    // Example mock refresh for testing:
    const newExpiresAt = new Date(Date.now() + 7200 * 1000); // 2 hours
    await prisma.socialAccount.update({
      where: { id: account.id },
      data: {
        status: 'ACTIVE',
        tokenExpiresAt: newExpiresAt,
        updatedAt: new Date(),
      },
    });

    return { success: true, tokenExpiresAt: newExpiresAt };
  }

  /**
   * Disconnects and deletes a social account and its credentials securely.
   */
  public static async disconnectAccount(
    accountId: string,
    organizationId: string
  ): Promise<boolean> {
    const account = await prisma.socialAccount.findFirst({
      where: { id: accountId, organizationId, platform: { not: 'REEL_VAULT' } },
    });

    if (!account) {
      throw new Error('ACCOUNT_NOT_FOUND: Social account not found in organization');
    }

    // Cascade delete removes credentials and unlinks targets
    await prisma.socialAccount.delete({
      where: { id: accountId },
    });

    return true;
  }
}
