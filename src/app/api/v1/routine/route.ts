export const dynamic = 'force-dynamic';
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ok, ERRORS } from '@/lib/api-response'
import { etagResponse } from '@/lib/etag'
import { NextRequest } from 'next/server'
import { z } from 'zod'
import { getStudentGroup } from '@/lib/routine-logic'
import { fetchRoutineDataInternal } from '@/lib/routine-queries'
import { getAppSettings } from '@/lib/app-settings'

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  date: z.string().optional(), // ISO date string — if provided, returns merged view for that date
  week: z.string().optional(), // ISO date string — if provided, returns merged view for the full week
})

export async function GET(req: NextRequest) {
  try {
    const session = await auth() as any
    if (!session?.user) return ERRORS.UNAUTHORIZED()

    const url = new URL(req.url)
    const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams))
    if (!parsed.success) return ERRORS.VALIDATION('Invalid query')

    const { page, limit, date, week } = parsed.data
    const studentGroup = getStudentGroup(session.user.studentId, (await getAppSettings()).labGrouping)
    const groupFilter = studentGroup ? ['ALL', studentGroup] : ['ALL']

    // If a specific date or week is requested, return merged view
    if (date || week) {
      const result = await fetchRoutineDataInternal(session.user.studentId, date, week)
      return etagResponse(req, result.data, result.meta, { maxAge: 86400, staleWhileRevalidate: 604800 })
    }

    // Default: return raw base routines (paginated)
    const skip = (page - 1) * limit
    const [items, total] = await prisma.$transaction([
      prisma.baseRoutine.findMany({
        where: { targetGroup: { in: groupFilter }, archivedAt: null },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
        skip,
        take: limit,
      }),
      prisma.baseRoutine.count({ where: { targetGroup: { in: groupFilter }, archivedAt: null } }),
    ])

    // Add status field for consistency
    const itemsWithStatus = items.map((item) => ({
      ...item,
      status: 'NORMAL' as const,
    }))

    return etagResponse(req, itemsWithStatus, {
      page, limit, total,
      totalPages: Math.ceil(total / Math.max(limit, 1)),
      studentGroup,
    }, { maxAge: 300, staleWhileRevalidate: 3600 })
  } catch (error) {
    console.error('[Routine] GET error:', error)
    return ERRORS.INTERNAL()
  }
}
