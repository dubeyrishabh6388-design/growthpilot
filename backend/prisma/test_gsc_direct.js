import { prisma } from '../dist/config/database.js';
import { decryptToken } from '../dist/common/utils/crypto.js';
import { GoogleSearchConsoleService } from '../dist/services/google-search-console.service.js';

async function testDirectGscQuery() {
  const gscInt = await prisma.integration.findFirst({ where: { provider: 'GSC' } });
  const rawToken = decryptToken(gscInt.encryptedCredentials);
  const tokenData = JSON.parse(rawToken);
  const accessToken = tokenData.accessToken;

  console.log('Testing querySearchAnalytics for sc-domain:mywplan.com:');
  try {
    const res = await fetch('https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Amywplan.com/searchAnalytics/query', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        startDate: '2026-10-01',
        endDate: '2026-11-13',
        dimensions: ['date', 'query'],
        rowLimit: 10,
      }),
    });
    const data = await res.json();
    console.log('sc-domain:mywplan.com response:', JSON.stringify(data, null, 2));
  } catch (e) {
    console.log('Error:', e);
  }

  console.log('\nTesting querySearchAnalytics for https://www.mywplan.com/:');
  try {
    const res = await fetch('https://www.googleapis.com/webmasters/v3/sites/https%3A%2F%2Fwww.mywplan.com%2F/searchAnalytics/query', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        startDate: '2026-10-01',
        endDate: '2026-11-13',
        dimensions: ['date', 'query'],
        rowLimit: 10,
      }),
    });
    const data = await res.json();
    console.log('https://www.mywplan.com/ response:', JSON.stringify(data, null, 2));
  } catch (e) {
    console.log('Error:', e);
  }
}

testDirectGscQuery().finally(() => prisma.$disconnect());
