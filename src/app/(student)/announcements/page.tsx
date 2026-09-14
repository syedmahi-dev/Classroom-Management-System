'use client'

import { useEffect, useState, useRef } from 'react'
import { AnnouncementCard } from '@/components/announcements/AnnouncementCard'
import { useFetchAPI } from '@/lib/fetcher'
import { Megaphone, Search, Filter, Loader2, AlertCircle } from 'lucide-react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP)

const AnnouncementsSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 relative z-10 animate-pulse px-4 md:px-6 w-full">
    {[...Array(4)].map((_, i) => (
      <div key={i} className="glass rounded-[2rem] p-6 md:p-8 flex flex-col h-[280px]">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-slate-200/50 dark:bg-slate-800/50 rounded-[1.25rem]" />
          <div className="space-y-2">
            <div className="h-4 w-24 bg-slate-200/50 dark:bg-slate-800/50 rounded-md" />
            <div className="h-3 w-16 bg-slate-200/50 dark:bg-slate-800/50 rounded-md" />
          </div>
        </div>
        <div className="h-6 w-3/4 bg-slate-200/50 dark:bg-slate-800/50 rounded-md mb-3" />
        <div className="space-y-2 mb-4">
          <div className="h-4 w-full bg-slate-200/50 dark:bg-slate-800/50 rounded-sm" />
          <div className="h-4 w-5/6 bg-slate-200/50 dark:bg-slate-800/50 rounded-sm" />
        </div>
        <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800/50 flex justify-between items-center">
          <div className="h-4 w-1/3 bg-slate-200/50 dark:bg-slate-800/50 rounded-sm" />
          <div className="w-8 h-8 bg-slate-200/50 dark:bg-slate-800/50 rounded-full" />
        </div>
      </div>
    ))}
  </div>
)

type AnnouncementType = 'general' | 'exam' | 'file_update' | 'routine_update' | 'urgent' | 'event' | 'course_update'

