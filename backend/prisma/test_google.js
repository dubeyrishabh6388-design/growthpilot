import { prisma } from '../dist/config/database.js';
import { decryptToken } from '../dist/common/utils/crypto.js';
import { GoogleSearchConsoleService } from '../dist/services/google-search-console.service.js';
import { GoogleAnalyticsService } from '../dist/services/google-analytics.service.js';

async function testGoogleSync() {
  const gscInt = await prisma.integration.findFirst({ where: { provider: 'GSC' } });
  if (!gscInt) {
    console.log('No GSC integration found');
    return;
  }

  console.log('Testing GSC List Verified Sites for organizationId:', gscInt.organizationId);
  try {
    const sites = await GoogleSearchConsoleService.listVerifiedSites({
      organizationId: gscInt.organizationId
    });
    console.log('Google Search Console verified sites returned from Google API:');
    console.log(JSON.stringify(sites, null, 2));
  } catch (err) {
    console.error('Error calling Google Search Console API:', err);
  }

  console.log('\nTesting GA4 List Properties:');
  try {
    const props = await GoogleAnalyticsService.listProperties({
      organizationId: gscInt.organizationId
    });
    console.log('GA4 properties returned from Google API:');
    console.log(JSON.stringify(props, null, 2));
  } catch (err) {
    console.error('Error calling GA4 API:', err);
  }
}

testGoogleSync().finally(() => prisma.$disconnect());
