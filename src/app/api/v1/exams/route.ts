export const dynamic = 'force-dynamic';
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ok, ERRORS } from '@/lib/api-response'
import { cacheResponse } from '@/lib/cache'
import { etagResponse } from '@/lib/etag'
import { NextRequest } from 'next/server'
import { z } from 'zod'

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  type: z.enum(['EXAM', 'ASSIGNMENT']).optional(),
  upcoming: z.preprocess(
    (val) => {
      if (val === 'false' || val === '0' || val === false) return false
      return true
    },
    z.boolean()
  ).default(true),
})

/**
 * GET /api/v1/exams
 * Fetches the list of upcoming and past exams
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) return ERRORS.UNAUTHORIZED()

    const url = new URL(req.url)
    const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams))
    if (!parsed.success) {
      return ERRORS.VALIDATION('Invalid query parameters')
    }

    const { page, limit, type, upcoming } = parsed.data
    const skip = (page - 1) * limit

    const now = new Date()

    const where = {
      isActive: true,
      archivedAt: null, // hide previous semesters

      ...(type ? { type } : {}),
      ...(upcoming
        ? { examDate: { gte: now } }
        : { examDate: { lt: now } }
      ),
    }

    // Cache key: per-user (submissions are user-specific)
    const cacheKey = `exams:${session.user.id}:p${page}:l${limit}${type ? `:t:${type}` : ''}:u:${upcoming}`

    const { items, total } = await cacheResponse(cacheKey, async () => {
      const [items, total] = await prisma.$transaction([
        prisma.exam.findMany({
          where,
          include: {
            course: {
              select: { code: true, name: true }
            },
            submissions: {
              where: { studentId: session.user.id }
            }
          },
          orderBy: { examDate: upcoming ? 'asc' : 'desc' },
          skip,
          take: limit,
        }),
        prisma.exam.count({ where })
      ])
      return { items, total }
    }, 900) // 15 minute TTL

    return etagResponse(req, items, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    }, { maxAge: 900, staleWhileRevalidate: 3600 })
  } catch (error) {
    console.error('[Exams] GET error:', error)
    return ERRORS.INTERNAL()
  }
}
