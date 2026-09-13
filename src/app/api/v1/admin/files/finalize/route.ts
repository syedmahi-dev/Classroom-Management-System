export const dynamic = 'force-dynamic';
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { FileCategory } from '@prisma/client'
import { ok, ERRORS } from '@/lib/api-response'
import { logAudit } from '@/lib/audit'
import { publishChangeEvent } from '@/lib/publish-event'
import { notifyAll } from '@/lib/notifications'
import { makeDriveFilePublic } from '@/lib/google-drive'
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
    const body = await req.json()
    const { 
      name, courseId, category, connectedDriveId, folderName, 
      driveId, driveUrl, downloadUrl, mimeType, sizeBytes 
    } = body

    if (!driveId || !name) {
      return ERRORS.VALIDATION('driveId and name are required')
    }

    let targetDriveToken: string | undefined = undefined;
    if (connectedDriveId) {
      const drive = await prisma.connectedDrive.findUnique({ where: { id: connectedDriveId } });
      if (drive) targetDriveToken = drive.refreshToken;
    }

    // Apply public permissions if file is large (same threshold as before)
    const THRESHOLD = 300 * 1024 * 1024;
    if (sizeBytes > THRESHOLD) {
      try {
        await makeDriveFilePublic(driveId, targetDriveToken)
      } catch (e) {
        console.error('[Finalize Upload] Failed to make file public:', e)
        // Non-fatal, continue with creation
      }
    }

    // Create database record
    const fileRecord = await prisma.fileUpload.create({
      data: {
        name: name.trim(),
        driveId,
        driveUrl,
        downloadUrl: downloadUrl || null,
        mimeType,
        sizeBytes: sizeBytes || 0,
        category: category as FileCategory || 'other',
        courseId: courseId || null,
        uploadedById: session.user.id,
        connectedDriveId: connectedDriveId || null,
        folderName: folderName || null,
      },
      include: {
        course: { select: { id: true, code: true, name: true } },
        uploadedBy: { select: { id: true, name: true } },
      },
    })

    await logAudit(session.user.id, 'CREATE', 'file', fileRecord.id, {
      name: fileRecord.name,
      driveId,
    })
    await publishChangeEvent({ type: 'files:changed' })

    const categoryLabel: Record<string, string> = {
      lecture_notes: 'Lecture Note',
      assignment: 'Assignment',
      past_paper: 'Past Paper',
      syllabus: 'Syllabus',
      other: 'File',
    }
    const label = categoryLabel[category] ?? 'File'
    const courseInfo = fileRecord.course ? ` for ${fileRecord.course.code}` : ''
    await notifyAll({
      title: `New ${label} Uploaded`,
      body: `${name.trim()}${courseInfo}`,
      link: '/resources',
    }).catch((err) => console.error('[Notify] File broadcast failed:', err))

    return ok(fileRecord)
  } catch (error: any) {
    console.error('API ERROR [POST /api/v1/admin/files/finalize]:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to finalize upload' },
      { status: 500 }
    )
  }
}
