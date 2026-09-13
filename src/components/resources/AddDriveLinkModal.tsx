'use client'

import { useState } from 'react'
import { X, Link as LinkIcon, Loader2, FolderPlus } from 'lucide-react'

interface AddDriveLinkModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function AddDriveLinkModal({ isOpen, onClose, onSuccess }: AddDriveLinkModalProps) {
  const [name, setName] = useState('')
  const [driveUrl, setDriveUrl] = useState('')
  const [courseCode, setCourseCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    if (!name.trim() || !driveUrl.trim()) {
      setError('Name and Drive URL are required')
      return
    }
    if (!driveUrl.includes('drive.google.com/drive/folders/')) {
      setError('Must be a Google Drive folder URL')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/v1/admin/shared-drives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          driveUrl: driveUrl.trim(),
          courseCode: courseCode.trim() || undefined,
        }),
      })

      const data = await res.json()
      if (!data.success) {
        setError(data.error?.message || 'Failed to add Drive link')
        setLoading(false)
        return
      }

      // Auto-sync after adding
      try {
        await fetch(`/api/v1/admin/shared-drives/${data.data.id}/sync`, { method: 'POST' })
      } catch {}

      setName('')
      setDriveUrl('')
      setCourseCode('')
      onSuccess()
      onClose()
    } catch (err: any) {
      setError(err.message || 'Network error')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="glass w-full max-w-lg rounded-3xl p-6 md:p-8 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <FolderPlus className="w-5 h-5 text-blue-500" /> Add Shared Drive
          </h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="space-y-4 mb-6">
          <input
            type="text" placeholder="Folder name (e.g. CHEM 4215)" value={name} onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
          <div className="relative">
            <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="url" placeholder="Google Drive folder URL" value={driveUrl} onChange={(e) => setDriveUrl(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
          <input
            type="text" placeholder="Course code (optional, e.g. CHEM4215)" value={courseCode} onChange={(e) => setCourseCode(e.target.value)}
            className="w-full px-4 py-3 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>

        <p className="text-xs text-slate-400 dark:text-slate-500 mb-6">
          Subfolders in this Drive folder will automatically sync as quick-access cards.
        </p>

        {error && <p className="text-red-500 text-sm font-bold mb-4">{error}</p>}

        <div className="flex gap-3">
          <button onClick={onClose} disabled={loading}
            className="flex-1 px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
          >Cancel</button>
          <button onClick={handleSubmit} disabled={loading}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-bold rounded-xl hover:shadow-lg hover:shadow-blue-500/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderPlus className="w-4 h-4" />}
            {loading ? 'Adding...' : 'Add Drive'}
          </button>
        </div>
      </div>
    </div>
  )
}
