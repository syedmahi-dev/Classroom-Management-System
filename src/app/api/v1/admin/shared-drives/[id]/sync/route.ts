export const dynamic = 'force-dynamic'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ok, ERRORS } from '@/lib/api-response'
import { getAuthClient } from '@/lib/google-drive'
import { google } from 'googleapis'
import { NextRequest } from 'next/server'

/**
 * POST /api/v1/admin/shared-drives/[id]/sync
 * Sync subfolders from Google Drive (direct children only, 1 level deep)
 * Admin/CR only
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth() as any
  if (!session?.user) return ERRORS.UNAUTHORIZED()

  let role = session.user.role
  if (!['admin', 'super_admin'].includes(role)) {
    const dbUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true } })
    if (dbUser) role = dbUser.role
  }
  if (!['admin', 'super_admin'].includes(role)) return ERRORS.FORBIDDEN()

  const folder = await prisma.sharedDriveFolder.findUnique({
    where: { id: params.id },
    include: { subfolders: true },
  })
  if (!folder) return ERRORS.NOT_FOUND('Shared Drive folder')

  try {
    const authClient = getAuthClient()
    const drive = google.drive({ version: 'v3', auth: authClient })

    // List direct children that are folders
    const response = await drive.files.list({
      q: `'${folder.driveFolderId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
      fields: 'files(id, name, webViewLink)',
      orderBy: 'name',
      pageSize: 100,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    })

    const driveSubfolders = response.data.files || []
    const driveFolderIds = new Set(driveSubfolders.map(f => f.id!))

    // Upsert each subfolder
    let created = 0
    let updated = 0
    for (const sub of driveSubfolders) {
      const existing = folder.subfolders.find(s => s.driveFolderId === sub.id)
      if (existing) {
        await prisma.sharedDriveSubfolder.update({
          where: { id: existing.id },
          data: {
            name: sub.name!,
            driveUrl: sub.webViewLink || `https://drive.google.com/drive/folders/${sub.id}`,
            lastSyncedAt: new Date(),
          },
        })
        updated++
      } else {
        await prisma.sharedDriveSubfolder.create({
          data: {
            parentId: folder.id,
            name: sub.name!,
            driveFolderId: sub.id!,
            driveUrl: sub.webViewLink || `https://drive.google.com/drive/folders/${sub.id}`,
            lastSyncedAt: new Date(),
          },
        })
        created++
      }
    }

    // Soft-remove subfolders no longer present in Drive (hide them)
    const removed = folder.subfolders.filter(s => !driveFolderIds.has(s.driveFolderId))
    for (const sub of removed) {
      await prisma.sharedDriveSubfolder.update({
        where: { id: sub.id },
        data: { isHidden: true },
      })
    }

    // Re-fetch updated state
    const result = await prisma.sharedDriveFolder.findUnique({
      where: { id: params.id },
      include: {
        subfolders: { orderBy: { name: 'asc' } },
      },
    })

    try {
      const { invalidateCachePattern } = require('@/lib/cache')
      await invalidateCachePattern('shared-drives:*')
    } catch (cacheErr) {
      console.error('[SharedDrives Sync] Cache invalidation failed:', cacheErr)
    }

    return ok({
      folder: result,
      syncResult: { created, updated, removed: removed.length, totalInDrive: driveSubfolders.length },
    })
  } catch (error: any) {
    console.error('[SharedDrives Sync] Error:', error?.message || error)
    return ERRORS.INTERNAL()
  }
}
