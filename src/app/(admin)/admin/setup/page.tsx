export const dynamic = 'force-dynamic'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { getAppSettings } from '@/lib/app-settings'
import { PlatformSettingsForm } from '@/components/admin/PlatformSettingsForm'

export const metadata = {
  title: 'Platform Setup',
}

export default async function PlatformSetupPage() {
  const session = await auth() as any
  if (session?.user?.role !== 'super_admin') redirect('/admin')

  return <PlatformSettingsForm initialSettings={await getAppSettings()} />
}
