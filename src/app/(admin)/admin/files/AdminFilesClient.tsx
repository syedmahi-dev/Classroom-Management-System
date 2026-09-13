'use client'

import { useState, useRef } from 'react'
import { useFetchAPI } from '@/lib/fetcher'
import { toast } from 'sonner'
import { FolderOpen, Upload, Trash2, ExternalLink, FileText, FileSpreadsheet, FileImage, File, FolderPlus, Link as LinkIcon, RefreshCw, Eye, EyeOff, X, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminDataTable, Column } from '@/components/admin/AdminDataTable'
import { AdminModal } from '@/components/admin/AdminModal'
import { AdminFormField } from '@/components/admin/AdminFormField'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { useUploadStore } from '@/lib/upload-store'
import { formatBytes } from '@/lib/utils'

type FileRecord = { id: string; name: string; driveId: string; driveUrl: string; downloadUrl: string | null; mimeType: string; sizeBytes: number | bigint | string; category: string; isHidden: boolean; courseId: string | null; course: { id: string; code: string; name: string } | null; uploadedBy: { id: string; name: string }; uploadSource?: string; createdAt: string }
type Course = { id: string; code: string; name: string }
type ConnectedDrive = { id: string; label: string; email: string }
type SharedDrive = { id: string; name: string; driveUrl: string; courseCode: string | null; isActive: boolean; subfolders: { id: string; name: string; driveUrl: string; isHidden: boolean }[] }

