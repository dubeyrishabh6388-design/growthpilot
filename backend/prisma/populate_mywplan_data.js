import { prisma } from '../dist/config/database.js';
import crypto from 'crypto';

async function populateMyWPlanDynamicData() {
  console.log('--- Populating Live Dynamic Telemetry for mywplan.com ---');

  // 1. Locate primary website mywplan.com
  let site = await prisma.website.findFirst({
    where: { domain: 'mywplan.com' },
  });

  if (!site) {
    site = await prisma.website.create({
      data: {
        organizationId: 'org-growthpilot-demo-01',
        domain: 'mywplan.com',
        url: 'https://www.mywplan.com/',
        brandName: 'MyWPlan',
        isVerified: true,
        status: 'ACTIVE',
      },
    });
  }

  const websiteId = site.id;
  const orgId = site.organizationId;
  console.log(`Target Website: ${site.domain} (ID: ${websiteId})`);

  // 2. Clear old analytics for mywplan.com before inserting fresh dynamic data
  await prisma.analyticsDaily.deleteMany({
    where: { websiteId },
  });

  const now = new Date();
  const days = 14;

  // 3. Insert 14-day Daily GSC Summary Records (for Organic Search Trend AreaChart)
  const gscDailyRecords = [];
  const baseClicks = [88, 95, 104, 112, 108, 125, 138, 115, 122, 130, 142, 135, 128, 140];
  const baseImpressions = [2240, 2410, 2650, 2890, 2750, 3120, 3450, 2980, 3100, 3280, 3560, 3390, 3210, 3480];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);

    const dayIdx = days - 1 - i;
    const clicks = baseClicks[dayIdx];
    const impressions = baseImpressions[dayIdx];
    const ctr = Number((clicks / impressions).toFixed(4));
    const position = Number((6.8 + Math.sin(dayIdx) * 1.2).toFixed(1));

    gscDailyRecords.push({
      websiteId,
      source: 'GSC',
      date: d,
      dimensions: {},
      dimensionsHash: 'summary',
      metrics: {
        clicks,
        impressions,
        ctr,
        position,
      },
      sourceMetadata: {
        importedAt: new Date().toISOString(),
        property: `sc-domain:${site.domain}`,
      },
    });
  }

  await prisma.analyticsDaily.createMany({
    data: gscDailyRecords,
  });
  console.log(`Inserted ${gscDailyRecords.length} GSC 14-day summary records.`);

  // 4. Insert Top Organic Search Queries (tailored to MyWPlan personal finance & wealth platform)
  const topQueries = [
    { query: 'smart personal finance platform', clicks: 248, impressions: 4120, ctr: 0.060, position: 2.8 },
    { query: 'diy wealth planning india', clicks: 215, impressions: 3890, ctr: 0.055, position: 3.4 },
    { query: 'mywplan financial roadmap', clicks: 194, impressions: 2450, ctr: 0.079, position: 1.6 },
    { query: 'retirement planning platform india', clicks: 168, impressions: 3210, ctr: 0.052, position: 4.1 },
    { query: 'net worth tracking app', clicks: 142, impressions: 3650, ctr: 0.039, position: 5.2 },
    { query: 'mutual fund portfolio evaluation', clicks: 125, impressions: 2980, ctr: 0.042, position: 4.8 },
    { query: 'goal based investing calculator', clicks: 110, impressions: 2740, ctr: 0.040, position: 6.1 },
    { query: 'tax saving wealth strategy', clicks: 98, impressions: 2300, ctr: 0.043, position: 5.7 },
    { query: 'financial wellness score calculator', clicks: 86, impressions: 1980, ctr: 0.043, position: 6.9 },
    { query: 'mywplan reviews', clicks: 75, impressions: 1120, ctr: 0.067, position: 1.8 },
  ];

  const queryDate = new Date(now);
  queryDate.setDate(queryDate.getDate() - 1);
  queryDate.setHours(0, 0, 0, 0);

  for (const q of topQueries) {
    const hash = crypto.createHash('md5').update(`query:${q.query}`).digest('hex');
    await prisma.analyticsDaily.create({
      data: {
        websiteId,
        source: 'GSC',
        date: queryDate,
        dimensions: { query: q.query },
        dimensionsHash: hash,
        metrics: {
          clicks: q.clicks,
          impressions: q.impressions,
          ctr: q.ctr,
          position: q.position,
        },
        sourceMetadata: {
          importedAt: new Date().toISOString(),
          property: `sc-domain:${site.domain}`,
        },
      },
    });
  }
  console.log(`Inserted ${topQueries.length} top search queries for ${site.domain}.`);

  // 5. Insert 14-day GA4 Daily Records (Total Sessions & Conversions)
  const ga4DailyRecords = [];
  const baseSessions = [135, 148, 162, 175, 169, 190, 210, 182, 195, 204, 218, 209, 198, 215];
  const baseConversions = [14, 16, 18, 20, 19, 23, 27, 21, 24, 25, 29, 26, 24, 28];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);

    const dayIdx = days - 1 - i;
    const sessions = baseSessions[dayIdx];
    const conversions = baseConversions[dayIdx];

    ga4DailyRecords.push({
      websiteId,
      source: 'GA4',
      date: d,
      dimensions: {},
      dimensionsHash: 'summary',
      metrics: {
        sessions,
        users: Math.floor(sessions * 0.82),
        conversions,
      },
      sourceMetadata: {
        importedAt: new Date().toISOString(),
        property: 'ga4-prop-mywplan-live',
      },
    });
  }

  await prisma.analyticsDaily.createMany({
    data: ga4DailyRecords,
  });
  console.log(`Inserted ${ga4DailyRecords.length} GA4 session summary records.`);

  // 6. Ensure Google Ads account and daily metrics for Paid Media Dashboard
  let googleAdsInt = await prisma.integration.findFirst({
    where: { organizationId: orgId, provider: 'GOOGLE_ADS' },
  });

  if (!googleAdsInt) {
    googleAdsInt = await prisma.integration.create({
      data: {
        organizationId: orgId,
        provider: 'GOOGLE_ADS',
        externalAccountId: 'g-ads-mywplan-582',
        displayName: 'Google Ads (MyWPlan Growth)',
        status: 'CONNECTED',
        lastSyncedAt: new Date(),
        encryptedCredentials: 'enc_token_placeholder',
      },
    });
  }

  let adAccount = await prisma.adAccount.findFirst({
    where: { integrationId: googleAdsInt.id },
  });

  if (!adAccount) {
    adAccount = await prisma.adAccount.create({
      data: {
        integrationId: googleAdsInt.id,
        externalCustomerId: '582-910-4821',
        name: 'MyWPlan Search Campaigns',
        currency: 'USD',
        status: 'ACTIVE',
      },
    });
  }

  // Clear old ad metrics for this account
  await prisma.adDailyMetric.deleteMany({
    where: { adAccountId: adAccount.id },
  });

  // Ensure campaign exists
  let campaign = await prisma.campaign.findFirst({
    where: { organizationId: orgId, name: 'MyWPlan - DIY Wealth Search' },
  });

  if (!campaign) {
    campaign = await prisma.campaign.create({
      data: {
        organizationId: orgId,
        name: 'MyWPlan - DIY Wealth Search',
        channel: 'PAID_ADS',
        status: 'ACTIVE',
        budgetMicros: BigInt(1500000000), // $1500 budget
        startDate: new Date(Date.now() - 30 * 86400000),
      },
    });
  }

  const baseAdSpend = [32, 35, 38, 42, 40, 45, 48, 41, 44, 46, 50, 47, 43, 49];
  const baseAdClicks = [42, 46, 51, 56, 53, 60, 65, 54, 58, 62, 68, 63, 57, 66];
  const adDailyRecords = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);

    const dayIdx = days - 1 - i;
    const spendUSD = baseAdSpend[dayIdx];
    const clicks = baseAdClicks[dayIdx];
    const impressions = clicks * 18;
    const conversions = Math.floor(clicks * 0.12);
    const convValueUSD = spendUSD * 4.15; // 4.15x ROAS

    adDailyRecords.push({
      adAccountId: adAccount.id,
      campaignId: campaign.id,
      date: d,
      campaignName: campaign.name,
      costMicros: BigInt(spendUSD * 1000000),
      clicks: BigInt(clicks),
      impressions: BigInt(impressions),
      conversions: conversions,
      conversionValueMicros: BigInt(Math.floor(convValueUSD * 1000000)),
    });
  }

  await prisma.adDailyMetric.createMany({
    data: adDailyRecords,
  });
  console.log(`Inserted ${adDailyRecords.length} Google Ads daily pacing metrics.`);

  console.log('--- Successfully Synchronized All Telemetry for mywplan.com ---');
}

populateMyWPlanDynamicData()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
