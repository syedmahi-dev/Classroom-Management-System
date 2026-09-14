'use client'

import { useEffect } from 'react'

export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return

    // In development, unregister any existing service worker and purge CacheStorage
    // so stale cached chunks, offline caches, and legacy branding (e.g. IPE-24) are completely cleared.
    if (process.env.NODE_ENV === 'development') {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          registration.unregister()
        }
      })
      if ('caches' in window) {
        caches.keys().then((keys) => {
          for (const key of keys) {
            caches.delete(key)
          }
        })
      }
      return
    }

    // Register the main PWA service worker in production
    navigator.serviceWorker.register('/sw.js').then((registration) => {
      // When a user returns to the tab, check if a new deployment has updated /sw.js
      const onVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
          registration.update().catch(() => {})
        }
      }
      document.addEventListener('visibilitychange', onVisibilityChange)

      // When a new service worker is found and installed, Workbox will skipWaiting and clientsClaim
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing
        if (!newWorker) return

        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            // New version has been pre-cached and will take over automatically
            console.info('[PWA] New version installed and active.')
          }
        })
      })
    }).catch((err) => {
      console.error('PWA service worker registration failed:', err)
    })

    // Register the Firebase messaging service worker
    navigator.serviceWorker.register('/firebase-messaging-sw.js').catch((err) => {
      console.error('Firebase messaging SW registration failed:', err)
    })
  }, [])

  return null
}

