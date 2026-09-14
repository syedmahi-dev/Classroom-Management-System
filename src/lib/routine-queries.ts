import { prisma } from '@/lib/prisma'
import { cacheResponse } from '@/lib/cache'
import { 
  getStudentGroup,
  getWeekStart,
  getOrderedWorkingDays,
  getWeekSpan,
  getDayName,
  getEffectiveWeekParity,
  matchesWeekParity,
  mergeRoutines
} from '@/lib/routine-logic'
import { getAppSettings } from '@/lib/app-settings'

/**
 * Look up the current week type (A or B) from the RoutineWeek table.
 * Falls back to ISO-week parity if no record exists yet.
 */
async function getWeekType(monday: Date): Promise<{ weekType: 'A' | 'B'; workingWeekNumber: number | null; isSkipped: boolean }> {
  const routineWeek = await prisma.routineWeek.findUnique({
    where: { calendarWeekStart: monday },
  })

  if (routineWeek) {
    if (routineWeek.isSkipped) {
      return { weekType: 'A', workingWeekNumber: null, isSkipped: true }
    }
    return {
      weekType: (routineWeek.weekType as 'A' | 'B') || 'A',
      workingWeekNumber: routineWeek.workingWeekNumber,
      isSkipped: false,
    }
  }

  // Fallback: auto-create the week record
  const priorWeeks = await prisma.routineWeek.count({
    where: { calendarWeekStart: { lt: monday }, isSkipped: false },
  })
  const workingWeekNumber = priorWeeks + 1
  const weekType = workingWeekNumber % 2 === 1 ? 'A' : 'B'

  try {
    await prisma.routineWeek.create({
      data: {
        calendarWeekStart: monday,
        workingWeekNumber,
        weekType,
        isSkipped: false,
      },
    })
  } catch (err: any) {
    // Unique constraint violation (P2002) - another parallel request created it already
    if (err.code === 'P2002') {
      const existing = await prisma.routineWeek.findUnique({
        where: { calendarWeekStart: monday },
      })
      if (existing) {
        return {
          weekType: (existing.weekType as 'A' | 'B') || 'A',
          workingWeekNumber: existing.workingWeekNumber,
          isSkipped: existing.isSkipped,
        }
      }
    }
    throw err
  }

  return { weekType: weekType as 'A' | 'B', workingWeekNumber, isSkipped: false }
}

export async function fetchRoutineDataInternal(
  studentId: string | null | undefined,
  dateStr?: string,
  weekStr?: string
) {
  const settings = await getAppSettings()
  const workingDays = getOrderedWorkingDays(settings)
  const studentGroup = getStudentGroup(studentId, settings.labGrouping)
  const groupFilter = studentGroup ? ['ALL', studentGroup] : ['ALL']

  const targetDate = new Date(dateStr || weekStr || new Date().toISOString())
  // First day of the week (Monday unless changed in platform settings)
  const monday = getWeekStart(targetDate, settings.weekStartDay)
  const mondayKey = monday.toISOString().slice(0, 10)

  // Cache key: unique per week or specific date + group
  const cacheDateKey = weekStr ? `w:${mondayKey}` : `d:${targetDate.toISOString().slice(0, 10)}`
  const cacheKey = `routine:${cacheDateKey}:${groupFilter.join(',')}`

  const result = await cacheResponse(cacheKey, async () => {
    // Determine date range
    const startDate = weekStr ? new Date(monday) : new Date(targetDate)
    startDate.setUTCHours(0, 0, 0, 0)
    const endDate = weekStr ? new Date(monday) : new Date(targetDate)
    if (weekStr) {
      endDate.setDate(endDate.getDate() + getWeekSpan(settings)) // Week start to last working day
    }
    endDate.setUTCHours(23, 59, 59, 999)

    // Get days to query
    const days: string[] = []
    if (weekStr) {
      days.push(...workingDays)
    } else {
      days.push(getDayName(targetDate))
    }

    // Fetch independent database queries in parallel to eliminate cloud network latency bottleneck
    const [weekInfo, baseRoutines, overrides] = await Promise.all([
      getWeekType(monday),
      prisma.baseRoutine.findMany({
        where: {
          dayOfWeek: { in: days },
          targetGroup: { in: groupFilter },
          archivedAt: null, // previous semesters are archived by the semester transition
        },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      }),
      prisma.routineOverride.findMany({
        where: {
          date: { gte: startDate, lte: endDate },
          targetGroup: { in: groupFilter },
          archivedAt: null,
        },
        include: {
          baseRoutine: { select: { id: true, courseCode: true, courseName: true } },
        },
      })
    ])

    const effectiveParity = getEffectiveWeekParity(weekInfo.weekType, studentGroup)

    // Filter biweekly labs using the working-week derived parity
    const filteredRoutines = baseRoutines.filter(
      (r) => matchesWeekParity(r, effectiveParity, settings.weekRotation)
    )

    // Merge: build the final schedule
    const merged = mergeRoutines(filteredRoutines, overrides)

    // Add makeup classes
    const makeups = overrides
      .filter((o) => o.type === 'MAKEUP')
      .map((o) => ({
        id: o.id,
        courseCode: o.courseCode || 'MAKEUP',
        courseName: o.courseName || 'Makeup Class',
        dayOfWeek: getDayName(new Date(o.date)),
        startTime: o.startTime || '00:00',
        endTime: o.endTime || '00:00',
        room: o.room || 'TBD',
        teacher: o.teacher,
        targetGroup: o.targetGroup,
        isLab: false,
        semester: null,
        createdAt: o.createdAt,
        status: 'MAKEUP' as const,
        reason: o.reason,
        overrideId: o.id,
      }))

    const finalSchedule = [...merged, ...makeups].sort((a, b) => {
      const dayDiff = workingDays.indexOf(a.dayOfWeek as any) - workingDays.indexOf(b.dayOfWeek as any)
      if (dayDiff !== 0) return dayDiff
      return a.startTime.localeCompare(b.startTime)
    })

    return {
      schedule: finalSchedule,
      meta: {
        studentGroup,
        weekType: weekInfo.weekType,
        workingWeekNumber: weekInfo.workingWeekNumber,
        isSkippedWeek: weekInfo.isSkipped,
        dateRange: { start: startDate.toISOString(), end: endDate.toISOString() },
      },
    }
  }, 86400) // 24 hour hot-cache

  return {
    success: true,
    data: result.schedule,
    meta: result.meta,
  }
}
