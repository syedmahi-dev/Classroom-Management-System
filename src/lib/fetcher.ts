'use client'

import useSWR, { SWRConfiguration } from 'swr'
import { readCache, writeCache } from './persistent-cache'

/**
 * Central fetcher for SWR
 * Handles errors, JSON parsing, type safety, and ETag caching
 */
export const fetcher = async (url: string, init?: RequestInit) => {
  const isClient = typeof window !== 'undefined'
  const cached = isClient ? await readCache<any>(url) : null

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string> || {})
  }

  if (cached?.etag) {
    headers['If-None-Match'] = cached.etag
  }

  const res = await fetch(url, { ...init, headers })

  // 304 Not Modified → cached data is still fresh
  if (res.status === 304 && cached) {
    return cached.data
  }

  if (!res.ok) {
    const error = new Error('API Error') as Error & { status: number; info: any }
    error.status = res.status
    error.info = await res.json().catch(() => ({}))
    throw error
  }

  const json = await res.json()
  const etag = res.headers.get('ETag')

  // Update IndexedDB with new data + new ETag
  if (isClient) {
    await writeCache(url, json, etag)
  }

  return json
}

/**
 * Type-safe SWR hook with sensible defaults for performance.
 *
 * Features:
 * - 10s dedup interval (same URL = 1 request within 10s)
 * - No re-fetch on window focus (avoids UX jank)
 * - Re-fetch on network reconnect
 * - 3 retries with 5s backoff
 *
 * @param url - API URL to fetch (pass `null` to skip)
 * @param options - Optional SWR overrides
 */
export function useFetchAPI<T>(
  url: string | null,
  options?: SWRConfiguration<T>
) {
  const { data, error, isLoading, isValidating, mutate } = useSWR<T>(
    url,
    fetcher,
    {
      // ── Deduplication ──
      dedupingInterval: 10000, // Don't re-fetch same URL within 10s

      // ── Revalidation Strategy ──
      revalidateOnFocus: false, // Don't re-fetch on window focus
      revalidateOnReconnect: true, // Re-fetch when network reconnects
      focusThrottleInterval: 30000, // Wait 30s before re-validating on focus

      // ── Error Handling ──
      shouldRetryOnError: true,
      errorRetryCount: 3,
      errorRetryInterval: 5000,

      // ── Fallback ──
      fallbackData: undefined,

      ...options,
    }
  )

  return {
    data,
    isLoading,
    isValidating,
    error,
    mutate,
  }
}

/**
 * Hook for paginated data with SWR.
 * Automatically appends page and limit query params.
 */
export function useFetchPaginated<T>(
  baseUrl: string | null,
  page: number = 1,
  limit: number = 20,
  extraParams?: Record<string, string>,
  options?: SWRConfiguration<T>
) {
  let url: string | null = null
  if (baseUrl) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) })
    if (extraParams) {
      Object.entries(extraParams).forEach(([k, v]) => {
        if (v) params.set(k, v)
      })
    }
    url = `${baseUrl}?${params.toString()}`
  }
  return useFetchAPI<T>(url, options)
}
