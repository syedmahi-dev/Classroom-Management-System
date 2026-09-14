import { auth } from '@/lib/auth'
export const dynamic = 'force-dynamic'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getAppSettings } from '@/lib/app-settings'
import { getUnreadCount } from '@/actions/notifications'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { RealtimeProvider } from '@/components/providers/RealtimeProvider'

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const session: any = await auth()
  if (!session) redirect('/login')

  // Fetch role and unread count in parallel instead of sequentially
  // Handle DB errors gracefully so the layout doesn't crash on connection failure
  const [dbUser, unreadCount] = await Promise.all([
    session.user.id ? prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    }).catch(err => {
      console.error('Failed to fetch user role:', err)
      return null
    }) : Promise.resolve(null),
    getUnreadCount(),
  ])

  if (dbUser && dbUser.role !== session.user.role) {
    session.user.role = dbUser.role
  }

  // First sign-in of the super admin: finish Platform Setup before using the portal
  if (session.user.role === 'super_admin' && !(await getAppSettings()).setupComplete) {
    redirect('/admin/setup')
  }

  return (
    <DashboardShell role={session.user.role} user={session.user} unreadCount={unreadCount}>
      <RealtimeProvider role={session.user.role}>
        {children}
      </RealtimeProvider>
    </DashboardShell>
  )
}