export default function AnnouncementsPage() {
  const [page, setPage] = useState(1)
  const [selectedType, setSelectedType] = useState<AnnouncementType | 'all'>('all')
  const [search, setSearch] = useState('')
  const gridRef = useRef<HTMLDivElement>(null)

  // ── SWR: auto-fetches when page or selectedType changes ──
  const swrParams = new URLSearchParams({ page: page.toString(), limit: '10' })
  if (selectedType !== 'all') swrParams.set('type', selectedType)
  const { data: result, isLoading: loading, error: swrError } = useFetchAPI<{ success: boolean; data: any[]; meta: { totalPages: number } }>(
    `/api/v1/announcements?${swrParams}`
  )
  const announcements = result?.data || []
  const totalPages = result?.meta?.totalPages || 1
  const error = swrError ? (swrError.message || 'Failed to fetch announcements') : null

  // Animate cards when announcements change
  useEffect(() => {
    if (!loading && announcements.length > 0 && gridRef.current) {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(gridRef.current!.children, {
          opacity: 0,
          y: 20,
          duration: 0.4,
          stagger: 0.06,
          ease: 'power2.out',
        })
      })
      return () => mm.revert()
    }
  }, [loading, announcements])

  const typeOptions: Array<{ value: AnnouncementType | 'all'; label: string; colorClass: string }> = [
    { value: 'all', label: 'All Updates', colorClass: 'hover:text-slate-800' },
    { value: 'exam', label: 'Exams', colorClass: 'hover:text-rose-600' },
    { value: 'file_update', label: 'Files', colorClass: 'hover:text-teal-600' },
    { value: 'routine_update', label: 'Routine', colorClass: 'hover:text-amber-600' },
    { value: 'course_update', label: 'Courses', colorClass: 'hover:text-indigo-600' },
    { value: 'urgent', label: 'Urgent', colorClass: 'hover:text-red-600' },
  ]

  return (
    <div className="w-full max-w-6xl mx-auto space-y-4 md:space-y-8 lg:space-y-10 pb-12 md:pb-20 min-w-0">
      {/* Premium Hero Section */}
      <div className="relative group overflow-hidden rounded-2xl md:rounded-[2.5rem]">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-600 to-indigo-600 blur-3xl opacity-20 group-hover:opacity-30 transition-opacity duration-700" />
        <div className="relative glass p-6 md:px-8 md:py-10 flex flex-col md:flex-row items-center md:items-start gap-4 md:gap-6 z-10">
          <div className="w-14 h-14 md:w-20 md:h-20 rounded-2xl md:rounded-3xl bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center text-white shadow-xl md:shadow-2xl shadow-brand-500/40 transform -rotate-3 hover:rotate-0 transition-transform duration-500 flex-shrink-0">
            <Megaphone className="w-7 h-7 md:w-10 md:h-10" />
          </div>
          <div className="text-center md:text-left space-y-1 md:space-y-3">
             <h1 className="text-2xl md:text-5xl font-black text-slate-800 dark:text-slate-100 tracking-tight">Class Announcements</h1>
             <p className="text-slate-500 dark:text-slate-400 font-medium text-sm md:text-lg max-w-xl leading-relaxed">
               Stay updated with the latest news, exam schedules, and important notices for your class.
             </p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar glassmorphic */}
      <div className="glass p-4 md:px-8 md:py-5 rounded-2xl md:rounded-[2rem] flex flex-col lg:flex-row gap-3 md:gap-4 items-center shadow-lg shadow-brand-900/5 relative z-20">
        <div className="relative flex-1 w-full group">
          <Search className="absolute left-4 md:left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500 group-focus-within:text-brand-500 transition-colors" />
          <input
            type="search"
            aria-label="Search announcements"
            placeholder="Search announcements..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 md:pl-14 pr-4 md:pr-6 py-3 md:py-4 bg-white/50 dark:bg-slate-900/50 border border-white dark:border-slate-800 rounded-xl md:rounded-[1.5rem] shadow-sm focus:bg-white dark:focus:bg-slate-900 focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 outline-none text-slate-700 dark:text-slate-200 text-sm md:text-base font-bold transition-all placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
        </div>
        
        <div className="flex items-center gap-2 overflow-x-auto w-full lg:w-auto pb-1 lg:pb-0 scrollbar-hide scroll-touch">
          {typeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={selectedType === option.value}
              onClick={() => {
                setSelectedType(option.value)
                setPage(1)
              }}
              className={`px-4 md:px-5 py-2.5 md:py-3.5 min-h-[44px] rounded-xl md:rounded-[1.25rem] text-xs md:text-sm font-bold whitespace-nowrap transition-all duration-300 shadow-sm focus-ring ${
                selectedType === option.value
                  ? 'bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 shadow-slate-800/20 dark:shadow-slate-100/20 scale-105'
                  : `bg-white/60 dark:bg-slate-900/60 border border-white dark:border-slate-800 hover:bg-white dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 ${option.colorClass}`
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="relative min-h-[400px]">
        {loading && <div className="absolute inset-0 bg-white/40 dark:bg-slate-900/40 backdrop-blur-sm z-30 rounded-[2rem] pt-6"><AnnouncementsSkeleton /></div>}

        {error && (
          <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 p-6 rounded-[2rem] flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0" />
            <div>
               <h3 className="text-red-800 dark:text-red-400 font-bold mb-1">Failed to load</h3>
               <p className="text-red-600/80 dark:text-red-400/80 text-sm font-medium">{error}</p>
            </div>
          </div>
        )}

        {!loading && announcements.length === 0 && !error && (
          <div className="flex flex-col items-center justify-center py-20 text-center glass rounded-[2rem]">
            <div className="w-20 h-20 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-3xl flex items-center justify-center mb-6 shadow-sm rotate-3">
               <Filter className="w-8 h-8 text-slate-300 dark:text-slate-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-700 dark:text-slate-200 mb-2">No announcements found</h3>
            <p className="text-slate-500 dark:text-slate-400 font-medium">Try adjusting your filters or check back later.</p>
          </div>
        )}

        <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 relative z-10">
          {announcements.map((announcement: any) => (
            <AnnouncementCard key={announcement.id} announcement={announcement} />
          ))}
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between glass p-3 md:p-4 rounded-2xl md:rounded-[2rem] border border-white/60 dark:border-white/10 shadow-sm mt-4 md:mt-8">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="px-4 md:px-6 py-2.5 md:py-3 bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm md:text-base font-bold rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm disabled:opacity-50 disabled:active:scale-100 active:scale-95 transition-all"
          >
            Previous
          </button>
          
          <div className="flex items-center gap-2">
             <span className="text-slate-500 dark:text-slate-400 font-medium text-sm">Page</span>
             <span className="w-10 h-10 flex items-center justify-center bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 font-black rounded-xl shadow-md">{page}</span>
             <span className="text-slate-500 dark:text-slate-400 font-medium text-sm">of {totalPages}</span>
          </div>

          <button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            className="px-4 md:px-6 py-2.5 md:py-3 bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm md:text-base font-bold rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm disabled:opacity-50 disabled:active:scale-100 active:scale-95 transition-all cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}
