const { PrismaClient } = require('@prisma/client');

// Singleton en dev pour éviter plusieurs instances avec nodemon
const globalForPrisma = globalThis;
const prisma = globalForPrisma.__prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__prisma = prisma;
}

module.exports = prisma;