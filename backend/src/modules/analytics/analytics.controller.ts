import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database.js';
import { authMiddleware } from '../../common/middleware/auth.js';
import { sendSuccess } from '../../common/utils/response.js';

export const analyticsRouter = Router();

analyticsRouter.use(authMiddleware);

// GET /api/v1/analytics/overview (Executive Dashboard)
analyticsRouter.get('/overview', async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;

  const [websites, openIssues, pendingTasks, campaigns, integrations] = await Promise.all([
    prisma.website.findMany({ where: { organizationId: orgId } }),
    prisma.seoIssue.findMany({
      where: {
        website: { organizationId: orgId },
        status: 'OPEN',
      },
    }),
    prisma.task.count({
      where: {
        organizationId: orgId,
        status: { not: 'DONE' },
      },
    }),
    prisma.campaign.findMany({
      where: { organizationId: orgId },
    }),
    prisma.integration.findMany({
      where: { organizationId: orgId },
    }),
  ]);

  const websiteIds = websites.map((w) => w.id);

  // Organic analytics facts from DB
  const analyticsFacts = websiteIds.length > 0
    ? await prisma.analyticsDaily.findMany({
        where: { websiteId: { in: websiteIds } },
      })
    : [];

  const gscFacts = analyticsFacts.filter((a) => a.source === 'GSC');
  const ga4Facts = analyticsFacts.filter((a) => a.source === 'GA4');

  const gscIntegration = integrations.find(
    (i) => i.provider === 'GOOGLE_SEARCH_CONSOLE' || i.provider === 'GSC'
  );
  const ga4Integration = integrations.find(
    (i) => i.provider === 'GOOGLE_ANALYTICS_4' || i.provider === 'GA4'
  );
  const googleAdsIntegration = integrations.find(
    (i) => i.provider === 'GOOGLE_ADS'
  );

  const hasGscData = gscFacts.length > 0;
  const hasGa4Data = ga4Facts.length > 0;

  const gscSummaryFacts = gscFacts.filter((a: any) => !a.dimensions || !(a.dimensions as any)?.query);
  const totalOrganicClicks = hasGscData
    ? (gscSummaryFacts.length > 0 ? gscSummaryFacts : gscFacts).reduce((sum, f: any) => sum + (f.metrics?.clicks || 0), 0)
    : null;
  const totalOrganicImpressions = hasGscData
    ? (gscSummaryFacts.length > 0 ? gscSummaryFacts : gscFacts).reduce((sum, f: any) => sum + (f.metrics?.impressions || 0), 0)
    : null;
  const totalSessions = hasGa4Data
    ? ga4Facts.reduce((sum, f: any) => sum + (f.metrics?.sessions || 0), 0)
    : null;
  const totalConversions = hasGa4Data
    ? ga4Facts.reduce((sum, f: any) => sum + (f.metrics?.conversions || 0), 0)
    : null;

  // Tenant-scoped Paid totals from Google Ads
  const orgAdAccounts = await prisma.adAccount.findMany({
    where: { integration: { organizationId: orgId } },
    select: { id: true },
  });
  const adAccountIds = orgAdAccounts.map((a) => a.id);

  const adMetrics = adAccountIds.length > 0
    ? await prisma.adDailyMetric.findMany({
        where: { adAccountId: { in: adAccountIds } },
      })
    : [];

  const hasAdData = adMetrics.length > 0;
  const totalCostMicros = adMetrics.reduce((sum: number, m: any) => sum + Number(m.costMicros), 0);
  const totalPaidClicks = hasAdData
    ? adMetrics.reduce((sum: number, m: any) => sum + Number(m.clicks), 0)
    : null;
  const totalPaidImpressions = hasAdData
    ? adMetrics.reduce((sum: number, m: any) => sum + Number(m.impressions), 0)
    : null;
  const totalConvValueMicros = adMetrics.reduce((sum: number, m: any) => sum + Number(m.conversionValueMicros), 0);

  const totalPaidCostUSD = hasAdData ? totalCostMicros / 1000000 : null;
  const totalConvValueUSD = hasAdData ? totalConvValueMicros / 1000000 : null;
  const blendedRoas =
    totalPaidCostUSD && totalPaidCostUSD > 0 && totalConvValueUSD != null
      ? Number((totalConvValueUSD / totalPaidCostUSD).toFixed(2))
      : null;

  const criticalIssuesCount = openIssues.filter((i) => i.severity === 'CRITICAL').length;

  return sendSuccess(res, {
    kpis: {
      organicClicks: totalOrganicClicks,
      organicImpressions: totalOrganicImpressions,
      totalSessions,
      totalConversions,
      paidSpendUSD: totalPaidCostUSD != null ? totalPaidCostUSD.toFixed(2) : null,
      paidClicks: totalPaidClicks,
      paidImpressions: totalPaidImpressions,
      blendedRoas,
      criticalIssuesCount,
      pendingTasksCount: pendingTasks,
    },
    meta: {
      source: 'Google Search Console, Google Analytics 4, Google Ads',
      dateRange: 'Last 14 Days',
      freshness: new Date().toISOString(),
      isReportingOnlyAds: true,
      channels: {
        gsc: {
          connected: !!gscIntegration,
          hasData: hasGscData,
          status: gscIntegration?.status || 'DISCONNECTED',
          lastSyncedAt: gscIntegration?.lastSyncedAt?.toISOString() || null,
          reason: !gscIntegration
            ? 'INTEGRATION_NOT_CONNECTED'
            : !hasGscData
            ? 'NO_DATA_AVAILABLE'
            : null,
        },
        ga4: {
          connected: !!ga4Integration,
          hasData: hasGa4Data,
          status: ga4Integration?.status || 'DISCONNECTED',
          lastSyncedAt: ga4Integration?.lastSyncedAt?.toISOString() || null,
          reason: !ga4Integration
            ? 'INTEGRATION_NOT_CONNECTED'
            : !hasGa4Data
            ? 'NO_DATA_AVAILABLE'
            : null,
        },
        googleAds: {
          connected: !!googleAdsIntegration,
          hasData: hasAdData,
          status: googleAdsIntegration?.status || 'DISCONNECTED',
          lastSyncedAt: googleAdsIntegration?.lastSyncedAt?.toISOString() || null,
          reason: !googleAdsIntegration
            ? 'INTEGRATION_NOT_CONNECTED'
            : !hasAdData
            ? 'NO_DATA_AVAILABLE'
            : null,
        },
      },
    },
  });
});

