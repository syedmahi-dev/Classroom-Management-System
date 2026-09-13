'use client'

import { useState, useRef, useCallback } from 'react'
import { X, Upload, FileUp, Loader2 } from 'lucide-react'

type Course = { id: string; code: string; name: string }

interface UploadModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  courses: Course[]
}

const CATEGORIES = [
  { value: 'lecture_notes', label: 'Lecture Notes' },
  { value: 'assignment', label: 'Assignment' },
  { value: 'past_paper', label: 'Past Paper' },
  { value: 'syllabus', label: 'Syllabus' },
  { value: 'other', label: 'Other' },
]

export default function UploadModal({ isOpen, onClose, onSuccess, courses }: UploadModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState('')
  const [courseId, setCourseId] = useState('')
  const [category, setCategory] = useState('other')
  const [folderName, setFolderName] = useState('')
  const [progress, setProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((f: File) => {
    setFile(f)
    if (!name) setName(f.name.replace(/\.[^/.]+$/, ''))
    setError('')
  }, [name])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [handleFile])

  const handleUpload = async () => {
    if (!file || !name.trim()) {
      setError('File and name are required')
      return
    }
    setUploading(true)
    setProgress(0)
    setError('')

    const formData = new FormData()
    formData.append('file', file)
    formData.append('name', name.trim())
    if (courseId) formData.append('courseId', courseId)
    formData.append('category', category)
    if (folderName.trim()) formData.append('folderName', folderName.trim())

    const xhr = new XMLHttpRequest()
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100))
    })
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        setFile(null)
        setName('')
        setCourseId('')
        setCategory('other')
        setFolderName('')
        setProgress(0)
        onSuccess()
        onClose()
      } else {
        try {
          const res = JSON.parse(xhr.responseText)
          setError(res.error?.message || res.error || 'Upload failed')
        } catch {
          setError('Upload failed')
        }
      }
      setUploading(false)
    })
    xhr.addEventListener('error', () => {
      setError('Network error')
      setUploading(false)
    })
    xhr.open('POST', '/api/v1/admin/files')
    xhr.send(formData)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="glass w-full max-w-lg rounded-3xl p-6 md:p-8 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-black text-slate-800 dark:text-slate-100">Upload File</h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Drop Zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all mb-6 ${
            dragOver
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
              : file
                ? 'border-green-400 bg-green-50 dark:bg-green-900/20'
                : 'border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-900/10'
          }`}
        >
          <input ref={fileRef} type="file" className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
          {file ? (
            <div className="flex items-center justify-center gap-3">
              <FileUp className="w-6 h-6 text-green-500" />
              <span className="font-bold text-green-700 dark:text-green-400 truncate max-w-[250px]">{file.name}</span>
              <span className="text-xs text-slate-400">({(file.size / 1024 / 1024).toFixed(1)} MB)</span>
            </div>
          ) : (
            <>
              <Upload className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="font-bold text-slate-500 dark:text-slate-400">Drop file here or click to browse</p>
            </>
          )}
        </div>

        {/* Fields */}
        <div className="space-y-4 mb-6">
          <input
            type="text" placeholder="File name *" value={name} onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
          <div className="grid grid-cols-2 gap-3">
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)}
              className="px-4 py-3 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">No course</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
            </select>
            <select value={category} onChange={(e) => setCategory(e.target.value)}
              className="px-4 py-3 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <input
            type="text" placeholder="Folder name (optional)" value={folderName} onChange={(e) => setFolderName(e.target.value)}
            className="w-full px-4 py-3 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        {/* Progress Bar */}
        {uploading && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Uploading...</span>
              <span className="text-xs font-black text-blue-600">{progress}%</span>
            </div>
            <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {error && <p className="text-red-500 text-sm font-bold mb-4">{error}</p>}

        <div className="flex gap-3">
          <button onClick={onClose} disabled={uploading}
            className="flex-1 px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
          >Cancel</button>
          <button onClick={handleUpload} disabled={uploading || !file}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-bold rounded-xl hover:shadow-lg hover:shadow-blue-500/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </div>
      </div>
    </div>
  )
}
