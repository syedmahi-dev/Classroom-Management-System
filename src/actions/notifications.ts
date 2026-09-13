'use server'

import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { revalidatePath } from 'next/cache'

export async function markAsRead(id: string) {
  const session = await auth()
  const user = session?.user
  if (!user) return

  try {
    await prisma.notification.update({
      where: { id, userId: user.id },
      data: { isRead: true },
    })
    revalidatePath('/notifications')
  } catch (error) {
    console.error('Failed to mark notification as read:', error)
  }
}

export async function markAllAsRead() {
  const session = await auth()
  const user = session?.user
  if (!user) return

  try {
    await prisma.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true },
    })
    revalidatePath('/notifications')
  } catch (error) {
    console.error('Failed to mark all notifications as read:', error)
  }
}

export async function clearAllNotifications() {
  const session = await auth()
  const user = session?.user
  if (!user) return

  try {
    await prisma.notification.deleteMany({
      where: { userId: user.id },
    })
    revalidatePath('/notifications')
  } catch (error) {
    console.error('Failed to clear all notifications:', error)
  }
}

export async function getUnreadCount() {
  const session = await auth()
  const user = session?.user
  if (!user) return 0

  try {
    return await prisma.notification.count({
      where: { userId: user.id, isRead: false },
    })
  } catch (error) {
    console.error('Failed to get unread count:', error)
    return 0
  }
}
