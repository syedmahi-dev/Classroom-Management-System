'use client'

import React, { createContext, useContext, useEffect, useState, useTransition, useRef } from 'react'
import { usePathname, useSearchParams, useRouter } from 'next/navigation'
import PageLoader from './PageLoader'

interface TransitionContextType {
  isTransitioning: boolean
  startTransition: (href: string) => void
}

const TransitionContext = createContext<TransitionContextType>({
  isTransitioning: false,
  startTransition: () => {},
})

export const usePageTransition = () => useContext(TransitionContext)

export function TransitionProvider({ children }: { children: React.ReactNode }) {
  const [isTransitioning, setIsTransitioning] = useState(false)
  const transitionStartTime = useRef<number>(0)
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()

  const MIN_TRANSITION_TIME = 600 // enforce at least 600ms of loader visibility

  // Clear transition state when the URL changes (navigation completes)
  useEffect(() => {
    if (!isTransitioning) return

    const elapsed = Date.now() - transitionStartTime.current
    const remaining = Math.max(0, MIN_TRANSITION_TIME - elapsed)

    const timer = setTimeout(() => {
      setIsTransitioning(false)
    }, remaining)

    return () => clearTimeout(timer)
  }, [pathname, searchParams]) // eslint-disable-line react-hooks/exhaustive-deps

  // Global click interceptor for standard Next.js Links
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      // Find the closest anchor tag
      const target = (e.target as Element).closest('a')
      
      if (!target || !target.href) return

      try {
        const url = new URL(target.href)
        const isInternal = url.origin === window.location.origin
        const isDifferentPath = url.pathname !== window.location.pathname || url.search !== window.location.search
        
        // Skip if modifier keys are pressed (open in new tab, etc.)
        const hasModifier = e.ctrlKey || e.metaKey || e.shiftKey || e.altKey
        
        // Skip if target="_blank"
        const isBlank = target.target === '_blank'

        // Skip if it's a download link or has a special data attribute
        const isDownload = target.hasAttribute('download')
        const isNoTransition = target.hasAttribute('data-no-transition')

        if (isInternal && isDifferentPath && !hasModifier && !isBlank && !isDownload && !isNoTransition) {
          e.preventDefault() // Take control of the navigation
          transitionStartTime.current = Date.now()
          setIsTransitioning(true)
          
          // Let React render the loader before we trigger the router push
          setTimeout(() => {
            router.push(target.href)
          }, 30)
        }
      } catch (err) {
        // Ignore invalid URLs
      }
    }

    // Use capture phase to ensure we catch it early
    document.addEventListener('click', handleClick, { capture: true })
    return () => document.removeEventListener('click', handleClick, { capture: true })
  }, [router])

  // Programmatic navigation method
  const startTransition = (href: string) => {
    transitionStartTime.current = Date.now()
    setIsTransitioning(true)
    setTimeout(() => {
      router.push(href)
    }, 30)
  }

  return (
    <TransitionContext.Provider value={{ isTransitioning, startTransition }}>
      {children}
      {isTransitioning && <PageLoader />}
    </TransitionContext.Provider>
  )
}
