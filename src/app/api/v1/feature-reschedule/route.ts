import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ERRORS, ok } from '@/lib/api-response'
import { ReschedulePayloadSchema } from '@/lib/feature-reschedule/validators'
import { invalidateCachePattern } from '@/lib/cache'

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) return ERRORS.UNAUTHORIZED()
    
    // Only admin or super_admin can reschedule (Role Check)
    if (session.user.role !== 'admin' && session.user.role !== 'super_admin') {
      return ERRORS.FORBIDDEN()
    }

    const body = await req.json()
    const parsed = ReschedulePayloadSchema.safeParse(body)
    if (!parsed.success) return ERRORS.VALIDATION('Invalid payload')

    const { examId, newDate } = parsed.data

    // Verify exam exists
    const exam = await prisma.exam.findUnique({ where: { id: examId } })
    if (!exam) return ERRORS.NOT_FOUND('Exam')

    // Create the updated title (Append [Rescheduled] if not already present)
    const newTitle = exam.title.includes('[Rescheduled]') 
      ? exam.title 
      : `${exam.title} [Rescheduled]`

    // Perform the database update
    const updatedExam = await prisma.exam.update({
      where: { id: examId },
      data: {
        examDate: new Date(newDate),
        title: newTitle,
      }
    })

    // ⚠️ CRITICAL: Invalidate the exams cache so the UI updates instantly
    await invalidateCachePattern('exams:*')

    return ok(updatedExam)
  } catch (error) {
    console.error('[Feature Reschedule API] POST error:', error)
    return ERRORS.INTERNAL()
  }
}
