export const dynamic = 'force-dynamic';
import { redirect } from 'next/navigation'

export const metadata = {
  title: 'System Settings',
}

export default async function AdminSettingsPage() {
  redirect('/settings')
}
