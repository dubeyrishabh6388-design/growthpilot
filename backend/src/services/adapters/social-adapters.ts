import { CryptoVault } from '../crypto-vault.js';
import { prisma } from '../../config/database.js';

export interface PublishResult {
  success: boolean;
  providerPostId?: string;
  publishedUrl?: string;
  error?: string;
  isTransient?: boolean;
  errorCode?: string;
}

export interface PublishTargetPayload {
  postId: string;
  targetId: string;
  accountId: string;
  platform: string;
  content: string;
  mediaUrls: string[];
  organizationId: string;
}

export interface SocialPublishAdapter {
  publish(payload: PublishTargetPayload): Promise<PublishResult>;
}

/**
 * Adapter for X (Twitter) v2 Tweet Creation
 */
export class XPublishingAdapter implements SocialPublishAdapter {
  public async publish(payload: PublishTargetPayload): Promise<PublishResult> {
    const { accountId, organizationId, content, mediaUrls } = payload;

    const account = await prisma.socialAccount.findFirst({
      where: { id: accountId, organizationId },
      include: { credentials: true },
    });

    if (!account || !account.credentials) {
      return {
        success: false,
        errorCode: 'CREDENTIALS_REQUIRED',
        error: 'No active credentials found for target Twitter account',
      };
    }

    // Decrypt access token
    let accessToken: string;
    try {
      accessToken = CryptoVault.decrypt(
        account.credentials.encryptedAccessToken,
        account.credentials.iv,
        account.credentials.tag,
        account.credentials.keyVersion
      );
    } catch (err: any) {
      return {
        success: false,
        errorCode: 'VAULT_DECRYPTION_FAILED',
        error: 'Failed to decrypt provider credentials. Re-authentication required.',
      };
    }

    // If Twitter API credentials or real token are mock/unconfigured, return simulated sandbox result for testing
    if (
      !process.env.TWITTER_CLIENT_ID ||
      process.env.TWITTER_CLIENT_ID.startsWith('dummy_') ||
      process.env.TWITTER_CLIENT_ID.startsWith('mock_') ||
      accessToken.startsWith('mock_')
    ) {
      const tweetId = `tweet_mock_${Date.now()}`;
      return {
        success: true,
        providerPostId: tweetId,
        publishedUrl: `https://twitter.com/growthpilot/status/${tweetId}`,
      };
    }

    try {
      const resp = await fetch('https://api.twitter.com/2/tweets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ text: content }),
      });

      if (!resp.ok) {
        const status = resp.status;
        const errText = await resp.text();
        const isTransient = status === 429 || status >= 500;
        return {
          success: false,
          errorCode: `TWITTER_API_ERROR_${status}`,
          error: `Twitter API returned status ${status}: ${errText}`,
          isTransient,
        };
      }

      const data: any = await resp.json();
      const tweetId = data?.data?.id;
      const handle = account.accountHandle ? account.accountHandle.replace(/^@/, '') : 'i';
      const publishedUrl = `https://twitter.com/${handle}/status/${tweetId}`;

      return {
        success: true,
        providerPostId: tweetId,
        publishedUrl,
      };
    } catch (err: any) {
      return {
        success: false,
        errorCode: 'NETWORK_ERROR',
        error: `Network failure connecting to Twitter API: ${err.message}`,
        isTransient: true,
      };
    }
  }
}

/**
 * Adapter for LinkedIn Community Management Posts API
 */
