const { PrismaClient } = require('@prisma/client');
(async () => {
  try {
    const prisma = new PrismaClient();
    const r = await prisma.rendezVous.findMany({
      orderBy: { id: 'desc' },
      take: 20,
      include: { practicien: true, patient: true }
    });
    console.log(JSON.stringify(r, null, 2));
    await prisma.$disconnect();
  } catch (e) {
    console.error('ERR', e.message);
    process.exit(1);
  }
})();
