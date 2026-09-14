'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { Share, PlusSquare, X, Download } from 'lucide-react'
import { useAppSettings } from '@/components/providers/AppSettingsProvider'

export default function PWAInstallPrompt() {
  const { shortName } = useAppSettings()
  const pathname = usePathname()
  const [isIOS, setIsIOS] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)
  const [isDismissed, setIsDismissed] = useState(false)
  
  // Android specific state
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [showAndroidPrompt, setShowAndroidPrompt] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (localStorage.getItem('pwaInstallPromptDismissed')) {
      setIsDismissed(true)
      return
    }

    const userAgent = window.navigator.userAgent.toLowerCase()
    
    // iOS detection
    const isIosDevice = 
      /iphone|ipad|ipod/.test(userAgent) || 
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      
    const isInstalled = 
      ('standalone' in window.navigator && (window.navigator as any).standalone === true) || 
      window.matchMedia('(display-mode: standalone)').matches

    setIsIOS(isIosDevice)
    setIsStandalone(isInstalled)

    // Android/Chrome detection via beforeinstallprompt
    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent Chrome from automatically showing the default mini-infobar
      e.preventDefault()
      // Stash the event so it can be triggered later
      setDeferredPrompt(e)
      setShowAndroidPrompt(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)

    // Listen for successful installation to clear the prompt
    window.addEventListener('appinstalled', () => {
      setDeferredPrompt(null)
      setShowAndroidPrompt(false)
    })

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    }
  }, [])

  // Only offer install inside the app, never over the landing / sign-in screens and their primary buttons
  const isPublicPage = pathname === '/' || pathname === '/login' || pathname.startsWith('/auth')
  if (isStandalone || isDismissed || isPublicPage) {
    return null
  }

  // We show prompt if it's iOS OR if we caught the Android beforeinstallprompt
  if (!isIOS && !showAndroidPrompt) {
    return null
  }

  const dismissPrompt = () => {
    setIsDismissed(true)
    localStorage.setItem('pwaInstallPromptDismissed', 'true')
    // Reset the old iOS key just in case it was set previously
    localStorage.setItem('iosInstallPromptDismissed', 'true')
  }

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    
    // Show the native prompt
    deferredPrompt.prompt();
    
    // Wait for the user to respond
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      setDeferredPrompt(null)
      setShowAndroidPrompt(false)
    } else {
      // If user dismissed the native prompt, we can hide our custom one too
      dismissPrompt()
    }
  }

  return (
    <div className="fixed bottom-6 left-4 right-4 z-50 animate-in slide-in-from-bottom-8 duration-500 max-w-md mx-auto">
      <div className="glass-dark bg-slate-900/90 dark:bg-slate-950/90 backdrop-blur-xl border border-slate-700/50 p-5 rounded-2xl shadow-2xl flex items-start gap-4 text-slate-100 ring-1 ring-white/10">
        <div className="flex-1 space-y-2">
          <h3 className="font-semibold text-white text-lg tracking-tight">Install {shortName || 'Classroom Portal'}</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Install this application on your home screen for quick and easy access.
          </p>
          
          {isIOS ? (
            <div className="flex items-center gap-2 text-sm mt-4 text-emerald-400 font-medium bg-slate-800/50 p-2.5 rounded-lg border border-slate-700/50">
              <span>Tap</span>
              <Share className="w-5 h-5 bg-slate-800 p-1 rounded border border-slate-700 text-slate-200" />
              <span className="text-slate-400">then</span>
              <PlusSquare className="w-5 h-5 bg-slate-800 p-1 rounded border border-slate-700 text-slate-200" />
              <span>Add to Home Screen</span>
            </div>
          ) : (
            <div className="mt-4">
              <button 
                onClick={handleInstallClick}
                className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2.5 px-4 rounded-xl transition-colors shadow-lg shadow-emerald-500/20"
              >
                <Download className="w-5 h-5" />
                Install App
              </button>
            </div>
          )}
        </div>
        <button 
          onClick={dismissPrompt}
          className="text-slate-400 hover:text-white transition-colors bg-slate-800/50 hover:bg-slate-700 p-1.5 rounded-full shrink-0"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  )
}
