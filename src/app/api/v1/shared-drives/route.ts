export const dynamic = 'force-dynamic'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ok, ERRORS } from '@/lib/api-response'
import { cacheResponse } from '@/lib/cache'
import { etagResponse } from '@/lib/etag'
import { NextRequest } from 'next/server'

/**
 * GET /api/v1/shared-drives
 * Public endpoint — returns active shared Drive folders with visible subfolders
 * Admins see all (including hidden), students see only visible
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) return ERRORS.UNAUTHORIZED()

    const dbUser = await prisma.user.findUnique({ where: { id: (session.user as any).id }, select: { role: true } })
    const isAdmin = dbUser && ['admin', 'super_admin'].includes(dbUser.role)

    const cacheKey = `shared-drives:${isAdmin ? 'admin' : 'student'}`
    const folders = await cacheResponse(cacheKey, async () => {
      return await prisma.sharedDriveFolder.findMany({
        where: isAdmin ? {} : { isActive: true },
        include: {
          subfolders: {
            where: isAdmin ? {} : { isHidden: false },
            orderBy: { name: 'asc' },
          },
        },
        orderBy: { name: 'asc' },
      })
    }, 600) // Cache shared drives for 10 minutes

    return etagResponse(req, folders, null, { maxAge: 60, staleWhileRevalidate: 600 })
  } catch (error) {
    console.error('[SharedDrives Public] GET error:', error)
    return ERRORS.INTERNAL()
  }
}
