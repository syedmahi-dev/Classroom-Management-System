'use client'

import { useEffect, useState, useCallback } from 'react'
import { useFetchAPI } from '@/lib/fetcher'
import {
  FolderOpen, Search, Download, FileText, Loader2,
  Link as LinkIcon, Database, ChevronRight, ArrowLeft,
  BookOpen, ClipboardList, ScrollText, FileCheck, Files,
  GraduationCap, Eye, ExternalLink, Cpu,
} from 'lucide-react'
import { formatBytes } from '@/lib/utils'

type Folder = { id: string; name: string; type: 'course' | 'category'; courseId?: string; courseCode?: string; category?: string; fileCount: number; latestUpload: string | null }
type FileRecord = { id: string; name: string; mimeType: string; sizeBytes: number | bigint | string; category: string; course: { id: string; code: string; name: string } | null; uploadedBy: { id: string; name: string }; createdAt: string }
type SharedDrive = { id: string; name: string; driveUrl: string; courseCode: string | null; subfolders: { id: string; name: string; driveUrl: string }[] }

const CAT_ICONS: Record<string, typeof BookOpen> = { lecture_notes: BookOpen, assignment: ClipboardList, past_paper: ScrollText, syllabus: FileCheck, software: Cpu, other: Files }
const CAT_COLORS: Record<string, { bg: string; text: string; gradient: string }> = {
  lecture_notes: { bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-500 dark:text-blue-400', gradient: 'from-blue-500 to-blue-600' },
  assignment: { bg: 'bg-amber-50 dark:bg-amber-900/20', text: 'text-amber-500 dark:text-amber-400', gradient: 'from-amber-500 to-orange-500' },
  past_paper: { bg: 'bg-purple-50 dark:bg-purple-900/20', text: 'text-purple-500 dark:text-purple-400', gradient: 'from-purple-500 to-violet-600' },
  syllabus: { bg: 'bg-teal-50 dark:bg-teal-900/20', text: 'text-teal-500 dark:text-teal-400', gradient: 'from-teal-500 to-emerald-500' },
  software: { bg: 'bg-violet-50 dark:bg-violet-900/20', text: 'text-violet-500 dark:text-violet-400', gradient: 'from-violet-500 to-fuchsia-600' },
  other: { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-500 dark:text-slate-400', gradient: 'from-slate-400 to-slate-500' },
}

const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

const FoldersSkeleton = () => (
  <div className="space-y-8 animate-pulse">
    <div>
      <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg mb-4" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="glass rounded-[2rem] p-6 w-full">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-[1.25rem] bg-slate-200/50 dark:bg-slate-800/50 flex-shrink-0" />
              <div className="flex-1 min-w-0 space-y-3 mt-1">
                <div className="h-4 w-3/4 bg-slate-200/50 dark:bg-slate-800/50 rounded-md" />
                <div className="flex items-center gap-2">
                  <div className="h-3 w-12 bg-slate-200/50 dark:bg-slate-800/50 rounded-sm" />
                  <div className="h-4 w-16 bg-slate-200/50 dark:bg-slate-800/50 rounded-md" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
)

const FilesSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-pulse">
    {[...Array(8)].map((_, i) => (
      <div key={i} className="glass rounded-[2rem] p-6 flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-[1.5rem] bg-slate-200/50 dark:bg-slate-800/50 mb-4" />
        <div className="h-4 w-3/4 bg-slate-200/50 dark:bg-slate-800/50 rounded-md mb-3" />
        <div className="h-5 w-20 bg-slate-200/50 dark:bg-slate-800/50 rounded-full" />
        <div className="mt-6 w-full pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-2 w-10 bg-slate-200/50 dark:bg-slate-800/50 rounded-sm" />
            <div className="h-2 w-16 bg-slate-200/50 dark:bg-slate-800/50 rounded-sm" />
          </div>
          <div className="w-8 h-8 rounded-xl bg-slate-200/50 dark:bg-slate-800/50" />
        </div>
      </div>
    ))}
  </div>
)

export default function ResourcesPage() {
  const [activeFolder, setActiveFolder] = useState<Folder | null>(null)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  // ── SWR: auto-fetch folders and shared drives (only when no folder selected) ──
  const { data: foldersResult, isLoading: foldersLoading, error: foldersError } = useFetchAPI<{
    success: boolean; data: Folder[]
  }>(activeFolder ? null : '/api/v1/files/folders')

  const { data: drivesResult } = useFetchAPI<{
    success: boolean; data: SharedDrive[]
  }>(activeFolder ? null : '/api/v1/shared-drives')

  const folders = foldersResult?.data || []
  const sharedDrives = drivesResult?.data || []
  const getFilesUrl = () => {
    if (!activeFolder) return null;
    const p = new URLSearchParams({ page: page.toString(), limit: '20', folderType: activeFolder.type })
    if (activeFolder.type === 'course' && activeFolder.courseId) p.set('courseId', activeFolder.courseId)
    else if (activeFolder.type === 'category' && activeFolder.category) p.set('category', activeFolder.category)
    if (search.trim()) p.set('search', search.trim())
    return `/api/v1/files?${p}`
  }

  const { data: filesResult, isLoading: filesLoading, error: filesError } = useFetchAPI<{
    success: boolean; data: FileRecord[]; meta: { totalPages: number }
  }>(getFilesUrl())

  const files = filesResult?.data || []
  const totalPages = filesResult?.meta?.totalPages || 1

  const error = foldersError?.message || filesError?.message || null
  const loading = activeFolder ? filesLoading : foldersLoading

  const openFolder = (f: Folder) => { setActiveFolder(f); setPage(1); setSearch(''); }
  const goBack = () => { setActiveFolder(null); setPage(1); setSearch(''); }
  const getIcon = (f: Folder) => f.type === 'course' ? GraduationCap : (CAT_ICONS[f.category || 'other'] || Files)
  const getColor = (f: any) => f.type === 'course' ? { bg: 'bg-indigo-50 dark:bg-indigo-900/20', text: 'text-indigo-500 dark:text-indigo-400', gradient: 'from-indigo-500 to-blue-600' } : (CAT_COLORS[f.category || 'other'] || CAT_COLORS.other)

  return (
    <div className="w-full max-w-6xl mx-auto space-y-4 md:space-y-8 lg:space-y-10 pb-6 md:pb-20 min-w-0">
      {/* Hero */}
      <div className="relative group overflow-hidden rounded-2xl md:rounded-[2.5rem]">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-cyan-500 blur-3xl opacity-20 group-hover:opacity-30 transition-opacity duration-700" />
        <div className="relative glass p-6 md:px-8 md:py-10 z-10">
          <div className="text-center md:text-left space-y-2 md:space-y-3 flex items-center md:items-start flex-col">
            <div className="w-12 h-12 md:w-16 md:h-16 rounded-2xl md:rounded-3xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white shadow-xl shadow-blue-500/40 transform -rotate-3 mb-2 md:mb-6">
              <Database className="w-6 h-6 md:w-8 md:h-8" />
            </div>
            <h1 className="text-2xl md:text-5xl font-black text-slate-800 dark:text-slate-100 tracking-tight">Resource Library</h1>
            <p className="text-slate-500 dark:text-slate-400 font-medium text-sm md:text-lg max-w-xl leading-relaxed">Access lecture notes, assignments, and past papers — organized by course.</p>
          </div>
        </div>
      </div>

      {activeFolder && (
        <div className="glass p-3 md:p-4 rounded-2xl md:rounded-[2rem] shadow-sm flex items-center gap-2 md:gap-3">
          <button onClick={goBack} className="flex items-center gap-2 px-3 md:px-4 py-2 bg-white/60 dark:bg-slate-800/60 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/20 text-slate-600 dark:text-slate-300 hover:text-blue-600 font-bold text-xs md:text-sm min-h-[44px] cursor-pointer"><ArrowLeft className="w-4 h-4" /> All Folders</button>
          <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600" />
          <span className="font-bold text-slate-800 dark:text-slate-100 text-sm truncate">{activeFolder.name}</span>
        </div>
      )}

      {activeFolder && (
        <div className="glass p-4 rounded-[2rem] shadow-sm relative z-20">
          <div className="relative w-full group">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-blue-500" />
            <input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search files..."
              className="w-full pl-14 pr-6 py-4 bg-white/50 dark:bg-slate-800/50 border border-white dark:border-slate-700/50 rounded-[1.5rem] shadow-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none font-bold text-slate-700 dark:text-slate-200" />
          </div>
        </div>
      )}

      {loading && (activeFolder ? <FilesSkeleton /> : <FoldersSkeleton />)}
      {error && <div className="text-center p-6 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-[2rem] font-bold">{error}</div>}

      {/* FOLDER VIEW */}
      {!loading && !error && !activeFolder && (<>
        {folders.length > 0 && (
          <div>
            <h2 className="text-lg font-black text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><Database className="w-5 h-5 text-blue-500" /> Managed Files</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {folders.map((f) => { const I = getIcon(f), c = getColor(f); return (
                <button key={f.id} onClick={() => openFolder(f)} className="glass rounded-[2rem] p-6 hover:-translate-y-1 hover:shadow-xl transition-all group text-left w-full cursor-pointer">
                  <div className="flex items-start gap-4">
                    <div className={`w-14 h-14 rounded-[1.25rem] ${c.bg} ${c.text} flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform shadow-inner`}><I className="w-7 h-7" /></div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base leading-tight line-clamp-2">{f.name}</h3>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs font-bold text-slate-400">{f.fileCount} {f.fileCount === 1 ? 'file' : 'files'}</span>
                        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-gradient-to-r ${c.gradient} text-white`}>{f.type === 'course' ? 'Course' : f.category?.replace('_',' ')}</span>
                      </div>
                      {f.latestUpload && <p className="text-[10px] font-medium text-slate-400 mt-1.5">Updated {fmtDate(f.latestUpload)}</p>}
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-blue-500 flex-shrink-0 mt-1 transition-colors" />
                  </div>
                </button>
              )})}
            </div>
          </div>
        )}

        {sharedDrives.length > 0 && (
          <div>
            <h2 className="text-lg font-black text-slate-700 dark:text-slate-200 mb-4 flex items-center gap-2"><LinkIcon className="w-5 h-5 text-cyan-500" /> Shared Drives</h2>
            <div className="space-y-6">
              {sharedDrives.map((d) => (
                <div key={d.id} className="glass rounded-[2rem] p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center text-white"><FolderOpen className="w-5 h-5" /></div>
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-slate-100">{d.name}</h3>
                        {d.courseCode && <span className="text-[10px] font-black text-cyan-600 dark:text-cyan-400 uppercase">{d.courseCode}</span>}
                      </div>
                    </div>
                    <a href={d.driveUrl} target="_blank" rel="noopener noreferrer" className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-blue-500 transition-colors cursor-pointer" title="Open in Drive"><ExternalLink className="w-4 h-4" /></a>
                  </div>
                  {d.subfolders.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                      {d.subfolders.map((s) => (
                        <a key={s.id} href={s.driveUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 rounded-xl bg-white/60 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-700 hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer border border-white/40 dark:border-slate-700 hover:border-cyan-500/30">
                          <div className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-500/10 flex items-center justify-center flex-shrink-0">
                            <FolderOpen className="w-4 h-4 text-cyan-500" />
                          </div>
                          <p className="text-sm font-bold text-slate-700 dark:text-slate-300 line-clamp-1 flex-1">{s.name}</p>
                        </a>
                      ))}
                    </div>
                  ) : <p className="text-sm text-slate-400 text-center py-4">No subfolders available yet.</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {folders.length === 0 && sharedDrives.length === 0 && (
          <div className="glass rounded-[2rem] p-16 text-center">
            <FolderOpen className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-black text-slate-600 dark:text-slate-300">No resources yet</h3>
            <p className="text-slate-400 mt-2 font-medium">Files will appear here once uploaded by your CR.</p>
          </div>
        )}
      </>)}

      {/* FILE VIEW */}
      {!loading && !error && activeFolder && (<>
        {files.length === 0 ? (
          <div className="glass rounded-[2rem] p-16 text-center"><FileText className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" /><h3 className="text-xl font-black text-slate-600 dark:text-slate-300">{search ? 'No matching files' : 'This folder is empty'}</h3></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {files.map((f) => (
              <a key={f.id} href={`/api/v1/files/${f.id}/download`} target="_blank" rel="noopener noreferrer" className="glass rounded-[2rem] p-6 hover:-translate-y-1 hover:shadow-xl transition-all group flex flex-col items-center text-center cursor-pointer no-underline">
                <div className="w-16 h-16 rounded-[1.5rem] bg-blue-50 dark:bg-blue-900/20 text-blue-500 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-inner relative">
                  <FileText className="w-8 h-8" />
                  <div className="absolute inset-0 rounded-[1.5rem] bg-blue-600/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"><Eye className="w-5 h-5 text-white" /></div>
                </div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100 line-clamp-2 leading-tight min-h-[2.5rem] break-words w-full" title={f.name}>{f.name}</h3>
                <p className="text-xs font-bold text-slate-400 mt-2 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">{(f.category || 'other').replace('_', ' ')}</p>
                <div className="mt-6 w-full pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex flex-col items-start"><span className="text-[10px] font-bold text-slate-400">{formatBytes(f.sizeBytes)}</span><span className="text-[10px] font-medium text-slate-300 dark:text-slate-600">{fmtDate(f.createdAt)}</span></div>
                  <span role="button" tabIndex={0} onClick={(e) => { e.preventDefault(); e.stopPropagation(); window.open(`/api/v1/files/${f.id}/download?download=true`, '_blank') }}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); window.open(`/api/v1/files/${f.id}/download?download=true`, '_blank') } }}
                    className="p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-colors cursor-pointer"><Download className="w-4 h-4" /></span>
                </div>
              </a>
            ))}
          </div>
        )}
        {totalPages > 1 && (
          <div className="flex justify-between items-center glass p-4 rounded-[2rem] mt-8 shadow-sm">
            <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page===1} className="px-4 md:px-6 py-2.5 md:py-3 bg-white dark:bg-slate-800 font-bold rounded-xl shadow-sm disabled:opacity-50 cursor-pointer">Prev</button>
            <span className="font-bold text-slate-500 text-sm md:text-base">Page {page} of {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page===totalPages} className="px-4 md:px-6 py-2.5 md:py-3 bg-white dark:bg-slate-800 font-bold rounded-xl shadow-sm disabled:opacity-50 cursor-pointer">Next</button>
          </div>
        )}
      </>)}
    </div>
  )
}
