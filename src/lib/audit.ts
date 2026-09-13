import { prisma } from './prisma'

export async function logAudit(
  actorId: string,
  action: string,
  targetType: string,
  targetId: string,
  metadata?: Record<string, unknown>
) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId,
        action,
        targetType,
        targetId,
        metadata: metadata ? JSON.stringify(metadata) : undefined,
        createdAt: new Date(),
      },
    })
    
    // Dynamically invalidate audit-log cache patterns to avoid circular import dependencies
    try {
      const { invalidateCachePattern } = require('./cache')
      await invalidateCachePattern('audit-log:*')
    } catch (cacheErr) {
      console.error('Audit cache invalidation failed:', cacheErr)
    }
  } catch (error) {
    // Audit log failures should not break the main operation
    console.error('Audit log write failed:', error)
  }
}
