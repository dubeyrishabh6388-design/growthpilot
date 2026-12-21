import crypto from 'node:crypto';
import { prisma } from '../config/database.js';
import { decryptToken } from '../common/utils/crypto.js';
import { GoogleOAuthService, GoogleTokenPayload } from './google-oauth.service.js';
import { AuditRepository } from '../repositories/audit.repository.js';

export interface GscSiteEntry {
  siteUrl: string;
  permissionLevel: 'siteOwner' | 'siteFullUser' | 'siteRestrictedUser' | string;
}

export interface GscSearchAnalyticsRow {
  keys?: string[]; // [date, query, page, country, device]
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscSyncResult {
  websiteId: string;
  organizationId: string;
  siteUrl: string;
  startDate: string;
  endDate: string;
  isBackfill: boolean;
  recordsUpserted: number;
  summaryRecordsCount: number;
  queryRecordsCount: number;
  totalClicks: number;
  totalImpressions: number;
  syncedAt: string;
}

export class GoogleSearchConsoleService {
  /**
   * Helper: Format Date object to YYYY-MM-DD
   */
  public static formatDate(date: Date): string {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /**
   * Helper: Compute deterministic hash for dimensions to support idempotent upserts
   */
  public static computeDimensionsHash(dimensions: Record<string, any>): string {
    const keys = Object.keys(dimensions).sort();
    if (keys.length === 0) {
      return 'summary';
    }
    const sortedObj: Record<string, any> = {};
    for (const k of keys) {
      sortedObj[k] = dimensions[k];
    }
    return crypto
      .createHash('sha256')
      .update(JSON.stringify(sortedObj))
      .digest('hex')
      .slice(0, 32);
  }

  /**
   * Calculate standard sync date windows
   * GSC finalizes data with ~2 to 3 days lag
   */
  public static calculateDateWindow(isBackfill: boolean = false): { startDate: string; endDate: string } {
    const now = new Date();
    // End date is T - 2 days
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 2));
    
