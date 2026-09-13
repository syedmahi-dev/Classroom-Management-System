'use client'

import dynamic from 'next/dynamic'

// Dynamic import with ssr:false — firebase/messaging webpack bundling
// can crash in dev mode. This isolates the failure from the page.
const PushNotificationManager = dynamic(
  () => import('@/components/PushNotificationManager'),
  { ssr: false }
)

export default function PushNotificationWrapper() {
  return <PushNotificationManager />
}
