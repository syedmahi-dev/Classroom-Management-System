export const dynamic = 'force-dynamic';
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ok, ERRORS } from '@/lib/api-response'
import { invalidateCachePattern } from '@/lib/cache'
import { logAudit } from '@/lib/audit'
import { deleteFromDrive } from '@/lib/google-drive'

/**
 * DELETE /api/v1/admin/files/[id]
 * Delete a file record and remove from Google Drive (own or super_admin)
 */
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const session = await auth() as any
  if (!session?.user) return ERRORS.UNAUTHORIZED()
  if (!['admin', 'super_admin'].includes(session.user.role)) return ERRORS.FORBIDDEN()

  try {
    const existing = await prisma.fileUpload.findUnique({ where: { id: params.id } })
    if (!existing) return ERRORS.NOT_FOUND('File')

    if (existing.uploadedById !== session.user.id && session.user.role !== 'super_admin') {
      return ERRORS.FORBIDDEN()
    }

    // Delete from Google Drive
    try {
      await deleteFromDrive(existing.driveId)
    } catch (driveError) {
      console.error('[Admin Files] Drive delete failed (continuing):', driveError)
    }

    await prisma.fileUpload.delete({ where: { id: params.id } })
    await logAudit(session.user.id, 'DELETE', 'file', params.id, { name: existing.name })
    await invalidateCachePattern('files:*')

    return ok({ deleted: true })
  } catch (error) {
    console.error('[Admin Files] DELETE error:', error)
    return ERRORS.INTERNAL()
  }
}

/**
 * PATCH /api/v1/admin/files/[id]
 * Update file metadata: isHidden, folderName, category
 */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await auth() as any
  if (!session?.user) return ERRORS.UNAUTHORIZED()

  let role = session.user.role
  if (!['admin', 'super_admin'].includes(role)) {
    const dbUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true } })
    if (dbUser) role = dbUser.role
  }
  if (!['admin', 'super_admin'].includes(role)) return ERRORS.FORBIDDEN()

  const existing = await prisma.fileUpload.findUnique({ where: { id: params.id } })
  if (!existing) return ERRORS.NOT_FOUND('File')

  let body: any
  try {
    body = await req.json()
  } catch {
    return ERRORS.VALIDATION('Invalid JSON')
  }

  const data: any = {}
  if (typeof body.isHidden === 'boolean') data.isHidden = body.isHidden
  if (typeof body.folderName === 'string') data.folderName = body.folderName || null
  if (typeof body.category === 'string') data.category = body.category

  const updated = await prisma.fileUpload.update({
    where: { id: params.id },
    data,
    include: {
      course: { select: { id: true, code: true, name: true } },
      uploadedBy: { select: { id: true, name: true } },
    },
  })
  await invalidateCachePattern('files:*')

  return ok(updated)
}
