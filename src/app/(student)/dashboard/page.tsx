export const dynamic = 'force-dynamic';
import React from 'react'
import { auth } from '@/lib/auth'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Dashboard',
}
import Link from 'next/link'
import { fetchRoutineDataInternal } from '@/lib/routine-queries'
import { RoutineWidget } from '@/components/routine/RoutineWidget'
import { RevealOnScroll } from '@/components/animations/GSAPAnimations'
import { Hand, Megaphone, Sparkles, Clock, AlertTriangle } from 'lucide-react'
import { AnnouncementsList, ExamsList } from '@/components/dashboard/DashboardData'

function getRoutineTodayDateStr() {
  const now = new Date()
  const day = now.getDay() // 0=Sun, 6=Sat
  const targetDate = new Date(now)
  if (day === 0) targetDate.setDate(targetDate.getDate() + 1)
  else if (day === 6) targetDate.setDate(targetDate.getDate() + 2)
  return `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`
}

export default async function DashboardPage() {
  const session = await auth() as any
  const userRole = session?.user?.role || 'student'
  const roleDisplay = userRole === 'super_admin' ? 'Super Admin' : userRole === 'admin' ? 'Class Representative' : 'Student'

  const today = getRoutineTodayDateStr()
  const routineData = await fetchRoutineDataInternal(session?.user?.studentId, today, undefined).catch((err) => {
    console.error('[Dashboard SSR] Failed to fetch routine:', err)
    return undefined
  })

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 md:space-y-10 pb-6 md:pb-20 mt-2 md:mt-4 relative min-w-0">

      {/* Hero Section */}
      <div
        className="relative rounded-2xl md:rounded-3xl p-6 md:p-12 flex flex-col md:flex-row items-center justify-between gap-5 md:gap-8 overflow-hidden"
        style={{
          background: 'var(--card-bg)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid var(--card-border)',
        }}
      >
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 30% 50%, rgba(99,102,241,0.07) 0%, transparent 60%)' }} />
        
        <div className="flex flex-col md:flex-row items-center gap-6 relative z-10 text-center md:text-left">
          <div
            className="w-14 h-14 md:w-20 md:h-20 rounded-2xl flex items-center justify-center text-white flex-shrink-0 transition-all duration-500 cursor-pointer hover:scale-110"
            style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.4), rgba(34,211,238,0.3))', border: '1px solid rgba(34,211,238,0.2)', boxShadow: '0 0 30px rgba(34,211,238,0.1)' }}
          >
            <Hand className="w-7 h-7 md:w-10 md:h-10 text-white animate-wave origin-bottom-right" />
          </div>
          <div>
            <div className="flex items-center justify-center md:justify-start gap-2 mb-3">
              <span
                className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
                style={{ background: 'rgba(34,211,238,0.08)', border: '1px solid rgba(34,211,238,0.2)', color: '#22d3ee', fontFamily: 'var(--font-jetbrains-mono, monospace)' }}
              >
                <Sparkles className="w-3 h-3" />
                {roleDisplay}
              </span>
              <span
                className="text-[11px] font-medium px-3 py-1 rounded-full"
                style={{ color: 'var(--badge-neutral-text)', background: 'var(--badge-neutral-bg)', border: '1px solid var(--badge-neutral-border)', fontFamily: 'var(--font-jetbrains-mono, monospace)' }}
              >
                Class Portal
              </span>
            </div>
            <h1 className="text-2xl md:text-5xl font-bold tracking-tight mb-1 md:mb-2" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-sora, sans-serif)' }}>
              Good {getTimeOfDay()},{' '}
              <span style={{ background: 'linear-gradient(135deg, #818cf8, #22d3ee)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                {session?.user?.name?.split(' ')?.[0] || 'Student'}
              </span>
            </h1>
            <p className="text-sm md:text-base font-medium" style={{ color: 'var(--text-secondary)' }}>
              Ready to conquer your academic goals today?
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-8 relative z-10 pt-2 md:pt-4">
        
        {/* Main Content Area */}
        <RevealOnScroll from="bottom" distance={30} className="lg:col-span-7 xl:col-span-8 space-y-8 min-w-0">
          
          <div className="gsap-reveal-item flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-3 text-slate-900 dark:text-white" style={{ fontFamily: 'var(--font-sora, sans-serif)' }}>
              <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.2)', color: '#f59e0b' }}>
                <Megaphone className="w-4.5 h-4.5" style={{ width: '1.1rem', height: '1.1rem' }} />
              </span>
              Latest Announcements
            </h2>
            <Link href="/announcements" className="dash-see-all text-sm font-medium transition-all duration-200 cursor-pointer px-4 py-2 rounded-lg" style={{ color: '#22d3ee', border: '1px solid rgba(34,211,238,0.15)' }}>
              See All
            </Link>
          </div>
          
          <div className="gsap-reveal-item grid gap-4">
            <AnnouncementsList />
          </div>
        </RevealOnScroll>

        {/* Sidebar Area */}
        <RevealOnScroll from="bottom" distance={30} stagger={0.15} className="lg:col-span-5 xl:col-span-4 space-y-8 min-w-0">
          
          <div className="gsap-reveal-item rounded-2xl overflow-hidden" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
            <RoutineWidget fallbackData={routineData || undefined} />
          </div>
          
          <div className="gsap-reveal-item space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-3 text-slate-900 dark:text-white" style={{ fontFamily: 'var(--font-sora, sans-serif)' }}>
              <span className="w-9 h-9 rounded-xl flex items-center justify-center relative" style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171' }}>
                <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#f87171' }} />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5" style={{ background: '#ef4444', border: '2px solid var(--card-border)' }} />
                </span>
                <Clock className="w-4.5 h-4.5" style={{ width: '1.1rem', height: '1.1rem' }} />
              </span>
              Upcoming Exams
            </h2>
            
            <ExamsList />
          </div>
        </RevealOnScroll>
      </div>
    </div>
  )
}

function getTimeOfDay() {
  try {
    const h = parseInt(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Dhaka', hour: 'numeric', hour12: false }).format(new Date()))
    if (h < 12) return 'morning'
    if (h < 17) return 'afternoon'
    return 'evening'
  } catch (err) {
    return 'day'
  }
}