const CAT_OPTIONS = [
  { value: 'lecture_notes', label: 'Lecture Notes' }, { value: 'assignment', label: 'Assignment' },
  { value: 'past_paper', label: 'Past Paper' }, { value: 'syllabus', label: 'Syllabus' }, { value: 'other', label: 'Other' },
]
const CAT_COLORS: Record<string, string> = { lecture_notes: 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300', assignment: 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300', past_paper: 'bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300', syllabus: 'bg-teal-100 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300', other: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300' }
const SRC_COLORS: Record<string, string> = { drive: 'bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300', web: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' }

const fileIcon = (m: string) => m.includes('pdf') ? <FileText className="w-4 h-4 text-red-500" /> : m.includes('spreadsheet') ? <FileSpreadsheet className="w-4 h-4 text-green-500" /> : m.includes('image') ? <FileImage className="w-4 h-4 text-blue-500" /> : <File className="w-4 h-4 text-slate-400" />

export function AdminFilesClient({ courses, connectedDrives }: { courses: Course[]; connectedDrives: ConnectedDrive[] }) {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filterCourse, setFilterCourse] = useState('')
  const [filterSource, setFilterSource] = useState<string>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteItem, setDeleteItem] = useState<FileRecord | null>(null)
  const [submitting, setSubmitting] = useState(false)
  
  // Form state
  const [fileName, setFileName] = useState('')
  const [courseId, setCourseId] = useState('')
  const [category, setCategory] = useState('other')
  const [connectedDriveId, setConnectedDriveId] = useState(connectedDrives[0]?.id || '')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  // Global Background Upload State
  const { activeUpload, setActiveUpload, updateProgress, setStatus } = useUploadStore()

  // Shared drives state
  const [addDriveOpen, setAddDriveOpen] = useState(false)
  const [driveName, setDriveName] = useState('')
  const [driveUrl, setDriveUrl] = useState('')
  const [driveCourseCode, setDriveCourseCode] = useState('')
  const [syncing, setSyncing] = useState<string | null>(null)
  const [tab, setTab] = useState<'files' | 'drives'>('files')

  // ── SWR: auto-fetches files when page, search, or filters change ──
  const fileParams = new URLSearchParams({ page: page.toString(), limit: '15' })
  if (search) fileParams.set('search', search)
  if (filterCourse) fileParams.set('courseId', filterCourse)
  if (filterSource !== 'all') fileParams.set('source', filterSource)
  const { data: filesResult, isLoading: loading, mutate: mutateFiles } = useFetchAPI<{
    success: boolean; data: FileRecord[]; meta: { totalPages: number; total: number }
  }>(`/api/v1/admin/files?${fileParams}`)

  const data = filesResult?.data || []
  const totalPages = filesResult?.meta?.totalPages || 1
  const total = filesResult?.meta?.total || 0

  // ── SWR: auto-fetches shared drives ──
  const { data: drivesResult, mutate: mutateDrives } = useFetchAPI<{
    success: boolean; data: SharedDrive[]
  }>('/api/v1/admin/shared-drives')

  const sharedDrives = drivesResult?.data || []

  const handleUploadWithProgress = async () => {
    if (!selectedFile || !fileName.trim()) { toast.error('File and name required'); return }
    
    const name = fileName.trim()
    const mimeType = selectedFile.type || 'application/octet-stream'

    setModalOpen(false)
    toast.info(`Initializing upload session...`)
    
    let sessionRes;
    try {
      sessionRes = await fetch('/api/v1/admin/files/upload-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: name, mimeType, connectedDriveId })
      }).then(r => r.json())
      
      if (!sessionRes.success || !sessionRes.data?.uploadUrl) {
        throw new Error(sessionRes.error?.message || 'Failed to get upload URL')
      }
    } catch (e: any) {
      toast.error(e.message)
      return
    }

    const uploadUrl = sessionRes.data.uploadUrl;
    const xhr = new XMLHttpRequest()
    
    setActiveUpload({
      fileName: name,
      progress: 0,
      status: 'uploading_to_server',
      xhr
    })
    
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        const progress = Math.round(e.loaded/e.total*100)
        updateProgress(progress)
        if (progress === 100) {
          setStatus('processing_drive')
        }
      }
    })

    xhr.addEventListener('load', async () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        let driveResponse: any = {}
        try { driveResponse = JSON.parse(xhr.responseText) } catch (e) {}
        
        try {
          const finalizeRes = await fetch('/api/v1/admin/files/finalize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name, courseId, category, connectedDriveId, folderName: '',
              driveId: driveResponse.id,
              driveUrl: driveResponse.webViewLink,
              downloadUrl: driveResponse.webContentLink,
              mimeType,
              sizeBytes: selectedFile.size
            })
          }).then(r => r.json())
          
          if (!finalizeRes.success) throw new Error('Database save failed')
          
          toast.success(`Upload complete: ${name}`)
          setStatus('success')
          mutateFiles()
          setTimeout(() => setActiveUpload(null), 4000)
        } catch (err: any) {
          toast.error('File uploaded, but failed to save to database')
          setStatus('error')
        }
      } else {
        toast.error('Google Drive upload failed')
        setStatus('error')
      }
    })

    xhr.addEventListener('error', () => {
      toast.error(`Network error uploading ${name}`)
      setStatus('error')
    })

    xhr.open('PUT', uploadUrl)
    xhr.setRequestHeader('Content-Type', mimeType)
    xhr.send(selectedFile)
  }

  const handleDelete = async () => {
    if (!deleteItem) return; setSubmitting(true)
    try { const r = await (await fetch(`/api/v1/admin/files/${deleteItem.id}`, { method: 'DELETE' })).json(); if (!r.success) throw new Error(r.error?.message); toast.success('Deleted'); setDeleteItem(null); mutateFiles() }
    catch (e: any) { toast.error(e.message || 'Failed') } finally { setSubmitting(false) }
  }

  const toggleHidden = async (id: string, current: boolean) => {
    await fetch(`/api/v1/admin/files/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isHidden: !current }) })
    mutateFiles()
  }

  const handleAddDrive = async () => {
    if (!driveName.trim() || !driveUrl.trim()) { toast.error('Name and URL required'); return }
    setSubmitting(true)
    try {
      const r = await (await fetch('/api/v1/admin/shared-drives', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: driveName.trim(), driveUrl: driveUrl.trim(), courseCode: driveCourseCode.trim() || undefined }) })).json()
      if (!r.success) throw new Error(r.error?.message)
      toast.success('Drive added!'); setAddDriveOpen(false); setDriveName(''); setDriveUrl(''); setDriveCourseCode('')
      try { await fetch(`/api/v1/admin/shared-drives/${r.data.id}/sync`, { method: 'POST' }) } catch {}
      mutateDrives()
    } catch (e: any) { toast.error(e.message || 'Failed') } finally { setSubmitting(false) }
  }

  const handleSync = async (id: string) => {
    setSyncing(id)
    try { const r = await (await fetch(`/api/v1/admin/shared-drives/${id}/sync`, { method: 'POST' })).json(); if (r.success) toast.success(`Synced: ${r.data.syncResult.created} new, ${r.data.syncResult.updated} updated`) }
    catch { toast.error('Sync failed') } finally { setSyncing(null); mutateDrives() }
  }

  const toggleSubHidden = async (id: string, current: boolean) => {
    await fetch(`/api/v1/admin/shared-drives/subfolders/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isHidden: !current }) })
    mutateDrives()
  }

  const deleteDrive = async (id: string) => {
    try { await fetch(`/api/v1/admin/shared-drives/${id}`, { method: 'DELETE' }); toast.success('Removed'); mutateDrives() } catch { toast.error('Failed') }
  }

  const columns: Column<FileRecord>[] = [
    { key: 'name', label: 'File', render: (i) => <div className="flex items-center gap-3 max-w-xs">{fileIcon(i.mimeType)}<div className="min-w-0"><p className="font-bold text-slate-800 dark:text-slate-100 truncate">{i.name}</p><p className="text-[11px] text-slate-400 font-medium">{formatBytes(i.sizeBytes)}</p></div></div> },
    { key: 'course', label: 'Folder', hideOnMobile: true, render: (i) => i.course ? <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{i.course.code}</span> : <span className="text-xs font-bold text-slate-500">{CAT_OPTIONS.find(c => c.value === i.category)?.label || i.category}</span> },
    { key: 'category', label: 'Category', render: (i) => <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${CAT_COLORS[i.category] || CAT_COLORS.other}`}>{i.category.replace('_',' ')}</span> },
    { key: 'uploadSource', label: 'Source', render: (i) => <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${SRC_COLORS[i.uploadSource || 'web']}`}>{i.uploadSource || 'web'}</span> },
    { key: 'visibility', label: 'Visible', render: (i) => <button onClick={(e) => { e.stopPropagation(); toggleHidden(i.id, i.isHidden) }} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer" title={i.isHidden ? 'Hidden — click to show' : 'Visible — click to hide'}>{i.isHidden ? <EyeOff className="w-4 h-4 text-slate-400" /> : <Eye className="w-4 h-4 text-green-500" />}</button> },
  ]

  return (
    <div className="relative space-y-8 max-w-7xl mx-auto animate-fade-in pb-24">
      <AdminPageHeader icon={FolderOpen} title="Manage Files" subtitle="Upload files, manage shared drives, and control visibility"
        actionLabel={tab === 'files' ? 'Upload File' : 'Add Drive Link'}
        actionIcon={tab === 'files' ? Upload : FolderPlus}
        onAction={() => tab === 'files' ? (() => { setFileName(''); setCourseId(''); setCategory('other'); setSelectedFile(null); setModalOpen(true) })() : setAddDriveOpen(true)}
        badge={tab === 'files' ? `${total} files` : `${sharedDrives.length} drives`}
      />

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-white/60 dark:bg-slate-800/60 rounded-2xl w-fit">
        <button onClick={() => setTab('files')} className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${tab === 'files' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-white' : 'text-slate-500 hover:text-slate-700'}`}>Managed Files</button>
        <button onClick={() => setTab('drives')} className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${tab === 'drives' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-white' : 'text-slate-500 hover:text-slate-700'}`}>Shared Drives</button>
      </div>

      {tab === 'files' && (
        <AdminDataTable columns={columns} data={data} loading={loading} page={page} totalPages={totalPages} total={total}
          onPageChange={setPage} search={search} onSearchChange={(v) => { setSearch(v); setPage(1) }} searchPlaceholder="Search files..."
          emptyTitle="No files uploaded" emptyMessage="Upload your first file to get started." getId={(i) => i.id}
          actions={(i) => (<>
            <a href={`/api/v1/files/${i.id}/download`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="p-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-500/10 text-slate-400 hover:text-blue-500 transition-all" title="Download"><ExternalLink className="w-4 h-4" /></a>
            <button onClick={(e) => { e.stopPropagation(); setDeleteItem(i) }} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-slate-400 hover:text-red-500 transition-all cursor-pointer" title="Delete"><Trash2 className="w-4 h-4" /></button>
          </>)}
          filterBar={
            <div className="flex flex-wrap items-center gap-2">
              <select value={filterCourse} onChange={(e) => { setFilterCourse(e.target.value); setPage(1) }} className="px-4 py-3 bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold cursor-pointer outline-none">
                <option value="">All Courses</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
              </select>
              <select value={filterSource} onChange={(e) => { setFilterSource(e.target.value); setPage(1) }} className="px-4 py-3 bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold cursor-pointer outline-none">
                <option value="all">All Sources</option><option value="bot">Bot</option><option value="web">Web</option>
              </select>
            </div>
          }
        />
      )}

      {tab === 'drives' && (
        <div className="space-y-6">
          {sharedDrives.length === 0 && <div className="glass rounded-[2rem] p-12 text-center"><FolderOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" /><h3 className="font-black text-slate-600 dark:text-slate-300">No shared drives</h3><p className="text-slate-400 text-sm mt-1">Add a Google Drive folder link to get started.</p></div>}
          {sharedDrives.map((d) => (
            <div key={d.id} className="glass rounded-[2rem] p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center text-white"><FolderOpen className="w-5 h-5" /></div>
                  <div><h3 className="font-bold text-slate-800 dark:text-slate-100">{d.name}</h3>{d.courseCode && <span className="text-[10px] font-black text-cyan-600 uppercase">{d.courseCode}</span>}</div>
                </div>
                <div className="flex items-center gap-2">
                  <a href={d.driveUrl} target="_blank" rel="noopener noreferrer" className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-blue-500 transition-colors cursor-pointer"><ExternalLink className="w-4 h-4" /></a>
                  <button onClick={() => handleSync(d.id)} disabled={syncing === d.id} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-xl hover:bg-blue-100 text-xs font-bold disabled:opacity-50 cursor-pointer"><RefreshCw className={`w-3.5 h-3.5 ${syncing === d.id ? 'animate-spin' : ''}`} />{syncing === d.id ? 'Syncing...' : 'Sync'}</button>
                  <button onClick={() => deleteDrive(d.id)} className="p-2 rounded-xl hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              {d.subfolders.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {d.subfolders.map((s) => (
                    <div key={s.id} className="relative group">
                      <a href={s.driveUrl} target="_blank" rel="noopener noreferrer" className={`block p-4 rounded-2xl text-center hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer ${s.isHidden ? 'opacity-40 bg-slate-100/50 dark:bg-slate-800/30' : 'bg-white/60 dark:bg-slate-800/60'}`}>
                        <FolderOpen className="w-8 h-8 text-cyan-500 mx-auto mb-2" /><p className="text-xs font-bold text-slate-700 dark:text-slate-300 line-clamp-2">{s.name}</p>
                      </a>
                      <button onClick={() => toggleSubHidden(s.id, s.isHidden)} className="absolute top-1 right-1 p-1 rounded-lg bg-white/80 dark:bg-slate-900/80 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer" title={s.isHidden ? 'Show' : 'Hide'}>
                        {s.isHidden ? <EyeOff className="w-3.5 h-3.5 text-slate-400" /> : <Eye className="w-3.5 h-3.5 text-green-500" />}
                      </button>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-slate-400 text-center py-4">Click Sync to load subfolders from Drive.</p>}
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <AdminModal open={modalOpen} onClose={() => setModalOpen(false)} title="Upload File" description="Upload to Google Drive and share with students"
        onSubmit={handleUploadWithProgress} submitLabel="Start Upload" submitDisabled={!selectedFile || !!(activeUpload && activeUpload.status !== 'success' && activeUpload.status !== 'error')}>
        <div className="space-y-5">
          <AdminFormField type="file" label="File" onChange={(files) => { if (files?.[0]) { setSelectedFile(files[0]); if (!fileName) setFileName(files[0].name.replace(/\.[^/.]+$/, '')) } }} required />
          <AdminFormField type="text" label="Display Name" value={fileName} onChange={setFileName} placeholder="Name..." required />
          <AdminFormField type="select" label="Course" value={courseId} onChange={setCourseId} options={[{ value: '', label: 'No specific course' }, ...courses.map(c => ({ value: c.id, label: `${c.code} — ${c.name}` }))]} />
          <AdminFormField type="select" label="Category" value={category} onChange={setCategory} options={CAT_OPTIONS} />
          <AdminFormField type="select" label="Upload To Drive" value={connectedDriveId} onChange={setConnectedDriveId} options={[...connectedDrives.map(d => ({ value: d.id, label: `${d.label} (${d.email})` })), { value: '', label: 'Default Drive' }]} />
          
          {(activeUpload && activeUpload.status !== 'success' && activeUpload.status !== 'error') && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-bold leading-relaxed">
              An upload is already in progress. Please wait for it to finish or cancel it before starting another.
            </div>
          )}
        </div>
      </AdminModal>

      {/* Add Drive Modal */}
      <AdminModal open={addDriveOpen} onClose={() => setAddDriveOpen(false)} title="Add Shared Drive" description="Add a public Google Drive folder link"
        onSubmit={handleAddDrive} submitLabel="Add Drive" submitLoading={submitting} submitDisabled={!driveName.trim() || !driveUrl.trim()}>
        <div className="space-y-5">
          <AdminFormField type="text" label="Folder Name" value={driveName} onChange={setDriveName} placeholder="e.g. CHEM 4215" required />
          <AdminFormField type="text" label="Google Drive URL" value={driveUrl} onChange={setDriveUrl} placeholder="https://drive.google.com/drive/folders/..." required />
          <AdminFormField type="text" label="Course Code (optional)" value={driveCourseCode} onChange={setDriveCourseCode} placeholder="e.g. CHEM4215" />
        </div>
      </AdminModal>

      <ConfirmDialog open={!!deleteItem} onClose={() => setDeleteItem(null)} onConfirm={handleDelete} message={`Delete "${deleteItem?.name}"? This will also remove from Google Drive.`} loading={submitting} />
    </div>
  )
}
