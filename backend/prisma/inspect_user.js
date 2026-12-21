import { prisma } from '../dist/config/database.js';
import { decryptToken } from '../dist/common/utils/crypto.js';

async function main() {
  const gscInt = await prisma.integration.findFirst({ where: { provider: 'GSC' } });
  if (!gscInt) return;
  const rawToken = decryptToken(gscInt.encryptedCredentials);
  const tokenData = JSON.parse(rawToken);
  
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.accessToken}` }
  });
  const user = await res.json();
  console.log('Logged-in Google Account Info:', user);
}

main().finally(() => prisma.$disconnect());
