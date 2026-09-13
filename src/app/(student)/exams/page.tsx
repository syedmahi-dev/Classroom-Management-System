'use client'

import { useEffect, useState } from 'react'
import { useFetchAPI } from '@/lib/fetcher'
import { Calendar, Clock, AlertTriangle, CheckCircle, Search, Loader2, AlertCircle, Link as LinkIcon, FileText, MapPin, BookOpen, ChevronDown, ChevronUp, Archive } from 'lucide-react'
import { format, differenceInDays } from 'date-fns'

const ExamsSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10 animate-pulse">
    {[...Array(6)].map((_, i) => (
      <div key={i} className="glass rounded-[2rem] p-6 flex flex-col h-[280px]">
        <div className="flex items-center gap-2 mb-4">
          <div className="h-6 w-16 bg-slate-200/50 dark:bg-slate-800/50 rounded-xl" />
          <div className="h-6 w-24 bg-slate-200/50 dark:bg-slate-800/50 rounded-xl" />
        </div>
        <div className="h-6 w-3/4 bg-slate-200/50 dark:bg-slate-800/50 rounded-md mb-2" />
        <div className="h-6 w-1/2 bg-slate-200/50 dark:bg-slate-800/50 rounded-md mb-4" />
        <div className="mt-auto space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800/50">
          <div className="h-4 w-2/3 bg-slate-200/50 dark:bg-slate-800/50 rounded-sm" />
          <div className="h-4 w-1/2 bg-slate-200/50 dark:bg-slate-800/50 rounded-sm" />
          <div className="h-4 w-3/4 bg-slate-200/50 dark:bg-slate-800/50 rounded-sm" />
        </div>
      </div>
    ))}
  </div>
)

