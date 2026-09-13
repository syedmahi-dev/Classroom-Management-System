'use client'

import { useMemo, useState } from 'react'
import { useFetchAPI } from '@/lib/fetcher'
import { Calendar, Clock, Loader2, MapPin, Sparkles, AlertTriangle, Plus as PlusIcon, RefreshCw, FlaskConical, Users2, SkipForward } from 'lucide-react'
import { WeekTypeIndicator } from '@/components/routine/WeekTypeIndicator'

const RoutineSkeleton = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 md:gap-6 animate-pulse">
    {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'].map((day) => (
      <div key={day} className="glass rounded-2xl md:rounded-[2rem] overflow-hidden flex flex-col bg-slate-200/50 dark:bg-slate-800/50">
        <div className="p-4 bg-slate-300/50 dark:bg-slate-700/50 h-[52px]" />
        <div className="p-4 space-y-4">
          <div className="h-[120px] bg-slate-300/30 dark:bg-slate-700/30 rounded-2xl" />
          <div className="h-[120px] bg-slate-300/30 dark:bg-slate-700/30 rounded-2xl" />
        </div>
      </div>
    ))}
  </div>
)

type RoutineEntry = {
  id: string
  courseCode: string
  courseName: string | null
  dayOfWeek: string
  startTime: string
  endTime: string
  room: string
  teacher: string | null
  targetGroup: string
  isLab: boolean
  status: 'NORMAL' | 'CANCELLED' | 'ROOM_CHANGED' | 'TIME_CHANGED' | 'MAKEUP'
  reason?: string | null
  originalRoom?: string
  originalStartTime?: string
  originalEndTime?: string
}

const statusConfig = {
  NORMAL: { badge: '', bgClass: '' },
  CANCELLED: { badge: 'Cancelled', bgClass: 'opacity-50 line-through-container' },
  ROOM_CHANGED: { badge: 'Room Changed', bgClass: 'ring-2 ring-amber-400/50' },
  TIME_CHANGED: { badge: 'Time Changed', bgClass: 'ring-2 ring-cyan-400/50' },
  MAKEUP: { badge: 'Makeup', bgClass: 'ring-2 ring-emerald-400/50' },
}

const statusBadgeStyle: Record<string, string> = {
  CANCELLED: 'bg-red-500 text-white',
  ROOM_CHANGED: 'bg-amber-500 text-white',
  TIME_CHANGED: 'bg-cyan-500 text-white',
  MAKEUP: 'bg-emerald-500 text-white',
}

const groupLabel: Record<string, string> = {
  ODD: 'Group 2 (Odd)',
  EVEN: 'Group 1 (Even)',
}

