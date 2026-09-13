'use server'

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Role } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { invalidateCache } from '@/lib/cache'

export async function addWhitelistedStudent(formData: FormData) {
  const session = await auth() as any
  if (session?.user?.role !== 'super_admin') {
    return { error: 'Unauthorized. Only super admin can enroll students.' }
  }

  const email = (formData.get('email') as string)?.toLowerCase().trim()
  const name = (formData.get('name') as string)?.trim()
  const studentId = (formData.get('studentId') as string)?.trim() || `S-${Date.now()}`
  const section = (formData.get('section') as string)?.trim() || 'ALL'

  if (!email || !email.includes('@')) {
    return { error: 'Valid email is required.' }
  }

  try {
    // 1. Add to Pre-Configured Student Enrollment Roster
    await prisma.studentEnrollment.upsert({
      where: { email },
      update: {
        name: name || 'Student',
        studentId,
        section,
      },
      create: {
        email,
        name: name || 'Student',
        studentId,
        section,
      },
    })

    // 2. Pre-create or link User record
    const existing = await prisma.user.findUnique({ where: { email } })
    if (!existing) {
      await prisma.user.create({
        data: {
          email,
          name: name || 'Student',
          studentId,
          role: Role.student,
        },
      })
    } else {
      await prisma.user.update({
        where: { email },
        data: {
          name: name || existing.name,
          studentId: studentId || existing.studentId,
        },
      })
    }

    // Invalidate super admin list & stats caches
    await invalidateCache('admin:users:list')
    await invalidateCache('admin:dashboard:stats')

    revalidatePath('/admin/users')
    return { success: true }
  } catch (error: any) {
    console.error('Failed to add student:', error)
    return { error: 'Failed to add student to enrollment roster.' }
  }
}

export async function bulkEnrollStudents(rawText: string) {
  const session = await auth() as any
  if (session?.user?.role !== 'super_admin') {
    return { error: 'Unauthorized. Only super admin can bulk enroll students.' }
  }

  if (!rawText.trim()) {
    return { error: 'No data provided.' }
  }

  const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean)
  let count = 0

  try {
    for (const line of lines) {
      // Supports formats:
      // "email" OR "id,name,email" OR "id,email"
      const parts = line.split(/[,;\t]/).map(p => p.trim())
      let email = ''
      let name = 'Student'
      let studentId = ''
      let section = 'ALL'

      if (parts.length === 1) {
        email = parts[0].toLowerCase()
      } else if (parts.length === 2) {
        studentId = parts[0]
        email = parts[1].toLowerCase()
      } else if (parts.length >= 3) {
        studentId = parts[0]
        name = parts[1]
        email = parts[2].toLowerCase()
        if (parts[3]) section = parts[3]
      }

      if (email.includes('@')) {
        studentId = studentId || `S-${Math.floor(100000 + Math.random() * 900000)}`

        await prisma.studentEnrollment.upsert({
          where: { email },
          update: { name, studentId, section },
          create: { email, name, studentId, section },
        })

        const existing = await prisma.user.findUnique({ where: { email } })
        if (!existing) {
          await prisma.user.create({
            data: {
              email,
              name,
              studentId,
              role: Role.student,
            },
          })
        }
        count++
      }
    }

    await invalidateCache('admin:users:list')
    await invalidateCache('admin:dashboard:stats')
    revalidatePath('/admin/users')

    return { success: true, count }
  } catch (error: any) {
    console.error('Bulk enrollment failed:', error)
    return { error: 'Failed to process bulk enrollment.' }
  }
}

export async function changeUserRole(userId: string, newRole: string) {
  const session = await auth() as any
  if (session?.user?.role !== 'super_admin') {
    return { error: 'Unauthorized.' }
  }

  if (newRole === 'super_admin') {
    return { error: 'Super Admin can only be assigned via configuration or database.' }
  }

  if (!['student', 'admin'].includes(newRole)) {
    return { error: 'Invalid role.' }
  }

  try {
    const userToUpdate = await prisma.user.findUnique({ where: { id: userId } })
    if (!userToUpdate) return { error: 'User not found.' }
    
    if (userToUpdate.role === 'super_admin') {
      return { error: 'Cannot modify a super admin account.' }
    }

    await prisma.user.update({
      where: { id: userId },
      data: { role: newRole as Role },
    })

    await invalidateCache('admin:users:list')
    await invalidateCache('admin:dashboard:stats')

    revalidatePath('/admin/users')
    return { success: true }
  } catch (error) {
    console.error('Failed to update role:', error)
    return { error: 'Failed to update role.' }
  }
}
