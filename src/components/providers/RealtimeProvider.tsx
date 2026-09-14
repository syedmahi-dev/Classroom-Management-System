'use client'

import { useEffect, useRef } from 'react'
import { useRealtimeEvents } from '@/hooks/useRealtimeEvents'
import { useRouter } from 'next/navigation'

import { STUDENT_NAV, ADMIN_NAV } from '@/config/navigation'
import { useAppSettings } from '@/components/providers/AppSettingsProvider'

export function RealtimeProvider({ children, role }: { children: React.ReactNode, role: string }) {
  useRealtimeEvents()
  const { workingDays } = useAppSettings()
  const fetched = useRef(false)
  const router = useRouter()

  useEffect(() => {
    if (!fetched.current) {
      fetched.current = true
      
      // 1. Trigger background waterfall for all API data (Dynamic import to break circularity)
      import('@/lib/prefetch-all').then(m => m.prefetchAll(role, workingDays)).catch(console.error)
      
      // 2. Prefetch all main Next.js RSC payloads from navigation config
      const navItems = role === 'student' ? STUDENT_NAV : ADMIN_NAV
      navItems.forEach(item => {
        try {
          if (item.href !== '#') {
            router.prefetch(item.href)
          }
        } catch (e) {
          console.warn(`Failed to prefetch route ${item.href}:`, e)
        }
      })
    }
  }, [router, role, workingDays])

  return <>{children}</>
}
