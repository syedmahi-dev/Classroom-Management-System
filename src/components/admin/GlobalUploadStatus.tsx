'use client'

import { useUploadStore } from '@/lib/upload-store'
import { Upload, CheckCircle2, AlertCircle, X, Server } from 'lucide-react'
import { toast } from 'sonner'

export function GlobalUploadStatus() {
  const { activeUpload, setActiveUpload, cancelUpload } = useUploadStore()

  if (!activeUpload) return null

  // Faked visual progress for the Google Drive processing phase
  const displayProgress = activeUpload.status === 'processing_drive' 
    ? Math.min(99, activeUpload.progress + 5) // Stick at 99% while Drive is processing
    : activeUpload.progress

  return (
    <div className="fixed bottom-6 right-6 w-[350px] z-[100] animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="bg-slate-900/90 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-2xl flex items-center gap-4">
        <div className="relative w-10 h-10 flex-shrink-0">
          <svg className="w-full h-full transform -rotate-90">
            <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" fill="transparent" className="text-slate-700" />
            <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" fill="transparent" className="text-blue-500 transition-all duration-300" strokeDasharray={100} strokeDashoffset={100 - displayProgress} strokeLinecap="round" />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            {activeUpload.status === 'uploading_to_server' && <Upload className="w-3.5 h-3.5 text-blue-500 animate-pulse" />}
            {activeUpload.status === 'processing_drive' && <Server className="w-3.5 h-3.5 text-amber-400 animate-bounce" />}
            {activeUpload.status === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
            {activeUpload.status === 'error' && <AlertCircle className="w-4 h-4 text-red-500" />}
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-bold text-white truncate pr-2">{activeUpload.fileName}</p>
            <span className="text-[10px] font-black text-slate-400">{displayProgress}%</span>
          </div>
          <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className={`h-full transition-all duration-300 ${activeUpload.status === 'error' ? 'bg-red-500' : activeUpload.status === 'processing_drive' ? 'bg-amber-400 animate-pulse' : 'bg-blue-500'}`} style={{ width: `${displayProgress}%` }} />
          </div>
          <p className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
            {activeUpload.status === 'uploading_to_server' ? 'Sending to Server...' : 
             activeUpload.status === 'processing_drive' ? 'Processing on Drive...' :
             activeUpload.status === 'success' ? 'Finished!' : 'Upload Failed'}
          </p>
        </div>

        {(activeUpload.status === 'uploading_to_server' || activeUpload.status === 'processing_drive') && (
          <button onClick={() => { cancelUpload(); toast.info('Upload cancelled') }} className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        )}
        {(activeUpload.status === 'success' || activeUpload.status === 'error') && (
          <button onClick={() => setActiveUpload(null)} className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )
}