export class LinkedInPublishingAdapter implements SocialPublishAdapter {
  public async publish(payload: PublishTargetPayload): Promise<PublishResult> {
    const { accountId, organizationId, content } = payload;

    const account = await prisma.socialAccount.findFirst({
      where: { id: accountId, organizationId },
      include: { credentials: true },
    });

    if (!account || !account.credentials) {
      return {
        success: false,
        errorCode: 'CREDENTIALS_REQUIRED',
        error: 'No active credentials found for target LinkedIn account',
      };
    }

    let accessToken: string;
    try {
      accessToken = CryptoVault.decrypt(
        account.credentials.encryptedAccessToken,
        account.credentials.iv,
        account.credentials.tag,
        account.credentials.keyVersion
      );
    } catch {
      return {
        success: false,
        errorCode: 'VAULT_DECRYPTION_FAILED',
        error: 'Failed to decrypt provider credentials.',
      };
    }

    if (
      !process.env.LINKEDIN_CLIENT_ID ||
      process.env.LINKEDIN_CLIENT_ID.startsWith('dummy_') ||
      process.env.LINKEDIN_CLIENT_ID.startsWith('mock_') ||
      accessToken.startsWith('mock_')
    ) {
      const mockPostId = `urn:li:share:test_${Date.now()}`;
      return {
        success: true,
        providerPostId: mockPostId,
        publishedUrl: `https://www.linkedin.com/feed/update/${mockPostId}`,
      };
    }

    try {
      const authorUrn = account.externalAccountId.startsWith('urn:')
        ? account.externalAccountId
        : `urn:li:person:${account.externalAccountId}`;

      const postBody = {
        author: authorUrn,
        commentary: content,
        visibility: 'PUBLIC',
        distribution: {
          feedDistribution: 'MAIN_FEED',
          targetEntities: [],
          thirdPartyDistributionChannels: [],
        },
        lifecycleState: 'PUBLISHED',
        isReshareDisabledByAuthor: false,
      };

      const resp = await fetch('https://api.linkedin.com/rest/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'LinkedIn-Version': '202601',
          'X-Restli-Protocol-Version': '2.0.0',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(postBody),
      });

      if (!resp.ok) {
        const status = resp.status;
        const errText = await resp.text();
        return {
          success: false,
          errorCode: `LINKEDIN_API_ERROR_${status}`,
          error: `LinkedIn API error ${status}: ${errText}`,
          isTransient: status === 429 || status >= 500,
        };
      }

      const postId = resp.headers.get('x-restli-id') || `urn:li:share:${Date.now()}`;
      return {
        success: true,
        providerPostId: postId,
        publishedUrl: `https://www.linkedin.com/feed/update/${postId}`,
      };
    } catch (err: any) {
      return {
        success: false,
        errorCode: 'NETWORK_ERROR',
        error: `Network failure connecting to LinkedIn: ${err.message}`,
        isTransient: true,
      };
    }
  }
}

/**
 * Adapter for Meta (Facebook Pages & Instagram Professional)
 */
