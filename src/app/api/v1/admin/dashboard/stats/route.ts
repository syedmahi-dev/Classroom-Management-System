export const dynamic = 'force-dynamic';
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ok, ERRORS } from '@/lib/api-response'
import { etagResponse } from '@/lib/etag'
import { cacheResponse } from '@/lib/cache'

export async function GET(req: Request) {
  const session = await auth() as any
  if (!session?.user) return ERRORS.UNAUTHORIZED()
  if (!['admin', 'super_admin'].includes(session.user.role)) return ERRORS.FORBIDDEN()

  try {
    const cacheKey = 'admin:dashboard:stats'
    const data = await cacheResponse(cacheKey, async () => {
      const [userCount, announcementCount, fileCount, pollCount, recentAnnouncements] = await prisma.$transaction([
        prisma.user.count(),
        prisma.announcement.count(),
        prisma.fileUpload.count(),
        prisma.poll.count(),
        prisma.announcement.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: { author: { select: { name: true } } },
        }),
      ])

      return {
        userCount,
        announcementCount,
        fileCount,
        pollCount,
        recentAnnouncements,
      }
    }, 120) // Cache stats for 2 minutes

    return etagResponse(req, data, null, { maxAge: 30, staleWhileRevalidate: 120 })
  } catch (error) {
    console.error('[Admin Dashboard Stats] GET error:', error)
    return ERRORS.INTERNAL()
  }
}
