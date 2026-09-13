export const dynamic = 'force-dynamic'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ok, ERRORS } from '@/lib/api-response'
import { logAudit } from '@/lib/audit'
import { z } from 'zod'
import { NextRequest } from 'next/server'
import { cacheResponse, invalidateCachePattern } from '@/lib/cache'

const bodySchema = z.object({
  name: z.string().min(1).max(200),
  driveUrl: z.string().url().refine(
    (url) => url.includes('drive.google.com/drive/folders/'),
    'Must be a Google Drive folder URL'
  ),
  courseCode: z.string().optional(),
})

function extractFolderIdFromUrl(url: string): string | null {
  // Handle: https://drive.google.com/drive/folders/FOLDER_ID?usp=sharing
  const match = url.match(/\/folders\/([a-zA-Z0-9_-]+)/)
  return match ? match[1] : null
}

/**
 * GET /api/v1/admin/shared-drives
 * List all shared Drive folders (admin only for full data, students get filtered)
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth() as any
    if (!session?.user) return ERRORS.UNAUTHORIZED()

    let role = session.user.role
    if (!['admin', 'super_admin'].includes(role)) {
      const dbUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true } })
      if (dbUser) role = dbUser.role
    }

    const isAdmin = ['admin', 'super_admin'].includes(role)

    const cacheKey = `shared-drives:admin-detailed`
    const folders = await cacheResponse(cacheKey, async () => {
      return await prisma.sharedDriveFolder.findMany({
        where: isAdmin ? {} : { isActive: true },
        include: {
          subfolders: {
            where: isAdmin ? {} : { isHidden: false },
            orderBy: { name: 'asc' },
          },
          addedBy: { select: { id: true, name: true } },
        },
        orderBy: { name: 'asc' },
      })
    }, 600)

    return ok(folders)
  } catch (error) {
    console.error('[SharedDrives] GET error:', error)
    return ERRORS.INTERNAL()
  }
}

/**
 * POST /api/v1/admin/shared-drives
 * Add a new shared Drive folder link (admin/CR only)
 */
export async function POST(req: NextRequest) {
  const session = await auth() as any
  if (!session?.user) return ERRORS.UNAUTHORIZED()

  let role = session.user.role
  if (!['admin', 'super_admin'].includes(role)) {
    const dbUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true } })
    if (dbUser) role = dbUser.role
  }
  if (!['admin', 'super_admin'].includes(role)) return ERRORS.FORBIDDEN()

  let rawBody: unknown
  try {
    rawBody = await req.json()
  } catch {
    return ERRORS.VALIDATION('Invalid JSON body')
  }

  const parsed = bodySchema.safeParse(rawBody)
  if (!parsed.success) return ERRORS.VALIDATION(parsed.error.message)

  const { name, driveUrl, courseCode } = parsed.data

  const folderId = extractFolderIdFromUrl(driveUrl)
  if (!folderId) return ERRORS.VALIDATION('Could not extract folder ID from URL')

  // Check for duplicate
  const existing = await prisma.sharedDriveFolder.findUnique({ where: { driveFolderId: folderId } })
  if (existing) return ERRORS.VALIDATION('This Drive folder is already added')

  const folder = await prisma.sharedDriveFolder.create({
    data: {
      name: name.trim(),
      driveUrl,
      driveFolderId: folderId,
      courseCode: courseCode || null,
      addedById: session.user.id,
    },
    include: {
      subfolders: true,
      addedBy: { select: { id: true, name: true } },
    },
  })

  await logAudit(session.user.id, 'CREATE', 'shared_drive_folder', folder.id, {
    name: folder.name,
    driveUrl: folder.driveUrl,
  })
  await invalidateCachePattern('shared-drives:*')

  return ok(folder)
}
