export const dynamic = 'force-dynamic'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ok, ERRORS } from '@/lib/api-response'
import { logAudit } from '@/lib/audit'
import { NextRequest } from 'next/server'
import { invalidateCachePattern } from '@/lib/cache'

/**
 * DELETE /api/v1/admin/shared-drives/[id]
 * Remove a shared Drive folder (admin only)
 */
export async function DELETE(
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

  const folder = await prisma.sharedDriveFolder.findUnique({ where: { id: params.id } })
  if (!folder) return ERRORS.NOT_FOUND('Shared Drive folder')

  // Cascade deletes subfolders via Prisma relation
  await prisma.sharedDriveFolder.delete({ where: { id: params.id } })

  await logAudit(session.user.id, 'DELETE', 'shared_drive_folder', params.id, {
    name: folder.name,
  })
  await invalidateCachePattern('shared-drives:*')

  return ok({ deleted: true })
}

/**
 * PATCH /api/v1/admin/shared-drives/[id]
 * Toggle isActive or update name on a shared Drive folder
 */
export async function PATCH(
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

  let body: any
  try {
    body = await req.json()
  } catch {
    return ERRORS.VALIDATION('Invalid JSON')
  }

  const folder = await prisma.sharedDriveFolder.findUnique({ where: { id: params.id } })
  if (!folder) return ERRORS.NOT_FOUND('Shared Drive folder')

  const data: any = {}
  if (typeof body.isActive === 'boolean') data.isActive = body.isActive
  if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim()

  const updated = await prisma.sharedDriveFolder.update({
    where: { id: params.id },
    data,
    include: { subfolders: true },
  })
  await invalidateCachePattern('shared-drives:*')

  return ok(updated)
}
