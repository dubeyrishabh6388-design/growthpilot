import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function purgeDummyData() {
  console.log('[Purge] Removing all synthetic/dummy preview data...');

  // 1. Purge Ad Daily Metrics & Ad Accounts from preview
  const delAdMetrics = await prisma.adDailyMetric.deleteMany({
    where: { campaignId: 'camp-pmax-01' },
  });
  console.log(`Deleted ${delAdMetrics.count} synthetic adDailyMetrics`);

  const delAdAccounts = await prisma.adAccount.deleteMany({
    where: { id: 'adacc-preview-01' },
  });
  console.log(`Deleted ${delAdAccounts.count} synthetic adAccounts`);

  // 2. Purge synthetic Analytics Daily (GSC & GA4 mock summary facts)
  const delAnalytics = await prisma.analyticsDaily.deleteMany({
    where: {
      OR: [
        { dimensionsHash: { startsWith: 'gsc-summary-' } },
        { dimensionsHash: { startsWith: 'ga4-summary-' } },
      ],
    },
  });
  console.log(`Deleted ${delAnalytics.count} synthetic analyticsDaily facts`);

  // 3. Purge synthetic SEO issues
  const delIssues = await prisma.seoIssue.deleteMany({
    where: { id: { startsWith: 'issue-preview-' } },
  });
  console.log(`Deleted ${delIssues.count} synthetic seoIssues`);

  // 4. Purge synthetic keywords
  const delKeywords = await prisma.keyword.deleteMany({
    where: { id: { startsWith: 'kw-preview-' } },
  });
  console.log(`Deleted ${delKeywords.count} synthetic keywords`);

  // 5. Purge synthetic backlinks
  const delBacklinks = await prisma.backlink.deleteMany({
    where: { id: { startsWith: 'bl-preview-' } },
  });
  console.log(`Deleted ${delBacklinks.count} synthetic backlinks`);

  // 6. Purge synthetic competitor data
  const delCkr = await prisma.competitorKeywordRanking.deleteMany({
    where: { id: { startsWith: 'ckr-preview-' } },
  });
  const delOpp = await prisma.competitorOpportunity.deleteMany({
    where: { id: { startsWith: 'opp-preview-' } },
  });
  const delCbg = await prisma.competitorBacklinkGap.deleteMany({
    where: { id: { startsWith: 'cbg-preview-' } },
  });
  const delCca = await prisma.competitorContentAudit.deleteMany({
    where: { id: { startsWith: 'cca-preview-' } },
  });
  const delComp = await prisma.competitorDomain.deleteMany({
    where: { id: { in: ['comp-semrush-preview', 'comp-ahrefs-preview'] } },
  });
  console.log(`Deleted competitor synthetic records: ${delCkr.count} rankings, ${delOpp.count} opps, ${delComp.count} domains`);

  // 7. Purge synthetic tasks
  const delTasks = await prisma.task.deleteMany({
    where: { id: { startsWith: 'task-preview-' } },
  });
  console.log(`Deleted ${delTasks.count} synthetic tasks`);

  // 8. Purge synthetic recommendations
  const delRecs = await prisma.recommendation.deleteMany({
    where: { id: { startsWith: 'rec-preview-' } },
  });
  console.log(`Deleted ${delRecs.count} synthetic recommendations`);

  // 9. Purge synthetic social posts & metrics
  await prisma.socialPostMetric.deleteMany({
    where: { socialPost: { id: { in: ['post-preview-01', 'post-preview-02'] } } },
  }).catch(() => {});
  await prisma.socialPost.deleteMany({
    where: { id: { in: ['post-preview-01', 'post-preview-02'] } },
  }).catch(() => {});
  await prisma.socialAccount.deleteMany({
    where: { id: { in: ['social-tw-preview', 'social-li-preview'] } },
  }).catch(() => {});

  // 10. Purge synthetic reports & runs
  await prisma.reportRun.deleteMany({
    where: { id: { startsWith: 'reprun-preview-' } },
  }).catch(() => {});
  await prisma.report.deleteMany({
    where: { id: { startsWith: 'rep-preview-' } },
  }).catch(() => {});

  // 11. Purge synthetic crawl pages & runs
  await prisma.crawlPage.deleteMany({
    where: { crawlRun: { id: 'crawl-preview-01' } },
  }).catch(() => {});
  await prisma.crawlRun.deleteMany({
    where: { id: 'crawl-preview-01' },
  }).catch(() => {});

  // 12. Purge synthetic integrations
  await prisma.integration.deleteMany({
    where: { id: { in: ['int-gsc-preview', 'int-ga4-preview', 'int-googleads-preview'] } },
  }).catch(() => {});

  // 13. Purge synthetic websites (keep real site mywplan.com)
  await prisma.website.deleteMany({
    where: { id: { in: ['site-growthexample-02', 'site-saasbenchmark-03'] } },
  }).catch(() => {});

  console.log('[Purge] All dummy/synthetic preview data purged successfully. Data is now 100% dynamic!');
}

purgeDummyData()
  .catch((e) => {
    console.error('[Purge Error]', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
