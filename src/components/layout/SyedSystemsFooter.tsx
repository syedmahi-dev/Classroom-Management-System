'use client'

import { Heart } from 'lucide-react'

interface SyedSystemsFooterProps {
  className?: string
  isWhiteLabel?: boolean
}

// Attribution required by the Free Community License (see LICENSE, Section 1).
export function SyedSystemsFooter({ className = '', isWhiteLabel = false }: SyedSystemsFooterProps) {
  if (isWhiteLabel) {
    return null
  }

  return (
    <footer className={`py-4 px-6 text-center text-xs text-slate-400 dark:text-slate-500 select-none ${className}`}>
      <p className="flex items-center justify-center gap-1.5">
        <span>Made with</span>
        <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 inline-block" />
        <span>by</span>
        <a
          href="https://syedsystems.dev"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-slate-600 dark:text-slate-300 hover:text-brand-500 dark:hover:text-brand-400 transition-colors underline decoration-slate-300 dark:decoration-slate-700 underline-offset-2"
        >
          Syed Systems
        </a>
      </p>
    </footer>
  )
}
