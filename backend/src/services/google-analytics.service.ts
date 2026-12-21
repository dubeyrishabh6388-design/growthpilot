import crypto from 'node:crypto';
import { prisma } from '../config/database.js';
import { decryptToken } from '../common/utils/crypto.js';
import { GoogleOAuthService, GoogleTokenPayload } from './google-oauth.service.js';
import { AuditRepository } from '../repositories/audit.repository.js';

export interface Ga4PropertySummary {
  propertyId: string;
  displayName: string;
  accountName?: string;
  propertyType?: string;
}

export interface Ga4ReportRow {
  date: string; // YYYY-MM-DD
  channel: string; // sessionDefaultChannelGroup
  pagePath: string; // pagePath
  country: string; // country
  deviceCategory: string; // desktop, mobile, tablet
  sessions: number;
  totalUsers: number;
  engagedSessions: number;
  bounceRate: number;
  screenPageViews: number;
  conversions: number;
  revenue: number;
}

export interface Ga4SyncResult {
  websiteId: string;
  organizationId: string;
  propertyId: string;
  startDate: string;
  endDate: string;
  isBackfill: boolean;
  recordsUpserted: number;
  summaryRecordsCount: number;
  breakdownRecordsCount: number;
  totalSessions: number;
  totalUsers: number;
  totalPageViews: number;
  totalConversions: number;
  totalRevenue: number;
  syncedAt: string;
}

export class GoogleAnalyticsService {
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
   * Helper: Normalize GA4 date string (e.g. "20261110" or "2026-11-10") to "YYYY-MM-DD"
   */
  public static parseGa4Date(rawDate: string): string {
    if (!rawDate) return this.formatDate(new Date());
    const cleaned = rawDate.replace(/[^0-9]/g, '');
    if (cleaned.length === 8) {
      const y = cleaned.slice(0, 4);
      const m = cleaned.slice(4, 6);
      const d = cleaned.slice(6, 8);
      return `${y}-${m}-${d}`;
    }
    return rawDate;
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
   * GA4 intraday processing finalizes within 24 to 48 hours
   */
  public static calculateDateWindow(isBackfill: boolean = false): { startDate: string; endDate: string } {
    const now = new Date();
    // End date is T - 1 day (yesterday)
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1));

