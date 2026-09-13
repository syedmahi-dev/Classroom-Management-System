export const dynamic = 'force-dynamic';
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ok, ERRORS } from '@/lib/api-response'
import { createResumableUploadSession } from '@/lib/google-drive'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  const session: any = await auth()
  if (!session?.user) return ERRORS.UNAUTHORIZED()

  let role = session.user.role
  if (!['admin', 'super_admin'].includes(role)) {
    const dbUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true } })
    if (dbUser) role = dbUser.role
  }

  if (!['admin', 'super_admin'].includes(role)) return ERRORS.FORBIDDEN()

  try {
    const { fileName, mimeType, connectedDriveId } = await req.json()

    if (!fileName || !mimeType) {
      return ERRORS.VALIDATION('fileName and mimeType are required')
    }

    let targetDriveToken: string | undefined = undefined;
    if (connectedDriveId) {
      const drive = await prisma.connectedDrive.findUnique({ where: { id: connectedDriveId } });
      if (drive) targetDriveToken = drive.refreshToken;
    }

    const origin = req.headers.get('origin') || process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const uploadUrl = await createResumableUploadSession(fileName, mimeType, targetDriveToken, origin);

    return ok({ uploadUrl })
  } catch (error: any) {
    console.error('API ERROR [POST /api/v1/admin/files/upload-session]:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create upload session' },
      { status: 500 }
    )
  }
}
