/// <reference lib="webworker" />
export {}
declare let self: ServiceWorkerGlobalScope

// Listen for messages from the browser window
self.addEventListener('message', async (event) => {
  if (event.data && event.data.type === 'INVALIDATE_CACHE') {
    const urlsToInvalidate: string[] = event.data.urls || []
    
    // Open all caches managed by workbox/next-pwa
    const cacheNames = await caches.keys()
    
    for (const cacheName of cacheNames) {
      const cache = await caches.open(cacheName)
      
      for (const url of urlsToInvalidate) {
        // Try to match and delete. We use ignoreSearch if needed,
        // but exact match is preferred if the URL includes query params.
        // We delete across all caches (api-critical-cache, api-general-cache, etc.)
        const requests = await cache.keys()
        
        for (const req of requests) {
          if (req.url.includes(url)) {
            await cache.delete(req)
          }
        }
      }
    }
  }
})
