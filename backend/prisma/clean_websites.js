import { prisma } from '../dist/config/database.js';

async function main() {
  const deleted = await prisma.website.deleteMany({
    where: { domain: { not: 'mywplan.com' } },
  });
  console.log(`Deleted ${deleted.count} other websites.`);

  const remaining = await prisma.website.findMany({
    select: { id: true, domain: true },
  });
  console.log('Remaining websites:', remaining);
}

main().finally(() => prisma.$disconnect());