// GET /api/v1/analytics/organic
analyticsRouter.get('/organic', async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;
  const [websites, integration] = await Promise.all([
    prisma.website.findMany({ where: { organizationId: orgId } }),
    prisma.integration.findFirst({
      where: {
        organizationId: orgId,
        provider: { in: ['GOOGLE_SEARCH_CONSOLE', 'GSC'] },
      },
    }),
  ]);

  const websiteIds = websites.map((w) => w.id);

  const gscFacts = websiteIds.length > 0
    ? await prisma.analyticsDaily.findMany({
        where: { websiteId: { in: websiteIds }, source: 'GSC' },
        orderBy: { date: 'asc' },
      })
    : [];

  const summaryFacts = gscFacts.filter((f: any) => !f.dimensions || !(f.dimensions as any)?.query);
  const timeSeries = (summaryFacts.length > 0 ? summaryFacts : gscFacts).map((f: any) => ({
    date: new Date(f.date).toISOString().split('T')[0],
    clicks: (f.metrics as any)?.clicks ?? 0,
    impressions: (f.metrics as any)?.impressions ?? 0,
    ctr: (f.metrics as any)?.ctr != null ? (Number((f.metrics as any).ctr) * 100).toFixed(1) : '0.0',
    position: (f.metrics as any)?.position ?? null,
  }));

  // Top queries extracted directly from empirical dimensions if stored; never hardcoded
  const topQueries: Array<{ query: string; clicks: number; impressions: number; ctr: string; position: number }> = [];
  for (const f of gscFacts) {
    const dim = f.dimensions as any;
    if (dim?.query) {
      topQueries.push({
        query: dim.query,
        clicks: (f.metrics as any)?.clicks ?? 0,
        impressions: (f.metrics as any)?.impressions ?? 0,
        ctr: (f.metrics as any)?.ctr != null ? `${((f.metrics as any).ctr * 100).toFixed(1)}%` : '0.0%',
        position: (f.metrics as any)?.position ?? 0,
      });
    }
  }

  return sendSuccess(res, {
    timeSeries,
    topQueries,
    meta: {
      connected: !!integration,
      hasData: timeSeries.length > 0,
      status: integration?.status || 'DISCONNECTED',
      lastSyncedAt: integration?.lastSyncedAt?.toISOString() || null,
      reason: !integration
        ? 'INTEGRATION_NOT_CONNECTED'
        : timeSeries.length === 0
        ? 'NO_DATA_AVAILABLE'
        : null,
    },
  });
});

