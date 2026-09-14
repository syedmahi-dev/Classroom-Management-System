export interface CacheEntry<T> {
  data: T
  timestamp: number   // When it was last fetched
  etag: string | null // ETag from server
}

/**
 * Lazily import idb-keyval only on the client side.
 * This prevents webpack from statically resolving it during SSR
 * which causes undefined module factories in the client chunk map.
 */
/**
 * Lazily import idb-keyval only on the client side.
 * This prevents webpack from statically resolving it during SSR
 * which causes undefined module factories in the client chunk map.
 */
let _idb: any = null
let _store: any = null

async function getIdb() {
  if (typeof window === 'undefined') return null
  if (!_idb) {
    _idb = await import('idb-keyval')
    _store = _idb.createStore('classroom-swr-cache', 'keyval')
  }
  return { idb: _idb, store: _store! }
}

/**
 * Read a cache entry from IndexedDB.
 * Returns null if not found or on SSR.
 */
export async function readCache<T>(key: string): Promise<CacheEntry<T> | null> {
  try {
    const ctx = await getIdb()
    if (!ctx) return null
    const entry = (await ctx.idb.get(key, ctx.store)) as CacheEntry<T> | undefined
    return entry ?? null
  } catch {
    return null
  }
}

/**
 * Write a cache entry to IndexedDB.
 * Always overwrites — TTL is irrelevant, change-driven invalidation is used.
 */
export async function writeCache<T>(key: string, data: T, etag: string | null): Promise<void> {
  try {
    const ctx = await getIdb()
    if (!ctx) return
    await ctx.idb.set(key, { data, timestamp: Date.now(), etag }, ctx.store)
  } catch {
    // Silent failure — cache write is never critical
  }
}

/**
 * Delete a specific cache entry (on known change).
 */
export async function deleteCache(key: string): Promise<void> {
  try {
    const ctx = await getIdb()
    if (!ctx) return
    await ctx.idb.del(key, ctx.store)
  } catch { /* silent */ }
}

/**
 * Returns all cached data as a flat object suitable for SWR's fallback prop.
 * Called once at app boot to hydrate in-memory SWR cache.
 */
export async function getAllCacheAsFallback(): Promise<Record<string, unknown>> {
  try {
    const ctx = await getIdb()
    if (!ctx) return {}
    const all = (await ctx.idb.entries(ctx.store)) as [string, CacheEntry<unknown>][]
    const fallback: Record<string, unknown> = {}
    for (const [key, entry] of all) {
      fallback[key] = entry.data
    }
    return fallback
  } catch {
    return {}
  }
}
