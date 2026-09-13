import { auth } from '@/lib/auth'
export const dynamic = 'force-dynamic'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getUnreadCount } from '@/actions/notifications'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { GlobalUploadStatus } from '@/components/admin/GlobalUploadStatus'
import { RealtimeProvider } from '@/components/providers/RealtimeProvider'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session: any = await auth()
  if (!session) redirect('/login')

  // Fetch role and unread count in parallel instead of sequentially
  // Handle DB errors gracefully so the layout doesn't crash on connection failure
  const [dbUser, unreadCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    }).catch(err => {
      console.error('Failed to fetch user role:', err)
      return null
    }),
    getUnreadCount(),
  ])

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