    // Start date is T - 90 days for backfill, or T - 3 days for 3-day sliding window
    const daysBack = isBackfill ? 90 : 3;
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysBack));

    return {
      startDate: this.formatDate(start),
      endDate: this.formatDate(end),
    };
  }

  /**
   * Retrieve active Google Analytics 4 integration for an organization
   */
  public static async getGa4Integration(organizationId: string) {
    const integration = await prisma.integration.findFirst({
      where: {
        organizationId,
        provider: { in: ['GA4', 'GOOGLE_ANALYTICS_4'] },
        status: { in: ['CONNECTED', 'EXPIRED'] },
      },
    });

    if (!integration) {
      throw new Error('GA4_INTEGRATION_NOT_FOUND: Google Analytics 4 is not connected for this organization.');
    }

    return integration;
  }

  /**
   * Obtain a valid, decrypted access token for GA4 API calls
   */
  public static async getValidAccessToken(integrationId: string): Promise<string> {
    const integration = await prisma.integration.findUnique({
      where: { id: integrationId },
    });

    if (!integration) {
      throw new Error(`Integration ${integrationId} not found`);
    }

    let decrypted: string;
    try {
      decrypted = decryptToken(integration.encryptedCredentials);
    } catch {
      decrypted = integration.encryptedCredentials;
    }

    let payload: GoogleTokenPayload;
    try {
      payload = JSON.parse(decrypted);
    } catch {
      payload = {
        accessToken: decrypted,
        scopes: [],
        provider: 'GA4',
      };
    }

    // Check expiration (with 60-second buffer)
    if (payload.tokenExpiresAt) {
      const expiresAt = new Date(payload.tokenExpiresAt).getTime();
      const now = Date.now();
      if (now >= expiresAt - 60000 && payload.refreshToken && !payload.refreshToken.startsWith('mock_')) {
        return await GoogleOAuthService.refreshGoogleToken(integration.id);
      }
    }

    return payload.accessToken;
  }

  /**
   * List all GA4 properties accessible to the connected Google account via Admin API
   */
  public static async listProperties(params: {
    organizationId: string;
    mockPropertiesForTesting?: Ga4PropertySummary[];
  }): Promise<Ga4PropertySummary[]> {
    const { organizationId, mockPropertiesForTesting } = params;

    if (mockPropertiesForTesting) {
      return mockPropertiesForTesting;
    }

    const integration = await this.getGa4Integration(organizationId);
    const accessToken = await this.getValidAccessToken(integration.id);

    // If token is mock or synthetic testing flag is active
    if (accessToken.startsWith('mock_') || process.env.ALLOW_SYNTHETIC_FIXTURES === 'true') {
      const websites = await prisma.website.findMany({
        where: { organizationId },
        select: { id: true, domain: true, url: true },
      });

      return websites.map((w, idx) => ({
        propertyId: `30${idx + 1}482910`,
        displayName: `${w.domain} (GA4 Web)`,
        accountName: `GrowthPilot Marketing (${w.domain})`,
        propertyType: 'PROPERTY_TYPE_ORDINARY',
      }));
    }

    // Call Google Analytics Admin API
    const res = await fetch('https://analyticsadmin.googleapis.com/v1beta/accountSummaries', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      if (res.status === 401) {
        await prisma.integration.update({
          where: { id: integration.id },
          data: { status: 'EXPIRED' },
        });
        throw new Error('GA4_AUTH_EXPIRED: Access token expired or revoked. Please re-authenticate.');
      }
      throw new Error(`GA4_ADMIN_API_ERROR: Google Admin API returned HTTP ${res.status}: ${errText}`);
    }

    const data: any = await res.json();
    const accountSummaries = data.accountSummaries || [];
    const properties: Ga4PropertySummary[] = [];

    for (const acc of accountSummaries) {
      const accountName = acc.displayName || acc.account || 'Google Analytics Account';
      const propSummaries = acc.propertySummaries || [];
      for (const p of propSummaries) {
        // p.property is typically "properties/123456789"
        const propertyId = (p.property || '').replace(/^properties\//, '');
        if (propertyId) {
          properties.push({
            propertyId,
            displayName: p.displayName || `Property ${propertyId}`,
            accountName,
            propertyType: p.propertyType || 'PROPERTY_TYPE_ORDINARY',
          });
        }
      }
    }

    return properties;
  }

  /**
   * Bind a GA4 property ID to a Website entity with strict tenant isolation
   */
  public static async bindWebsiteProperty(params: {
    organizationId: string;
    websiteId: string;
    propertyId: string;
    propertyName?: string;
  }) {
    const { organizationId, websiteId, propertyId, propertyName } = params;

    const website = await prisma.website.findFirst({
      where: {
        id: websiteId,
        organizationId,
      },
    });

    if (!website) {
      throw new Error(`WEBSITE_NOT_FOUND: Website ${websiteId} not found in this organization.`);
    }

    const currentSettings = typeof website.settings === 'object' && website.settings !== null ? website.settings : {};
    const updatedSettings = {
      ...currentSettings,
      ga4PropertyId: propertyId.trim().replace(/^properties\//, ''),
      ga4PropertyName: propertyName || `GA4 Property ${propertyId}`,
      ga4BoundAt: new Date().toISOString(),
    };

    const updated = await prisma.website.update({
      where: { id: websiteId },
      data: {
        settings: updatedSettings,
      },
    });

    await AuditRepository.log({
      organizationId,
      actorId: 'system',
      action: 'WEBSITE_UPDATED',
      entityType: 'WEBSITE',
      entityId: websiteId,
      outcome: 'SUCCESS',
      metadata: {
        boundGa4PropertyId: propertyId,
        boundGa4PropertyName: propertyName,
      },
    });

    return updated;
  }

  /**
   * Query GA4 Data API runReport endpoint for daily sessions and granular traffic
   */
  public static async queryGa4Report(params: {
    accessToken: string;
    propertyId: string;
    startDate: string;
    endDate: string;
    mockRowsForTesting?: Ga4ReportRow[];
  }): Promise<Ga4ReportRow[]> {
    const { accessToken, propertyId, startDate, endDate, mockRowsForTesting } = params;

    if (mockRowsForTesting) {
      return mockRowsForTesting;
    }

    // If mock token or testing fixture allowed
    if (accessToken.startsWith('mock_') || process.env.ALLOW_SYNTHETIC_FIXTURES === 'true') {
      const syntheticRows: Ga4ReportRow[] = [];
      const channels = ['Organic Search', 'Direct', 'Paid Search', 'Referral', 'Email'];
      const pages = ['/', '/pricing', '/features', '/blog/growth-guide', '/signup'];
      const countries = ['United States', 'United Kingdom', 'Canada', 'India', 'Germany'];
      const devices = ['desktop', 'mobile', 'tablet'];

      const start = new Date(startDate);
      const end = new Date(endDate);

      for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
        const curDate = this.formatDate(d);
        for (let i = 0; i < channels.length; i++) {
          syntheticRows.push({
            date: curDate,
            channel: channels[i],
            pagePath: pages[i % pages.length],
            country: countries[i % countries.length],
            deviceCategory: devices[i % devices.length],
            sessions: 120 + i * 25,
            totalUsers: 95 + i * 20,
            engagedSessions: 80 + i * 15,
            bounceRate: 0.35 + (i * 0.02),
            screenPageViews: 280 + i * 60,
            conversions: 8 + i * 2,
            revenue: i === 2 ? 250 : 0,
          });
        }
      }
      return syntheticRows;
    }

    const cleanPropId = propertyId.replace(/^properties\//, '');
    const url = `https://analyticsdata.googleapis.com/v1beta/properties/${cleanPropId}:runReport`;

    const requestBody = {
      dateRanges: [{ startDate, endDate }],
      dimensions: [
        { name: 'date' },
        { name: 'sessionDefaultChannelGroup' },
        { name: 'pagePath' },
        { name: 'country' },
        { name: 'deviceCategory' },
      ],
      metrics: [
        { name: 'sessions' },
        { name: 'totalUsers' },
        { name: 'engagedSessions' },
        { name: 'bounceRate' },
        { name: 'screenPageViews' },
        { name: 'conversions' },
        { name: 'purchaseRevenue' },
      ],
      limit: 10000,
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`GA4_DATA_API_ERROR: Google Data API returned HTTP ${res.status}: ${errText}`);
    }

    const data: any = await res.json();
    const rows = data.rows || [];
    const reportRows: Ga4ReportRow[] = [];

    for (const r of rows) {
      const dimVals = r.dimensionValues || [];
      const metVals = r.metricValues || [];

      const rawDate = dimVals[0]?.value || '';
      const date = this.parseGa4Date(rawDate);
      const channel = dimVals[1]?.value || 'Unassigned';
      const pagePath = dimVals[2]?.value || '/';
      const country = dimVals[3]?.value || 'Unknown';
      const deviceCategory = dimVals[4]?.value || 'desktop';

      const sessions = parseInt(metVals[0]?.value || '0', 10);
      const totalUsers = parseInt(metVals[1]?.value || '0', 10);
      const engagedSessions = parseInt(metVals[2]?.value || '0', 10);
      const bounceRate = parseFloat(metVals[3]?.value || '0');
      const screenPageViews = parseInt(metVals[4]?.value || '0', 10);
      const conversions = parseFloat(metVals[5]?.value || '0');
      const revenue = parseFloat(metVals[6]?.value || '0');

      reportRows.push({
        date,
        channel,
        pagePath,
        country,
        deviceCategory,
        sessions,
        totalUsers,
        engagedSessions,
        bounceRate,
        screenPageViews,
        conversions,
        revenue,
      });
    }

    return reportRows;
  }

  /**
   * Main sync engine: Ingests GA4 data, aggregates daily summaries, and upserts idempotently
   */
  public static async syncGa4Data(params: {
    organizationId: string;
    websiteId: string;
    startDate?: string;
    endDate?: string;
    isBackfill?: boolean;
    mockRowsForTesting?: Ga4ReportRow[];
  }): Promise<Ga4SyncResult> {
    const { organizationId, websiteId, mockRowsForTesting } = params;
    const isBackfill = Boolean(params.isBackfill);

    const integration = await this.getGa4Integration(organizationId);

    const website = await prisma.website.findFirst({
      where: { id: websiteId, organizationId },
    });

    if (!website) {
      throw new Error(`WEBSITE_NOT_FOUND: Website ${websiteId} not found in this organization.`);
    }

    const settings = (website.settings as any) || {};
    const propertyId = settings.ga4PropertyId;

    if (!propertyId) {
      throw new Error(
        `GA4_PROPERTY_NOT_BOUND: Website ${website.domain} has no GA4 property bound. Configure it in Settings.`
      );
    }

    // Determine date window
    const defaultWindow = this.calculateDateWindow(isBackfill);
    const startDate = params.startDate || defaultWindow.startDate;
    const endDate = params.endDate || defaultWindow.endDate;

    const accessToken = await this.getValidAccessToken(integration.id);

    // Query GA4 Data API
    const rows = await this.queryGa4Report({
      accessToken,
      propertyId,
      startDate,
      endDate,
      mockRowsForTesting,
    });

    // Group rows by Date for root summary generation
    const rowsByDate: Record<string, Ga4ReportRow[]> = {};
    for (const r of rows) {
      if (!rowsByDate[r.date]) {
        rowsByDate[r.date] = [];
      }
      rowsByDate[r.date].push(r);
    }

    let recordsUpserted = 0;
    let summaryRecordsCount = 0;
    let breakdownRecordsCount = 0;

    let totalSessions = 0;
    let totalUsers = 0;
    let totalPageViews = 0;
    let totalConversions = 0;
    let totalRevenue = 0;

    // Process each date
    for (const [dateStr, dateRows] of Object.entries(rowsByDate)) {
      const dateObj = new Date(`${dateStr}T00:00:00.000Z`);

      let daySessions = 0;
      let dayUsers = 0;
      let dayEngaged = 0;
      let dayPageViews = 0;
      let dayConversions = 0;
      let dayRevenue = 0;
      let weightedBounceRateSum = 0;

      for (const row of dateRows) {
        daySessions += row.sessions;
        dayUsers += row.totalUsers;
        dayEngaged += row.engagedSessions;
        dayPageViews += row.screenPageViews;
        dayConversions += row.conversions;
        dayRevenue += row.revenue;
        weightedBounceRateSum += row.bounceRate * row.sessions;
      }

      const avgBounceRate = daySessions > 0 ? weightedBounceRateSum / daySessions : 0;

      totalSessions += daySessions;
      totalUsers += dayUsers;
      totalPageViews += dayPageViews;
      totalConversions += dayConversions;
      totalRevenue += dayRevenue;

      // 1. Root Daily Summary Upsert (dimensions: {}, dimensionsHash: 'summary')
      await prisma.analyticsDaily.upsert({
        where: {
          websiteId_source_date_dimensionsHash: {
            websiteId,
            source: 'GA4',
            date: dateObj,
            dimensionsHash: 'summary',
          },
        },
        update: {
          dimensions: {},
          metrics: {
            sessions: daySessions,
            users: dayUsers,
            engagedSessions: dayEngaged,
            bounceRate: Number(avgBounceRate.toFixed(4)),
            pageviews: dayPageViews,
            conversions: dayConversions,
            revenue: Number(dayRevenue.toFixed(2)),
          },
          sourceMetadata: {
            propertyId,
            rowCount: dateRows.length,
            isBackfill,
            lastIngestedAt: new Date().toISOString(),
          },
        },
        create: {
          websiteId,
          source: 'GA4',
          date: dateObj,
          dimensions: {},
          dimensionsHash: 'summary',
          metrics: {
            sessions: daySessions,
            users: dayUsers,
            engagedSessions: dayEngaged,
            bounceRate: Number(avgBounceRate.toFixed(4)),
            pageviews: dayPageViews,
            conversions: dayConversions,
            revenue: Number(dayRevenue.toFixed(2)),
          },
          sourceMetadata: {
            propertyId,
            rowCount: dateRows.length,
            isBackfill,
            lastIngestedAt: new Date().toISOString(),
          },
        },
      });

      recordsUpserted++;
      summaryRecordsCount++;

      // 2. Granular Channel / Page Breakdown Upserts (top 20 breakdown rows per day)
      const topDateRows = [...dateRows].sort((a, b) => b.sessions - a.sessions).slice(0, 20);

      for (const row of topDateRows) {
        const dimensions = {
          channel: row.channel,
          page: row.pagePath,
          country: row.country,
          device: row.deviceCategory,
        };
        const dimHash = this.computeDimensionsHash(dimensions);

        await prisma.analyticsDaily.upsert({
          where: {
            websiteId_source_date_dimensionsHash: {
              websiteId,
              source: 'GA4',
              date: dateObj,
              dimensionsHash: dimHash,
            },
          },
          update: {
            dimensions,
            metrics: {
              sessions: row.sessions,
              users: row.totalUsers,
              engagedSessions: row.engagedSessions,
              bounceRate: Number(row.bounceRate.toFixed(4)),
              pageviews: row.screenPageViews,
              conversions: row.conversions,
              revenue: Number(row.revenue.toFixed(2)),
            },
            sourceMetadata: {
              propertyId,
              isBackfill,
              lastIngestedAt: new Date().toISOString(),
            },
          },
          create: {
            websiteId,
            source: 'GA4',
            date: dateObj,
            dimensions,
            dimensionsHash: dimHash,
            metrics: {
              sessions: row.sessions,
              users: row.totalUsers,
              engagedSessions: row.engagedSessions,
              bounceRate: Number(row.bounceRate.toFixed(4)),
              pageviews: row.screenPageViews,
              conversions: row.conversions,
              revenue: Number(row.revenue.toFixed(2)),
            },
            sourceMetadata: {
              propertyId,
              isBackfill,
              lastIngestedAt: new Date().toISOString(),
            },
          },
        });

        recordsUpserted++;
        breakdownRecordsCount++;
      }
    }

    // Update integration lastSyncedAt timestamp defensively
    await prisma.integration.updateMany({
      where: { id: integration.id },
      data: {
        lastSyncedAt: new Date(),
        status: 'CONNECTED',
      },
    });

    return {
      websiteId,
      organizationId,
      propertyId,
      startDate,
      endDate,
      isBackfill,
      recordsUpserted,
      summaryRecordsCount,
      breakdownRecordsCount,
      totalSessions,
      totalUsers,
      totalPageViews,
      totalConversions,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      syncedAt: new Date().toISOString(),
    };
  }
}
