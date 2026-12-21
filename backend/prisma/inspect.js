import { prisma } from '../dist/config/database.js';
import { decryptToken } from '../dist/common/utils/crypto.js';

async function main() {
  const integrations = await prisma.integration.findMany();
  for (const i of integrations) {
    try {
      const dec = decryptToken(i.encryptedCredentials);
      console.log(`[${i.provider}] (${i.status}) =>`, dec);
    } catch (e) {
      console.log(`[${i.provider}] Error:`, e.message);
    }
  }
}

main().finally(() => prisma.$disconnect());