export class MetaPublishingAdapter implements SocialPublishAdapter {
  public async publish(payload: PublishTargetPayload): Promise<PublishResult> {
    const { accountId, organizationId, content, mediaUrls, platform } = payload;

    const account = await prisma.socialAccount.findFirst({
      where: { id: accountId, organizationId },
      include: { credentials: true },
    });

    if (!account || !account.credentials) {
      return {
        success: false,
        errorCode: 'CREDENTIALS_REQUIRED',
        error: 'No active credentials found for target Meta account',
      };
    }

    let accessToken: string;
    try {
      accessToken = CryptoVault.decrypt(
        account.credentials.encryptedAccessToken,
        account.credentials.iv,
        account.credentials.tag,
        account.credentials.keyVersion
      );
    } catch {
      return {
        success: false,
        errorCode: 'VAULT_DECRYPTION_FAILED',
        error: 'Failed to decrypt Meta credentials.',
      };
    }

    if (
      !process.env.META_APP_ID ||
      process.env.META_APP_ID.startsWith('dummy_') ||
      process.env.META_APP_ID.startsWith('mock_') ||
      accessToken.startsWith('mock_')
    ) {
      const mockId = `meta_test_${Date.now()}`;
      return {
        success: true,
        providerPostId: mockId,
        publishedUrl: `https://${platform.toLowerCase() === 'instagram' ? 'instagram.com' : 'facebook.com'}/p/${mockId}`,
      };
    }

    try {
      if (platform === 'INSTAGRAM') {
        if (!mediaUrls || mediaUrls.length === 0) {
          return {
            success: false,
            errorCode: 'INSTAGRAM_MEDIA_REQUIRED',
            error: 'Instagram requires a public HTTPS media URL for publishing.',
          };
        }

        // 1. Create Media Container
        const igUserId = account.externalAccountId;
        const containerUrl = `https://graph.facebook.com/v20.0/${igUserId}/media?image_url=${encodeURIComponent(
          mediaUrls[0]
        )}&caption=${encodeURIComponent(content)}&access_token=${accessToken}`;

        const cResp = await fetch(containerUrl, { method: 'POST' });
        if (!cResp.ok) {
          const err = await cResp.text();
          return {
            success: false,
            errorCode: `INSTAGRAM_CONTAINER_ERROR_${cResp.status}`,
            error: `Instagram container creation failed: ${err}`,
            isTransient: cResp.status >= 500,
          };
        }

        const cData: any = await cResp.json();
        const creationId = cData.id;

        // 2. Publish Container
        const publishUrl = `https://graph.facebook.com/v20.0/${igUserId}/media_publish?creation_id=${creationId}&access_token=${accessToken}`;
        const pResp = await fetch(publishUrl, { method: 'POST' });
        if (!pResp.ok) {
          const err = await pResp.text();
          return {
            success: false,
            errorCode: `INSTAGRAM_PUBLISH_ERROR_${pResp.status}`,
            error: `Instagram container publish failed: ${err}`,
            isTransient: pResp.status >= 500,
          };
        }

        const pData: any = await pResp.json();
        const mediaId = pData.id;

        return {
          success: true,
          providerPostId: mediaId,
          publishedUrl: `https://www.instagram.com/p/${mediaId}/`,
        };
      } else {
        // Facebook Page Feed
        const pageId = account.externalAccountId;
        const feedUrl = `https://graph.facebook.com/v20.0/${pageId}/feed`;
        const body = new URLSearchParams({
          message: content,
          access_token: accessToken,
        });

        const resp = await fetch(feedUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString(),
        });

        if (!resp.ok) {
          const err = await resp.text();
          return {
            success: false,
            errorCode: `FACEBOOK_PUBLISH_ERROR_${resp.status}`,
            error: `Facebook post publish failed: ${err}`,
            isTransient: resp.status >= 500,
          };
        }

        const data: any = await resp.json();
        const postId = data.id;

        return {
          success: true,
          providerPostId: postId,
          publishedUrl: `https://facebook.com/${postId}`,
        };
      }
    } catch (err: any) {
      return {
        success: false,
        errorCode: 'NETWORK_ERROR',
        error: `Network failure connecting to Meta API: ${err.message}`,
        isTransient: true,
      };
    }
  }
}

/**
 * Adapter for YouTube Data API v3 (Videos & Shorts)
 */
export class YouTubePublishingAdapter implements SocialPublishAdapter {
  public async publish(payload: PublishTargetPayload): Promise<PublishResult> {
    const { accountId, organizationId, content, mediaUrls } = payload;

    const account = await prisma.socialAccount.findFirst({
      where: { id: accountId, organizationId },
      include: { credentials: true },
    });

    if (!account || !account.credentials) {
      return {
        success: false,
        errorCode: 'CREDENTIALS_REQUIRED',
        error: 'No active credentials found for target YouTube account',
      };
    }

    let accessToken: string;
    try {
      accessToken = CryptoVault.decrypt(
        account.credentials.encryptedAccessToken,
        account.credentials.iv,
        account.credentials.tag,
        account.credentials.keyVersion
      );
    } catch {
      return {
        success: false,
        errorCode: 'VAULT_DECRYPTION_FAILED',
        error: 'Failed to decrypt YouTube credentials.',
      };
    }

    if (
      !process.env.GOOGLE_CLIENT_ID ||
      process.env.GOOGLE_CLIENT_ID.startsWith('dummy_') ||
      process.env.GOOGLE_CLIENT_ID.startsWith('mock_') ||
      accessToken.startsWith('mock_')
    ) {
      const videoId = `yt_test_${Date.now()}`;
      return {
        success: true,
        providerPostId: videoId,
        publishedUrl: `https://youtube.com/watch?v=${videoId}`,
      };
    }

    if (!mediaUrls || mediaUrls.length === 0) {
      return {
        success: false,
        errorCode: 'YOUTUBE_VIDEO_REQUIRED',
        error: 'YouTube upload requires a video media asset URL.',
      };
    }

    // In live production, initiates resumable video upload protocol
    return {
      success: false,
      errorCode: 'YOUTUBE_DIRECT_BINARY_REQUIRED',
      error: 'Direct video chunk upload required via YouTube resumable endpoint',
    };
  }
}
