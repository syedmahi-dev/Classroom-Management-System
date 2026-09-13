'use client'
import { useState, useEffect } from 'react'
import { CalendarRange } from 'lucide-react'
import { RescheduleModal } from './RescheduleModal'

interface Props {
  examId: string
  currentTitle: string
  currentDate: string
}

export function RescheduleFeatureButton({ examId, currentTitle, currentDate }: Props) {
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)

  useEffect(() => {
    // Isolated session check to avoid breaking existing context providers
    fetch('/api/auth/session')
      .then(res => res.json())
      .then(session => {
        if (session?.user?.role === 'admin' || session?.user?.role === 'super_admin') {
          setIsAuthorized(true)
        }
      })
      .catch(console.error)
  }, [])

  if (!isAuthorized) return null

  return (
    <>
      <button 
        onClick={(e) => { 
          e.preventDefault()
          e.stopPropagation()
          setIsModalOpen(true)
        }}
        className="p-2 -mr-2 text-slate-400 hover:text-blue-500 hover:bg-blue-500/10 dark:text-zinc-500 dark:hover:text-blue-400 dark:hover:bg-blue-500/20 rounded-xl transition-all cursor-pointer shadow-sm hover:shadow active:scale-95"
        title="Reschedule / Extend Deadline"
      >
        <CalendarRange className="w-5 h-5" />
      </button>
      
      <RescheduleModal 
        examId={examId}
        currentTitle={currentTitle}
        currentDate={currentDate}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  )
}
