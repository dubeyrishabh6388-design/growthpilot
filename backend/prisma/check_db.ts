import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const websites = await prisma.website.findMany({
    select: { id: true, domain: true, status: true }
  });
  console.log('Websites in DB:', JSON.stringify(websites, null, 2));

  const analyticsCount = await prisma.analyticsDaily.count();
  console.log('AnalyticsDaily count:', analyticsCount);

  const adDailyCount = await prisma.adDailyMetric.count();
  console.log('AdDailyMetric count:', adDailyCount);

  const integrations = await prisma.integration.findMany({
    select: { id: true, provider: true, status: true, externalAccountId: true, displayName: true, lastSyncedAt: true, encryptedCredentials: true }
  });
  console.log('Integrations in DB:');
  const { decryptToken } = await import('../dist/common/utils/crypto.js');
  for (const i of integrations) {
    let decrypted = '';
    try {
      decrypted = decryptToken(i.encryptedCredentials);
    } catch (e: any) {
      decrypted = 'ERROR: ' + e.message;
    }
    console.log(i.provider, 'Status:', i.status, 'Decrypted credentials:', decrypted.substring(0, 150));
  }

  const crawls = await prisma.crawlRun.findMany({
    select: { id: true, websiteId: true, status: true, pagesCrawled: true, healthScore: true }
  });
  console.log('CrawlRuns:', JSON.stringify(crawls, null, 2));

  const issues = await prisma.seoIssue.count();
  console.log('SeoIssues count:', issues);

  const backlinks = await prisma.backlink.findMany({
    select: { id: true, sourceDomain: true, targetUrl: true, websiteId: true, anchorText: true, status: true }
  });
  console.log('Backlinks in DB:', JSON.stringify(backlinks, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
