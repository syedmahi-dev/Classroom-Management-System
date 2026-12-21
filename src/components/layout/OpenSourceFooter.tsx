'use client'

interface OpenSourceFooterProps {
  className?: string
  isWhiteLabel?: boolean
}

export function OpenSourceFooter({ className = '', isWhiteLabel = false }: OpenSourceFooterProps) {
  if (isWhiteLabel) {
    return null
  }

  return (
    <footer className={`py-4 px-6 text-center text-xs text-slate-400 dark:text-slate-500 select-none ${className}`}>
      <p className="flex items-center justify-center gap-1.5">
        <span>Open Source (GPL-3.0)</span>
        <span>·</span>
        <span>Built by</span>
        <a
          href="https://syedmahi.me"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-slate-600 dark:text-slate-300 hover:text-brand-500 dark:hover:text-brand-400 transition-colors underline decoration-slate-300 dark:decoration-slate-700 underline-offset-2"
        >
          Syed Mahi
        </a>
      </p>
    </footer>
  )
}