    // Start date is T - 92 days for 90-day backfill, or T - 5 days for 3-day sliding window
    const daysBack = isBackfill ? 92 : 5;
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysBack));

    return {
      startDate: this.formatDate(start),
      endDate: this.formatDate(end),
    };
  }

  /**
   * Retrieve active Google Search Console integration for an organization
   */
  public static async getGscIntegration(organizationId: string) {
    const integration = await prisma.integration.findFirst({
      where: {
        organizationId,
        provider: { in: ['GSC', 'GOOGLE_SEARCH_CONSOLE'] },
        status: { in: ['CONNECTED', 'EXPIRED'] },
      },
    });

    if (!integration) {
      throw new Error('GSC_INTEGRATION_NOT_FOUND: Google Search Console is not connected for this organization.');
    }

    return integration;
  }

  /**
   * Obtain a valid, decrypted access token for GSC API calls
   */
  public static async getValidAccessToken(integrationId: string): Promise<string> {
    const integration = await prisma.integration.findUnique({
      where: { id: integrationId },
    });

    if (!integration) {
      throw new Error(`Integration ${integrationId} not found`);
    }

    const decrypted = decryptToken(integration.encryptedCredentials);
    let payload: GoogleTokenPayload;
    try {
      payload = JSON.parse(decrypted);
    } catch {
      payload = {
        accessToken: decrypted,
        scopes: [],
        provider: 'GSC',
      };
    }

    // Check expiration (with 60-second buffer)
    if (payload.tokenExpiresAt) {
      const expiresAt = new Date(payload.tokenExpiresAt).getTime();
      const now = Date.now();
      if (now >= expiresAt - 60000 && payload.refreshToken && !payload.refreshToken.startsWith('mock_')) {
        // Refresh token proactively
        return await GoogleOAuthService.refreshGoogleToken(integration.id);
      }
    }

    return payload.accessToken;
  }

  /**
   * List all verified sites accessible to the connected Google account
   */
  public static async listVerifiedSites(params: {
    organizationId: string;
    mockSitesForTesting?: GscSiteEntry[];
  }): Promise<GscSiteEntry[]> {
    const { organizationId, mockSitesForTesting } = params;

    if (mockSitesForTesting) {
      return mockSitesForTesting;
    }

    const integration = await this.getGscIntegration(organizationId);
    const accessToken = await this.getValidAccessToken(integration.id);

    // If token is mock or synthetic testing flag is active
    if (accessToken.startsWith('mock_') || process.env.ALLOW_SYNTHETIC_FIXTURES === 'true') {
      const websites = await prisma.website.findMany({
        where: { organizationId },
        select: { domain: true, url: true },
      });

      return websites.map((w) => ({
        siteUrl: `sc-domain:${w.domain}`,
        permissionLevel: 'siteOwner',
      }));
    }

    // Call live Google Search Console API v1
    const res = await fetch('https://www.googleapis.com/webmasters/v3/sites', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`GSC_SITES_QUERY_FAILED: Google Search Console returned HTTP ${res.status}: ${errText}`);
    }

    const data: any = await res.json();
    const siteEntries: any[] = data.siteEntry || [];

    return siteEntries.map((item) => ({
      siteUrl: item.siteUrl,
      permissionLevel: item.permissionLevel || 'siteOwner',
    }));
  }

  /**
   * Bind a specific GSC site property to a GrowthPilot Website entity
   */
  public static async bindWebsiteProperty(params: {
    organizationId: string;
    websiteId: string;
    siteUrl: string;
  }) {
    const { organizationId, websiteId, siteUrl } = params;

    const website = await prisma.website.findFirst({
      where: { id: websiteId, organizationId },
    });

    if (!website) {
      throw new Error('WEBSITE_NOT_FOUND: Website not found or unauthorized for this organization.');
    }

    const currentSettings = (website.settings as Record<string, any>) || {};
    const updatedSettings = {
      ...currentSettings,
      gscSiteUrl: siteUrl,
      gscBoundAt: new Date().toISOString(),
    };

    const updated = await prisma.website.update({
      where: { id: websiteId },
      data: {
        settings: updatedSettings,
        updatedAt: new Date(),
      },
    });

    await AuditRepository.log({
      organizationId,
      action: 'WEBSITE_UPDATED',
      entityType: 'WEBSITE',
      entityId: websiteId,
      outcome: 'SUCCESS',
      metadata: {
        action: 'GSC_PROPERTY_BOUND',
        siteUrl,
      },
    });

    return updated;
  }

  /**
   * Query Search Analytics data from GSC API
   */
  public static async querySearchAnalytics(params: {
    accessToken: string;
    siteUrl: string;
    startDate: string;
    endDate: string;
    dimensions?: string[];
    rowLimit?: number;
    startRow?: number;
    mockRowsForTesting?: GscSearchAnalyticsRow[];
  }): Promise<GscSearchAnalyticsRow[]> {
    const {
      accessToken,
      siteUrl,
      startDate,
      endDate,
      dimensions = ['date', 'query', 'page', 'country', 'device'],
      rowLimit = 25000,
      startRow = 0,
      mockRowsForTesting,
    } = params;

    if (mockRowsForTesting) {
      return mockRowsForTesting;
    }

    if (accessToken.startsWith('mock_') || process.env.ALLOW_SYNTHETIC_FIXTURES === 'true') {
      const syntheticRows: GscSearchAnalyticsRow[] = [];
      const queries = ['growth marketing software', 'seo analytics platform', 'digital marketing intelligence', 'competitor backlink tracker', 'marketing automation tools'];
      const pages = ['/', '/features', '/pricing', '/blog/growth-guide', '/tools'];
      const countries = ['usa', 'gbr', 'can', 'ind', 'deu'];
      const devices = ['DESKTOP', 'MOBILE', 'TABLET'];

      const start = new Date(startDate);
      const end = new Date(endDate);

      for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
        const curDate = this.formatDate(d);
        for (let i = 0; i < queries.length; i++) {
          syntheticRows.push({
            keys: [curDate, queries[i], pages[i % pages.length], countries[i % countries.length], devices[i % devices.length]],
            clicks: 15 + i * 8,
            impressions: 180 + i * 45,
            ctr: Number((0.08 + i * 0.01).toFixed(4)),
            position: Number((3.2 + i * 1.1).toFixed(1)),
          });
        }
      }
      return syntheticRows;
    }

    const encodedSiteUrl = encodeURIComponent(siteUrl);
    const endpoint = `https://searchconsole.googleapis.com/v1/sites/${encodedSiteUrl}/searchAnalytics/query`;

    const body = {
      startDate,
      endDate,
      dimensions,
      rowLimit,
      startRow,
      dataState: 'final',
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`GSC_ANALYTICS_QUERY_FAILED: HTTP ${res.status}: ${errText}`);
    }

    const json: any = await res.json();
    return json.rows || [];
  }

  /**
   * Full GSC Data Ingestion and Idempotent Storage into AnalyticsDaily
   */
  public static async syncGscData(params: {
    organizationId: string;
    websiteId: string;
    isBackfill?: boolean;
    siteUrl?: string;
    mockRowsForTesting?: GscSearchAnalyticsRow[];
  }): Promise<GscSyncResult> {
    const { organizationId, websiteId, isBackfill = false, mockRowsForTesting } = params;

    // Validate website tenant ownership
    const website = await prisma.website.findFirst({
      where: { id: websiteId, organizationId },
    });

    if (!website) {
      throw new Error('WEBSITE_NOT_FOUND: Website not found or unauthorized for this organization.');
    }

    const integration = await this.getGscIntegration(organizationId);
    const accessToken = await this.getValidAccessToken(integration.id);

    // Determine siteUrl from settings or domain
    const settings = (website.settings as Record<string, any>) || {};
    const siteUrl = params.siteUrl || settings.gscSiteUrl || `sc-domain:${website.domain}`;

    // Calculate dates
    const { startDate, endDate } = this.calculateDateWindow(isBackfill);

    // Query analytics rows
    const rows = await this.querySearchAnalytics({
      accessToken,
      siteUrl,
      startDate,
      endDate,
      dimensions: ['date', 'query', 'page', 'country', 'device'],
      mockRowsForTesting,
    });

    // Group rows by date
    const dateMap = new Map<string, GscSearchAnalyticsRow[]>();
    for (const row of rows) {
      const dateStr = row.keys?.[0] || startDate;
      if (!dateMap.has(dateStr)) {
        dateMap.set(dateStr, []);
      }
      dateMap.get(dateStr)!.push(row);
    }

    let recordsUpserted = 0;
    let summaryRecordsCount = 0;
    let queryRecordsCount = 0;
    let totalClicks = 0;
    let totalImpressions = 0;

    // Process each date in parallel/batches
    for (const [dateStr, dateRows] of dateMap.entries()) {
      const rowDate = new Date(`${dateStr}T00:00:00.000Z`);

      // 1. Compute and upsert daily aggregate summary row
      let dayClicks = 0;
      let dayImpressions = 0;
      let weightedPosSum = 0;

      for (const r of dateRows) {
        dayClicks += r.clicks;
        dayImpressions += r.impressions;
        weightedPosSum += r.position * r.impressions;
      }

      const dayCtr = dayImpressions > 0 ? Number((dayClicks / dayImpressions).toFixed(4)) : 0;
      const dayAvgPos = dayImpressions > 0 ? Number((weightedPosSum / dayImpressions).toFixed(2)) : 0;

      totalClicks += dayClicks;
      totalImpressions += dayImpressions;

      const summaryHash = 'summary';
      await prisma.analyticsDaily.upsert({
        where: {
          websiteId_source_date_dimensionsHash: {
            websiteId,
            source: 'GSC',
            date: rowDate,
            dimensionsHash: summaryHash,
          },
        },
        create: {
          websiteId,
          source: 'GSC',
          date: rowDate,
          dimensionsHash: summaryHash,
          dimensions: {},
          metrics: {
            clicks: dayClicks,
            impressions: dayImpressions,
            ctr: dayCtr,
            position: dayAvgPos,
          },
          sourceMetadata: {
            siteUrl,
            syncedAt: new Date().toISOString(),
            isSummary: true,
          },
        },
        update: {
          metrics: {
            clicks: dayClicks,
            impressions: dayImpressions,
            ctr: dayCtr,
            position: dayAvgPos,
          },
          sourceMetadata: {
            siteUrl,
            syncedAt: new Date().toISOString(),
            isSummary: true,
          },
        },
      });

      recordsUpserted++;
      summaryRecordsCount++;

      // 2. Upsert granular query/page breakdown rows (limit top 100 per day to protect DB)
      const topGranularRows = dateRows.slice(0, 100);
      for (const row of topGranularRows) {
        const query = row.keys?.[1] || '';
        const page = row.keys?.[2] || '';
        const country = row.keys?.[3] || '';
        const device = row.keys?.[4] || '';

        const dimensions = { query, page, country, device };
        const dimensionsHash = this.computeDimensionsHash(dimensions);

        await prisma.analyticsDaily.upsert({
          where: {
            websiteId_source_date_dimensionsHash: {
              websiteId,
              source: 'GSC',
              date: rowDate,
              dimensionsHash,
            },
          },
          create: {
            websiteId,
            source: 'GSC',
            date: rowDate,
            dimensionsHash,
            dimensions,
            metrics: {
              clicks: row.clicks,
              impressions: row.impressions,
              ctr: row.ctr,
              position: row.position,
            },
            sourceMetadata: {
              siteUrl,
              syncedAt: new Date().toISOString(),
            },
          },
          update: {
            metrics: {
              clicks: row.clicks,
              impressions: row.impressions,
              ctr: row.ctr,
              position: row.position,
            },
            sourceMetadata: {
              siteUrl,
              syncedAt: new Date().toISOString(),
            },
          },
        });

        recordsUpserted++;
        queryRecordsCount++;
      }
    }

    // Update integration lastSyncedAt
    await prisma.integration.update({
      where: { id: integration.id },
      data: {
        status: 'CONNECTED',
        lastSyncedAt: new Date(),
        updatedAt: new Date(),
      },
    });

    return {
      websiteId,
      organizationId,
      siteUrl,
      startDate,
      endDate,
      isBackfill,
      recordsUpserted,
      summaryRecordsCount,
      queryRecordsCount,
      totalClicks,
      totalImpressions,
      syncedAt: new Date().toISOString(),
    };
  }
}
