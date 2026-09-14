import { auth } from '@/lib/auth'
export const dynamic = 'force-dynamic'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { GlobalUploadStatus } from '@/components/admin/GlobalUploadStatus'
import { RealtimeProvider } from '@/components/providers/RealtimeProvider'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session: any = await auth()
  if (!session) redirect('/login')

  // One round trip for the fresh role and the unread badge (was two queries plus a second auth() call)
  // Handle DB errors gracefully so the layout doesn't crash on connection failure
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true, _count: { select: { notifications: { where: { isRead: false } } } } },
  }).catch((err) => {
    console.error('Failed to fetch user role:', err)
    return null
  })
  const unreadCount = dbUser?._count.notifications ?? 0

  if (dbUser && dbUser.role !== session.user.role) {
    session.user.role = dbUser.role
  }

  // Only admin (and super_admin) can access admin routes
  if (!['admin', 'super_admin'].includes(session.user.role)) {
    redirect('/dashboard')
  }

  return (
    <DashboardShell role={session.user.role} user={session.user} unreadCount={unreadCount}>
      <RealtimeProvider role={session.user.role}>
        {children}
        <GlobalUploadStatus />
      </RealtimeProvider>
    </DashboardShell>
  )
}
