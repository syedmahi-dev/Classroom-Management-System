export const dynamic = 'force-dynamic'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ok, ERRORS } from '@/lib/api-response'
import { NextRequest } from 'next/server'
import { invalidateCachePattern } from '@/lib/cache'

/**
 * PATCH /api/v1/admin/shared-drives/subfolders/[id]
 * Toggle isHidden on a synced subfolder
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

  const subfolder = await prisma.sharedDriveSubfolder.findUnique({ where: { id: params.id } })
  if (!subfolder) return ERRORS.NOT_FOUND('Subfolder')

  let body: any
  try {
    body = await req.json()
  } catch {
    return ERRORS.VALIDATION('Invalid JSON')
  }

  const data: any = {}
  if (typeof body.isHidden === 'boolean') data.isHidden = body.isHidden

  const updated = await prisma.sharedDriveSubfolder.update({
    where: { id: params.id },
    data,
  })
  await invalidateCachePattern('shared-drives:*')

  return ok(updated)
}