function CardCountdown({ targetDate }: { targetDate: string | Date }) {
  const [timeLeft, setTimeLeft] = useState<{ days: number, hours: number, minutes: number, seconds: number } | null>(null);

  useEffect(() => {
    const updateTimer = () => {
      const target = new Date(targetDate).getTime();
      const now = new Date().getTime();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft(null);
        return false;
      }

      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((diff % (1000 * 60)) / 1000),
      });
      return true;
    };

    if (updateTimer()) {
      const interval = setInterval(() => {
        if (!updateTimer()) clearInterval(interval);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [targetDate]);

  if (!timeLeft) return null;

  return (
    <div className="flex items-center gap-2 mt-1 mb-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800/50 rounded-xl w-fit border border-slate-200 dark:border-slate-700/50 shadow-inner">
      <Clock className="w-3.5 h-3.5 text-slate-400" />
      <span className="text-xs font-bold font-mono text-slate-600 dark:text-slate-300">
        {timeLeft.days > 0 && <span className="text-rose-500 dark:text-rose-400">{timeLeft.days}d </span>}
        {timeLeft.hours.toString().padStart(2, '0')}h :{' '}
        {timeLeft.minutes.toString().padStart(2, '0')}m :{' '}
        {timeLeft.seconds.toString().padStart(2, '0')}s
      </span>
    </div>
  );
}

export default function ExamsPage() {
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState<'ALL' | 'EXAM' | 'ASSIGNMENT'>('ALL')
  const [timeLeft, setTimeLeft] = useState<{days: number, hours: number, minutes: number, seconds: number} | null>(null)
  const [showArchive, setShowArchive] = useState(false)

  // ── SWR: auto-fetches when page or filter changes ──
  const swrParams = new URLSearchParams({ page: page.toString(), limit: '10', upcoming: 'true' })
  if (filter !== 'ALL') swrParams.set('type', filter)
  const { data: result, isLoading: loading, error: swrError, mutate } = useFetchAPI<{
    success: boolean; data: any[]; meta: { totalPages: number }
  }>(`/api/v1/exams?${swrParams}`)

  const exams = result?.data || []
  const totalPages = result?.meta?.totalPages || 1
  const error = swrError ? (swrError.message || 'Failed') : null

  // Fetch archive separately (up to 20 past items)
  const archiveParams = new URLSearchParams({ page: '1', limit: '20', upcoming: 'false' })
  if (filter !== 'ALL') archiveParams.set('type', filter)
  const { data: archiveResult } = useFetchAPI<{
    success: boolean; data: any[]
  }>(showArchive ? `/api/v1/exams?${archiveParams}` : null)

  const toggleSubmission = async (examId: string, currentStatus: boolean) => {
    // optimistic update via SWR mutate
    const optimisticData = result ? {
      ...result,
      data: result.data.map((e: any) =>
        e.id === examId ? { ...e, submissions: [{ isSubmitted: !currentStatus }] } : e
      ),
    } : undefined
    mutate(optimisticData, false)
    try {
      const res = await fetch(`/api/v1/exams/${examId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isSubmitted: !currentStatus })
      })
      if (!res.ok) throw new Error('Failed to update submission')
    } catch (err) {
      // revert on error
      mutate()
    }
  }

  const unsubmittedUpcomingIds = exams
    .filter((e: any) => {
      const isUpcoming = new Date(e.examDate) > new Date();
      const isSubmitted = e.submissions?.[0]?.isSubmitted || false;
      return isUpcoming && !isSubmitted;
    })
    .map((e: any) => e.id)
  
  const nearestExam = exams.find((e: any) => unsubmittedUpcomingIds.includes(e.id))

  useEffect(() => {
    if (!nearestExam) return;
    
    // Initial run to avoid flash
    const updateTimer = () => {
      const target = new Date(nearestExam.examDate).getTime();
      const now = new Date().getTime();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return false;
      }

      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((diff % (1000 * 60)) / 1000),
      });
      return true;
    };

    updateTimer();
    const interval = setInterval(() => {
      const shouldContinue = updateTimer();
      if (!shouldContinue) clearInterval(interval);
    }, 1000);

    return () => clearInterval(interval);
  }, [nearestExam]);

  const renderExamCard = (exam: any) => {
    const isUpcoming = new Date(exam.examDate) > new Date()
    const daysLeft = differenceInDays(new Date(exam.examDate), new Date())
    const isNear = isUpcoming && daysLeft <= 3
    const isAssignment = exam.type === 'ASSIGNMENT'
    const isSubmitted = exam.submissions?.[0]?.isSubmitted || false

    return (
      <div key={exam.id} className={`glass rounded-[2rem] p-6 hover:-translate-y-1 transition-all duration-300 group hover:shadow-xl hover:shadow-rose-900/5 dark:hover:shadow-rose-900/20 relative overflow-hidden flex flex-col ${isSubmitted ? 'opacity-80' : ''}`}>
         {isNear && !isSubmitted && <div className="absolute top-0 right-0 w-16 h-16 bg-rose-500 transform rotate-45 translate-x-8 -translate-y-8" />}
         {isNear && !isSubmitted && <AlertTriangle className="absolute top-2 right-2 w-4 h-4 text-white z-10" />}
         {isSubmitted && <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500 transform rotate-45 translate-x-8 -translate-y-8" />}
         {isSubmitted && <CheckCircle className="absolute top-2 right-2 w-4 h-4 text-white z-10" />}
         
         <div className="flex items-center gap-2 mb-4">
            <span className="px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {exam.course?.code}
            </span>
            <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest border ${
              isUpcoming 
                ? isNear && !isSubmitted ? 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/50' : 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50'
                : 'bg-slate-50 dark:bg-slate-800/50 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700'
            }`}>
              {exam.type}
            </span>
         </div>
         
         <h3 className="font-bold text-xl text-slate-800 dark:text-slate-100 mb-2 leading-tight">{exam.title}</h3>
         
         {isUpcoming && !isSubmitted && (
           <CardCountdown targetDate={exam.examDate} />
         )}
         
         <div className="space-y-3 mt-auto pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-400">
              <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500" />
              {format(new Date(exam.examDate), 'MMMM d, yyyy')} {isAssignment ? '(Deadline)' : ''}
            </div>
            {!isAssignment && (
              <div className="space-y-2">
                {exam.duration && (
                  <div className="flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-400">
                    <Clock className="w-4 h-4 text-slate-400 dark:text-slate-500 flex-shrink-0" />
                    {exam.duration} mins{exam.description ? ` • ${exam.description}` : ''}
                  </div>
                )}
                {exam.room && (
                  <div className="flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-400">
                    <MapPin className="w-4 h-4 text-slate-400 dark:text-slate-500 flex-shrink-0" />
                    {exam.room}
                  </div>
                )}
                {exam.syllabus && (
                  <div className="flex items-start gap-3 text-sm font-medium text-slate-600 dark:text-slate-400">
                    <BookOpen className="w-4 h-4 mt-0.5 text-slate-400 dark:text-slate-500 flex-shrink-0" />
                    <span>{exam.syllabus}</span>
                  </div>
                )}
              </div>
            )}
            
            {isAssignment && (
              <div className="space-y-2 mt-2">
                {exam.submissionMethod && (
                  <div className="flex items-start gap-3 text-sm font-medium text-slate-600 dark:text-slate-400">
                    <FileText className="w-4 h-4 mt-0.5 text-slate-400 dark:text-slate-500 flex-shrink-0" />
                    <span>Method: {exam.submissionMethod}</span>
                  </div>
                )}
                {exam.submissionLink && (
                  <div className="flex items-start gap-3 text-sm font-medium text-slate-600 dark:text-slate-400">
                    <LinkIcon className="w-4 h-4 mt-0.5 text-blue-400 flex-shrink-0" />
                    <a href={exam.submissionLink} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline break-all">
                      Submission Link
                    </a>
                  </div>
                )}
                {exam.instructions && (
                  <div className="text-sm text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl">
                    {exam.instructions}
                  </div>
                )}
                
                <button
                  onClick={() => toggleSubmission(exam.id, isSubmitted)}
                  className={`w-full mt-4 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    isSubmitted 
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-200 dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800' 
                      : 'bg-slate-800 text-white hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600'
                  }`}
                >
                  {isSubmitted ? (
                    <>
                      <CheckCircle className="w-4 h-4" /> Submitted
                    </>
                  ) : (
                    'Mark as Submitted'
                  )}
                </button>
              </div>
            )}
         </div>
      </div>
    )
  }

  const now = new Date();
  
  // Push recently finished (but not yet archived) items to the bottom of the current list
  const upcomingCurrent = exams.filter(e => new Date(e.examDate) >= now);
  const finishedCurrent = exams.filter(e => new Date(e.examDate) < now);
  
  const currentExams = [...upcomingCurrent, ...finishedCurrent];
  const archivedExams = archiveResult?.data || [];

  return (
    <div className="w-full max-w-6xl mx-auto space-y-4 md:space-y-8 lg:space-y-10 pb-6 md:pb-20 min-w-0">
      {/* Hero Section */}
      <div className="relative group overflow-hidden rounded-2xl md:rounded-[2.5rem]">
        <div className="absolute inset-0 bg-gradient-to-r from-rose-600 to-orange-600 blur-3xl opacity-20 group-hover:opacity-30 transition-opacity" />
        <div className="relative glass p-5 md:p-14 flex flex-col md:flex-row items-center justify-between gap-5 md:gap-8 z-10">
          <div className="text-center md:text-left space-y-2 md:space-y-3 flex-1">
             <div className="w-12 h-12 md:w-16 md:h-16 rounded-2xl md:rounded-3xl bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center text-white shadow-xl shadow-rose-500/40 transform rotate-3 flex-shrink-0 mx-auto md:mx-0 mb-2 md:mb-6">
                <AlertTriangle className="w-6 h-6 md:w-8 md:h-8" />
             </div>
             <h1 className="text-2xl md:text-5xl font-black text-slate-800 dark:text-slate-100 tracking-tight">Exams & Assignments</h1>
             <p className="text-slate-500 dark:text-slate-400 font-medium text-sm md:text-lg leading-relaxed">
               {nearestExam ? `Next assessment is ${nearestExam.title} for ${nearestExam.course?.code}` : 'No upcoming assessments scheduled right now. Relax!'}
             </p>
          </div>

          {nearestExam && (
            <div className="glass p-5 md:p-8 rounded-2xl md:rounded-[2rem] bg-white/60 dark:bg-slate-800/60 border border-white dark:border-slate-700/50 flex flex-col items-center flex-shrink-0 shadow-lg shadow-rose-900/5 dark:shadow-rose-900/20">
              <div className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">Countdown</div>
              <div className="flex items-baseline gap-1 md:gap-2 text-center text-transparent bg-clip-text bg-gradient-to-br from-rose-600 to-orange-600">
                {timeLeft ? (
                  <>
                    {timeLeft.days > 0 && (
                      <>
                        <div className="flex flex-col items-center">
                          <span className="text-3xl md:text-5xl font-black tabular-nums">{timeLeft.days}</span>
                          <span className="text-[10px] md:text-xs font-bold text-slate-600 dark:text-slate-400">Days</span>
                        </div>
                        <span className="text-2xl md:text-3xl font-black opacity-30 pb-4">:</span>
                      </>
                    )}
                    <div className="flex flex-col items-center">
                      <span className="text-3xl md:text-5xl font-black tabular-nums">{timeLeft.hours.toString().padStart(2, '0')}</span>
                      <span className="text-[10px] md:text-xs font-bold text-slate-600 dark:text-slate-400">Hrs</span>
                    </div>
                    <span className="text-2xl md:text-3xl font-black opacity-30 pb-4">:</span>
                    <div className="flex flex-col items-center">
                      <span className="text-3xl md:text-5xl font-black tabular-nums">{timeLeft.minutes.toString().padStart(2, '0')}</span>
                      <span className="text-[10px] md:text-xs font-bold text-slate-600 dark:text-slate-400">Min</span>
                    </div>
                    <span className="text-2xl md:text-3xl font-black opacity-30 pb-4">:</span>
                    <div className="flex flex-col items-center w-[45px] md:w-[65px]">
                      <span className="text-3xl md:text-5xl font-black tabular-nums">{timeLeft.seconds.toString().padStart(2, '0')}</span>
                      <span className="text-[10px] md:text-xs font-bold text-slate-600 dark:text-slate-400">Sec</span>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="text-4xl md:text-5xl font-black tabular-nums">
                      {Math.max(0, differenceInDays(new Date(nearestExam.examDate), new Date()))}
                    </div>
                    <div className="text-[10px] md:text-xs font-bold text-slate-600 dark:text-slate-400 mt-1">Days</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="overflow-x-auto scrollbar-hide scroll-touch">
      <div className="flex items-center gap-2 glass p-2 rounded-2xl w-fit">
        {([
          { key: 'ALL', label: 'All' },
          { key: 'EXAM', label: 'Exams' },
          { key: 'ASSIGNMENT', label: 'Assignments' },
        ] as const).map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setFilter(tab.key); setPage(1) }}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              filter === tab.key
                ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-lg shadow-rose-500/25'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      </div>

      {loading && <ExamsSkeleton />}

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-[2rem] text-red-700 dark:text-red-400 font-medium text-center">
          Failed to load exams: {error}
        </div>
      )}

      {/* List */}
      {!loading && !error && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10">
            {currentExams.map(renderExamCard)}
          </div>

          {archivedExams.length > 0 && (
            <div className="mt-12 space-y-4">
              <button
                onClick={() => setShowArchive(!showArchive)}
                className="w-full flex items-center justify-between glass p-4 rounded-2xl md:rounded-[2rem] hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center group-hover:bg-slate-200 dark:group-hover:bg-slate-700 transition-colors">
                    <Archive className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                  </div>
                  <div className="text-left">
                    <h3 className="font-bold text-lg leading-tight">Archive</h3>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{archivedExams.length} past assessments</p>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 group-hover:bg-slate-200 dark:group-hover:bg-slate-700 transition-colors">
                  {showArchive ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </button>

              {showArchive && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10 mt-6 animate-in fade-in slide-in-from-top-4 duration-300">
                  {archivedExams.map(renderExamCard)}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {totalPages > 1 && (
        <div className="flex justify-between items-center glass p-4 rounded-[2rem] mt-8 shadow-sm">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-4 md:px-6 py-2.5 md:py-3 bg-white dark:bg-slate-800 font-bold rounded-xl shadow-sm text-slate-600 dark:text-slate-300 disabled:opacity-50 cursor-pointer">Prev</button>
          <span className="font-bold text-slate-500 dark:text-slate-400 text-sm md:text-base">Page {page} of {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-4 md:px-6 py-2.5 md:py-3 bg-white dark:bg-slate-800 font-bold rounded-xl shadow-sm text-slate-600 dark:text-slate-300 disabled:opacity-50 cursor-pointer">Next</button>
        </div>
      )}
    </div>
  )
}
