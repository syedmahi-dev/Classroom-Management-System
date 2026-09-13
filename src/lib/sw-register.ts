export function registerServiceWorker() {
  // @ducanh2912/next-pwa automatically registers the service worker.
  // We don't need to manually register it here, just export for interface matching if needed.
}

/**
 * Tell the Service Worker to delete specific cache entries.
 * Called by the SSE invalidation handler whenever a change event arrives.
 */
export function invalidateSwCache(urls: string[]) {
  if (typeof window === 'undefined') return
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return
  
  navigator.serviceWorker.controller.postMessage({ type: 'INVALIDATE_CACHE', urls })
}
