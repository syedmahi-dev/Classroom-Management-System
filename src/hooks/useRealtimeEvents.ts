'use client'

import { useEffect } from 'react'
import { useSWRConfig } from 'swr'
import { invalidateSwCache } from '@/lib/sw-register'
import { deleteCache } from '@/lib/persistent-cache'
// Map of event type → all cache keys and URLs it affects
const EVENT_INVALIDATION_MAP: Record<string, string[]> = {
  'announcements:changed': [
    '/api/v1/announcements?page=1&limit=10',
    '/api/v1/announcements',
  ],
  'routine:changed':       ['/api/v1/routine'],
  'exams:changed':         ['/api/v1/exams'],
  'polls:changed':         ['/api/v1/polls'],
  'files:changed':         ['/api/v1/files'],
  'notifications:changed': ['/api/v1/notifications'],
}

/**
 * Connect to the SSE endpoint and react to change events.
 *
 * When a change signal arrives:
 *   1. Delete from IndexedDB (persistent cache)
 *   2. Tell Service Worker to delete from Cache API
 *   3. Trigger SWR background refetch
 *   4. UI updates silently — no loading state shown
 *
 * Mount once in the authenticated layout.
 */
export function useRealtimeEvents() {
  const { mutate } = useSWRConfig()

  useEffect(() => {
    let es: EventSource
    let reconnectTimeout: ReturnType<typeof setTimeout>

    function connect() {
      es = new EventSource('/api/v1/events')

      es.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data) as { type: string }
          if (data.type === 'connected') return

          const urls = EVENT_INVALIDATION_MAP[data.type] ?? []

          // Purge from all cache layers simultaneously
          await Promise.all(urls.map(url => deleteCache(url)))
          invalidateSwCache(urls)

          // SWR re-fetches in background — UI updates without any loading state
          for (const url of urls) {
            mutate(url)
          }
        } catch { /* silent */ }
      }

      es.onerror = () => {
        es.close()
        // Auto-reconnect after 5 seconds
        reconnectTimeout = setTimeout(connect, 5000)
      }
    }

    connect()

    return () => {
      es?.close()
      clearTimeout(reconnectTimeout)
    }
  }, [mutate])
}