// GET /api/v1/analytics/paid
analyticsRouter.get('/paid', async (req: Request, res: Response) => {
  const orgId = req.user!.organizationId;

  const [integration, orgAdAccounts, campaigns] = await Promise.all([
    prisma.integration.findFirst({
      where: { organizationId: orgId, provider: 'GOOGLE_ADS' },
    }),
    prisma.adAccount.findMany({
      where: { integration: { organizationId: orgId } },
      select: { id: true },
    }),
    prisma.campaign.findMany({
      where: { organizationId: orgId, channel: { in: ['PAID_ADS', 'MULTI_CHANNEL'] } },
    }),
  ]);

  const adAccountIds = orgAdAccounts.map((a) => a.id);

  const adMetrics = adAccountIds.length > 0
    ? await prisma.adDailyMetric.findMany({
        where: { adAccountId: { in: adAccountIds } },
        orderBy: { date: 'asc' },
      })
    : [];

  const timeSeries = adMetrics.map((m: any) => {
    const costUSD = Number(m.costMicros) / 1000000;
    const clicks = Number(m.clicks);
    const impressions = Number(m.impressions);
    const convValueUSD = Number(m.conversionValueMicros) / 1000000;
    const cpc = clicks > 0 ? (costUSD / clicks).toFixed(2) : '0.00';
    const roas = costUSD > 0 ? (convValueUSD / costUSD).toFixed(2) : '0.00';
    return {
      date: new Date(m.date).toISOString().split('T')[0],
      campaignName: m.campaignName,
      spendUSD: costUSD.toFixed(2),
      clicks,
      impressions,
      cpc,
      conversions: Number(m.conversions),
      roas,
    };
  });

  const totalSpendUSD = timeSeries.reduce((s: number, d: any) => s + parseFloat(d.spendUSD), 0);
  const totalBudgetUSD = campaigns.reduce((s: number, c: any) => s + Number(c.budgetMicros) / 1000000, 0);

  const campaignList = campaigns.map((camp: any) => {
    const campMetrics = timeSeries.filter((d) => d.campaignName === camp.name);
    const campSpend = campMetrics.reduce((s: number, d: any) => s + parseFloat(d.spendUSD), 0);
    const campClicks = campMetrics.reduce((s: number, d: any) => s + d.clicks, 0);
    const campConv = campMetrics.reduce((s: number, d: any) => s + d.conversions, 0);
    const campRoas = campMetrics.length > 0 ? campMetrics[0].roas : '0.00';

    return {
      id: camp.id,
      name: camp.name,
      spendUSD: campSpend,
      clicks: campClicks,
      conversions: campConv,
      roas: parseFloat(campRoas),
      status: camp.status,
    };
  });

  return sendSuccess(res, {
    pacing: {
      monthlyBudgetUSD: totalBudgetUSD || 0,
      currentSpendUSD: totalSpendUSD.toFixed(2),
      burnRatePercent: totalBudgetUSD > 0 ? Math.round((totalSpendUSD / totalBudgetUSD) * 100) : 0,
      status: timeSeries.length > 0 ? (totalSpendUSD <= totalBudgetUSD ? 'ON_TRACK' : 'OVER_BUDGET') : 'NO_DATA',
    },
    campaigns: campaignList,
    timeSeries,
    meta: {
      connected: !!integration,
      hasData: timeSeries.length > 0,
      status: integration?.status || 'DISCONNECTED',
      lastSyncedAt: integration?.lastSyncedAt?.toISOString() || null,
      reason: !integration
        ? 'INTEGRATION_NOT_CONNECTED'
        : timeSeries.length === 0
        ? 'NO_DATA_AVAILABLE'
        : null,
    },
    restrictions: 'Google Ads MVP is strictly read-only. Modifications to budgets or bids are prohibited.',
  });
});
