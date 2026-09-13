export const dynamic = 'force-dynamic';
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ok, ERRORS } from '@/lib/api-response'
import { NextRequest } from 'next/server'
import { z } from 'zod'
import { cacheResponse, invalidateCache } from '@/lib/cache'
import { etagResponse } from '@/lib/etag'

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) return ERRORS.UNAUTHORIZED()

    const cacheKey = `profile:${session.user.id}`
    const user = await cacheResponse(cacheKey, async () => {
      const dbUser = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          id: true,
          email: true,
          name: true,
          avatarUrl: true,
          role: true,
          studentId: true,
          phone: true,
          bio: true,
          nickname: true,
          bloodGroup: true,
          gender: true,
          dob: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: { announcements: true, fileUploads: true, votes: true, studyGroups: true }
          }
        }
      })
      if (!dbUser) throw new Error('NOT_FOUND')
      return dbUser
    }, 600) // Cache profile for 10 minutes

    return etagResponse(req, user, null, { maxAge: 60, staleWhileRevalidate: 600 })
  } catch (error: any) {
    if (error.message === 'NOT_FOUND') return ERRORS.NOT_FOUND('User')
    console.error('[Profile] GET error:', error)
    return ERRORS.INTERNAL()
  }
}

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  bio: z.string().max(500).optional().nullable(),
  phone: z.string().optional().nullable(),
  avatarUrl: z.string().url().optional().nullable(),
  nickname: z.string().optional().nullable(),
  bloodGroup: z.string().optional().nullable(),
  gender: z.string().optional().nullable(),
  dob: z.string().optional().nullable(),
})

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) return ERRORS.UNAUTHORIZED()

    const body = await req.json()
    const parsed = updateSchema.safeParse(body)
    if (!parsed.success) return ERRORS.VALIDATION('Invalid profile data')

    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: parsed.data,
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        role: true,
        studentId: true,
        phone: true,
        bio: true,
        nickname: true,
        bloodGroup: true,
        gender: true,
        dob: true,
      }
    })

    // Invalidate profile cache on update
    const cacheKey = `profile:${session.user.id}`
    await invalidateCache(cacheKey)

    return ok(updatedUser)
  } catch (error) {
    console.error('[Profile] PATCH error:', error)
    return ERRORS.INTERNAL()
  }
}
