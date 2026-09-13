'use client'

import { AnnouncementCard } from '@/components/announcements/AnnouncementCard'
import { ExamCountdown } from '@/components/exams/ExamCountdown'
import { StaggerList } from '@/components/animations/StaggerList'
import { Megaphone, PartyPopper, Loader2 } from 'lucide-react'
import { useFetchAPI } from '@/lib/fetcher'

function AnnouncementsList() {
  const { data: announcements, isLoading } = useFetchAPI<any>('/api/v1/announcements?limit=5')

  if (isLoading && !announcements) {
    return <AnnouncementsSkeleton />
  }
  const items = Array.isArray(announcements) ? announcements : announcements?.data || []

  if (items.length === 0) {
    return (
      <div className="p-8 md:p-12 rounded-2xl text-center flex flex-col items-center" style={{ background: 'var(--empty-card-bg)', border: '1px dashed var(--empty-card-border)' }}>
        <div className="w-14 h-14 rounded-full flex items-center justify-center mb-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Megaphone className="w-7 h-7" style={{ color: 'rgba(100,116,139,0.6)' }} />
        </div>
        <p className="font-semibold text-lg" style={{ color: 'var(--text-primary)' }}>No recent announcements</p>
      </div>
    )
  }

  return (
    <StaggerList className="grid gap-4">
      {items.map((a: any) => (
        <div key={a.id} className="gsap-stagger-item">
          <AnnouncementCard announcement={a} />
        </div>
      ))}
    </StaggerList>
  )
}

function ExamsList() {
  const { data: exams, isLoading } = useFetchAPI<any>('/api/v1/exams?limit=3')

  if (isLoading && !exams) {
    return <ExamsSkeleton />
  }
  const items = Array.isArray(exams) ? exams : exams?.data || []

  if (items.length === 0) {
    return (
      <div className="p-8 rounded-2xl text-center relative overflow-hidden" style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.12)' }}>
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, rgba(52,211,153,0.3), rgba(20,184,166,0.3))', border: '1px solid rgba(52,211,153,0.2)' }}>
          <PartyPopper className="w-7 h-7" style={{ color: '#34d399' }} />
        </div>
        <p className="font-bold text-lg mb-1 text-slate-900 dark:text-slate-100">No exams soon!</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {items.map((e: any) => <ExamCountdown key={e.id} exam={e} />)}
    </div>
  )
}

function AnnouncementsSkeleton() {
  return (
    <div className="grid gap-4 w-full">
      {[1, 2].map(i => (
        <div key={i} className="p-5 rounded-2xl animate-pulse" style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="flex gap-3">
            <div className="w-10 h-10 rounded-full bg-white/5 flex-shrink-0" />
            <div className="flex-1 space-y-3 py-1">
              <div className="h-4 bg-white/10 rounded-md w-3/4" />
              <div className="h-3 bg-white/5 rounded-md w-1/2" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function ExamsSkeleton() {
  return (
    <div className="space-y-4 w-full">
      <div className="p-5 rounded-2xl animate-pulse" style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.05)' }}>
         <div className="flex justify-between items-center mb-4">
            <div className="h-5 bg-white/10 rounded-md w-1/3" />
            <div className="h-4 bg-white/5 rounded-md w-16" />
         </div>
         <div className="h-10 bg-white/5 rounded-xl w-full" />
      </div>
    </div>
  )
}

export { AnnouncementsList, ExamsList }