function getRoutineDates() {
  const now = new Date()
  const day = now.getDay() // 0=Sun, 6=Sat
  const showingUpcoming = day === 0 || day === 6
  const targetDate = new Date(now)
  if (day === 0) targetDate.setDate(targetDate.getDate() + 1)
  else if (day === 6) targetDate.setDate(targetDate.getDate() + 2)
  const formatted = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`
  return { today: formatted, isUpcoming: showingUpcoming }
}
 
 export default function RoutinePage() {
   const { today: target, isUpcoming: isUpcomingWeek } = getRoutineDates()
 
   // ── SWR: auto-fetches routine for the computed target week ──
   const { data: result, isLoading: loading, error: swrError } = useFetchAPI<{
     success: boolean
     data: RoutineEntry[]
     meta: { studentGroup: string | null; weekType: 'A' | 'B' | null; workingWeekNumber: number | null; isSkippedWeek: boolean }
   }>(`/api/v1/routine?week=${target}`)

  const routines = result?.data || []
  const studentGroup = result?.meta?.studentGroup || null
  const weekType = result?.meta?.weekType || null
  const workingWeekNumber = result?.meta?.workingWeekNumber ?? null
  const isSkippedWeek = result?.meta?.isSkippedWeek || false
  const error = swrError ? (swrError.message || 'Network error') : null

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  const currentDay = new Date().toLocaleDateString('en-US', { weekday: 'long' })

  return (
    <div className="w-full max-w-6xl mx-auto space-y-4 md:space-y-8 lg:space-y-10 pb-6 md:pb-20 min-w-0">
      {/* Header */}
      <div className="relative group overflow-hidden rounded-2xl md:rounded-[2.5rem]">
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-600 to-teal-500 blur-3xl opacity-20 group-hover:opacity-30 transition-opacity" />
        <div className="relative glass p-5 md:p-14 flex flex-col items-center justify-center text-center z-10">
          <div className="w-12 h-12 md:w-16 md:h-16 rounded-2xl md:rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white shadow-xl shadow-emerald-500/40 mb-3 md:mb-6 group-hover:scale-110 transition-transform duration-500">
             <Calendar className="w-6 h-6 md:w-8 md:h-8" />
          </div>
          <h1 className="text-2xl md:text-5xl font-black text-slate-800 dark:text-slate-100 tracking-tight">Class Routine</h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium text-sm md:text-lg mt-2 md:mt-3 max-w-xl">
            Your personalized weekly schedule with live updates.
          </p>

          {/* Upcoming Week Banner */}
          {isUpcomingWeek && (
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl border border-emerald-200 dark:border-emerald-800/50">
              <Calendar className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                Showing upcoming week&apos;s schedule
              </span>
            </div>
          )}

          {/* Lab Group & Week Type Indicators */}
          {(studentGroup || weekType) && (
            <div className="mt-4 flex items-center gap-2 flex-wrap justify-center">
              {studentGroup && (
                <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-bold border shadow-sm ${
                  studentGroup === 'ODD'
                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/50'
                    : 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800/50'
                }`}>
                  <Users2 className="w-4 h-4" />
                  {groupLabel[studentGroup] || studentGroup}
                </span>
              )}
              <WeekTypeIndicator
                weekType={weekType}
                workingWeekNumber={workingWeekNumber}
                isSkipped={isSkippedWeek}
                studentGroup={studentGroup}
              />
            </div>
          )}

          {/* Skipped week banner */}
          {isSkippedWeek && (
            <div className="mt-4 flex items-center gap-2 px-4 py-3 bg-amber-50 dark:bg-amber-900/20 rounded-2xl border border-amber-200 dark:border-amber-800/50">
              <SkipForward className="w-5 h-5 text-amber-500" />
              <span className="text-sm font-bold text-amber-700 dark:text-amber-400">
                This week has been marked as skipped (vacation/closure). The schedule shown is based on the last active week type.
              </span>
            </div>
          )}
        </div>
      </div>

      {loading && <RoutineSkeleton />}

      {error && <div className="text-center p-6 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-[2rem] font-bold">{error}</div>}

      {!loading && !error && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 md:gap-6">
          {days.map(dayLabel => {
            const dayClasses = routines.filter((r) => r.dayOfWeek === dayLabel)
            const isToday = currentDay === dayLabel

            return (
              <div key={dayLabel} className={`glass rounded-2xl md:rounded-[2rem] overflow-hidden flex flex-col ${isToday ? 'ring-2 ring-emerald-500 shadow-xl shadow-emerald-900/10 dark:shadow-emerald-900/40 lg:scale-105 z-10' : ''}`}>
                <div className={`p-4 text-center font-black uppercase text-sm tracking-widest ${isToday ? 'bg-emerald-500 text-white' : 'bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-700/50 text-slate-600 dark:text-slate-300'}`}>
                  {dayLabel} {isToday && <Sparkles className="inline w-4 h-4 ml-1 mb-1" />}
                </div>
                <div className="p-4 space-y-4 flex-1">
                  {dayClasses.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-slate-400 dark:text-slate-500 font-bold text-sm py-10">No Classes</div>
                  ) : (
                    dayClasses.map((cls, i) => {
                      const config = statusConfig[cls.status] || statusConfig.NORMAL
                      return (
                        <div key={i} className={`bg-white/60 dark:bg-slate-800/60 rounded-2xl p-4 border border-white dark:border-slate-700/50 hover:shadow-md transition-all group relative overflow-hidden ${config.bgClass}`}>
                          {/* Status left accent bar */}
                          {cls.status === 'CANCELLED' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-red-500" />}
                          {cls.status === 'MAKEUP' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500" />}
                          {cls.status === 'ROOM_CHANGED' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500" />}
                          {cls.status === 'TIME_CHANGED' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-cyan-500" />}
                          {cls.status === 'NORMAL' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity" />}

                          {/* Status Badge */}
                          {cls.status !== 'NORMAL' && (
                            <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider mb-2 ${statusBadgeStyle[cls.status] || ''}`}>
                              {config.badge}
                            </span>
                          )}

                          <h4 className={`font-black text-slate-800 dark:text-slate-100 text-lg mb-1 leading-tight ${cls.status === 'CANCELLED' ? 'line-through text-slate-400 dark:text-slate-500' : ''}`}>
                            {cls.courseCode}
                          </h4>
                          {cls.courseName && (
                            <p className={`text-xs text-slate-500 dark:text-slate-400 mb-2 ${cls.status === 'CANCELLED' ? 'line-through' : ''}`}>
                              {cls.courseName}
                            </p>
                          )}

                          <div className="space-y-1.5 mt-3">
                            <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                              <Clock className="w-3.5 h-3.5 text-emerald-500" />
                              {cls.status === 'TIME_CHANGED' && cls.originalStartTime ? (
                                <span>
                                  <span className="line-through text-slate-400 mr-1">{cls.originalStartTime}–{cls.originalEndTime}</span>
                                  <span className="text-cyan-600 dark:text-cyan-400">{cls.startTime}–{cls.endTime}</span>
                                </span>
                              ) : (
                                <span>{cls.startTime} – {cls.endTime}</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                              <MapPin className="w-3.5 h-3.5 text-amber-500" />
                              {cls.status === 'ROOM_CHANGED' && cls.originalRoom ? (
                                <span>
                                  <span className="line-through text-slate-400 mr-1">{cls.originalRoom}</span>
                                  <span className="text-amber-600 dark:text-amber-400">{cls.room}</span>
                                </span>
                              ) : (
                                <span>{cls.room}</span>
                              )}
                            </div>
                            {cls.isLab && (
                              <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                <FlaskConical className="w-3.5 h-3.5" /> Lab
                              </div>
                            )}
                          </div>

                          {/* Reason tooltip */}
                          {cls.reason && (
                            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 rounded-lg px-2.5 py-1.5 border border-slate-200/50 dark:border-slate-600/30">
                              {cls.reason}
                            </p>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
