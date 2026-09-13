"use client"

import { useState } from "react"
import { Sidebar } from "./Sidebar"
import { TopBar } from "./TopBar"
import { MobileBottomNav } from "./MobileBottomNav"
import { BlackHoleCanvas } from "@/components/animations/BlackHoleCanvas"
import PushNotificationManager from "@/components/PushNotificationManager"

export function DashboardShell({ 
  children, 
  role, 
  user, 
  unreadCount = 0 
}: { 
  children: React.ReactNode
  role: string
  user: any
  unreadCount?: number
}) {
  const [mobileOpen, setMobileOpen] = useState(false)


  return (
    <div className="flex h-[100dvh] overflow-hidden relative bg-slate-100 dark:bg-[#000008] text-slate-900 dark:text-slate-100">
      {/* ── Animated black hole background — dark mode only ── */}
      <div className="hidden dark:block">
        <BlackHoleCanvas opacity={0.4} />
      </div>

      <Sidebar role={role} mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
      <div className="flex flex-col flex-1 overflow-hidden relative min-w-0" style={{ zIndex: 1 }}>
        <TopBar user={user} unreadCount={unreadCount} onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-4 md:px-8 lg:px-10 2xl:px-12 pt-2 md:pt-8 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-8 z-10 relative scroll-touch">
          <PushNotificationManager />
          <div className="animate-fade-in pb-1">{children}</div>
        </main>
      </div>
      <MobileBottomNav role={role} />
    </div>
  )
}
