import { PrismaClient } from '@prisma/client'
import { withConnectionDefaults } from './database-url'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }
const datasourceUrl = withConnectionDefaults(process.env.DATABASE_URL)

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: ['error'],
    ...(datasourceUrl ? { datasourceUrl } : {}),
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
