/**
 * Server-side caching layer using Upstash Redis (HTTP-based, serverless-optimized)
 * Falls back to in-memory cache when UPSTASH env vars are not configured (local dev)
 *
 * Usage in API routes:
 *   const data = await cacheResponse('routine:week:2026-01', fetchFromDB, 300)
 *   await invalidateCache('routine:*')
 */

// ─── In-Memory Fallback (for local development) ────────────────────────
class MemoryCache {
  private store = new Map<string, { value: string; expiresAt: number }>()

  async get(key: string): Promise<string | null> {
    const item = this.store.get(key)
    if (!item) return null
    if (Date.now() > item.expiresAt) {
      this.store.delete(key)
      return null
    }
    return item.value
  }

  async set(key: string, value: string, opts?: { ex?: number }): Promise<void> {
    const ttl = opts?.ex || 300
    this.store.set(key, { value, expiresAt: Date.now() + ttl * 1000 })
  }

  async del(...keys: string[]): Promise<void> {
    keys.forEach((k) => this.store.delete(k))
  }

  async keys(pattern: string): Promise<string[]> {
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$')
    return Array.from(this.store.keys()).filter((k) => regex.test(k))
  }
}

// ─── Redis Client (Upstash or fallback) ────────────────────────────────
type CacheClient = {
  get: (key: string) => Promise<string | null>
  set: (key: string, value: string, opts?: { ex?: number }) => Promise<void>
  del: (...keys: string[]) => Promise<void>
  keys: (pattern: string) => Promise<string[]>
}

function createCacheClient(): CacheClient {
  const rawUrl = process.env.UPSTASH_REDIS_REST_URL
  const rawToken = process.env.UPSTASH_REDIS_REST_TOKEN

  // Strip accidental literal quotes which can happen when pasting into Vercel Dashboard
  // Also trim any invisible whitespace/newlines (\r, \n) which causes the @upstash/redis regex to fail
  const url = rawUrl ? rawUrl.replace(/^["']|["']$/g, '').trim().replace(/\/$/, '') : undefined
  const token = rawToken ? rawToken.replace(/^["']|["']$/g, '').trim() : undefined

  if (url && token) {
    try {
      // Lazy import to avoid bundling @upstash/redis when not needed
      const { Redis } = require('@upstash/redis') as typeof import('@upstash/redis')
      const upstash = new Redis({ url, token })

      return {
        get: async (key) => {
          const val = await upstash.get<string>(key)
          return val ?? null
        },
        set: async (key, value, opts) => {
          if (opts?.ex) {
            await upstash.set(key, value, { ex: opts.ex })
          } else {
            await upstash.set(key, value)
          }
        },
        del: async (...keys) => {
          if (keys.length > 0) await upstash.del(...keys)
        },
        keys: async (pattern) => {
          // SCAN in batches instead of KEYS, which blocks Redis while it walks every key
          const found: string[] = []
          let cursor: string | number = 0
          do {
            const [next, batch]: [string | number, string[]] = await upstash.scan(cursor, { match: pattern, count: 500 })
            found.push(...batch)
            cursor = next
          } while (String(cursor) !== '0')
          return found
        },
      }
    } catch (err: any) {
      console.warn(`[Cache] Upstash initialization failed: ${err?.message || 'Unknown error'}. Falling back to in-memory cache.`)
    }
  }

  // Fallback: in-memory cache for local development
  console.log('[Cache] No Upstash config found — using in-memory fallback')
  return new MemoryCache()
}

// Singleton — re-used across requests in the same runtime
const globalForCache = globalThis as unknown as { __cacheClient: CacheClient }
export const cacheClient: CacheClient =
  globalForCache.__cacheClient || (globalForCache.__cacheClient = createCacheClient())

// ─── Cache Utilities ───────────────────────────────────────────────────

// Per-request hit/miss logs are useful locally but just add noise and log cost in production
const logCache = process.env.NODE_ENV === 'development' ? console.log : () => {}

function safeStringify(value: any): string {
  return JSON.stringify(value, (_, v) =>
    typeof v === 'bigint' ? { __bigint: v.toString() } : v
  )
}

function safeParse(value: string): any {
  return JSON.parse(value, (_, v) => {
    if (v && typeof v === 'object' && '__bigint' in v) {
      return BigInt(v.__bigint)
    }
    return v
  })
}

/**
 * Cache wrapper: Check cache first → fallback to fetcher on miss
 *
 * @param key - Unique cache key (e.g. 'routine:week:2026-01-06:group:ODD')
 * @param fetcher - Async function that returns the data from the source (DB)
 * @param ttlSeconds - Time-to-live in seconds (default: 300 = 5 minutes)
 * @returns Cached or freshly fetched data
 */
export async function cacheResponse<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlSeconds: number = 300
): Promise<T> {
  // Bypass cache completely in test environment to ensure complete test isolation
  if (process.env.NODE_ENV === 'test') {
    return await fetcher()
  }

  try {
    const cached = await cacheClient.get(key)
    if (cached) {
      logCache(`[Cache HIT] ${key}`)
      return typeof cached === 'string' ? safeParse(cached) : cached as T
    }
  } catch (err) {
    console.error(`[Cache GET error] ${key}:`, err)
    // Fall through to fetcher
  }

  logCache(`[Cache MISS] ${key}`)
  const data = await fetcher()

  try {
    await cacheClient.set(key, safeStringify(data), { ex: ttlSeconds })
  } catch (err) {
    console.error(`[Cache SET error] ${key}:`, err)
  }

  return data
}

/**
 * Invalidate a single cache key
 */
export async function invalidateCache(key: string): Promise<void> {
  try {
    await cacheClient.del(key)
    logCache(`[Cache INVALIDATED] ${key}`)
  } catch (err) {
    console.error(`[Cache DEL error] ${key}:`, err)
  }
}

/**
 * Invalidate all keys matching a glob pattern (e.g. 'routine:*')
 */
export async function invalidateCachePattern(pattern: string): Promise<void> {
  try {
    const keys = await cacheClient.keys(pattern)
    if (keys.length > 0) {
      await cacheClient.del(...keys)
      logCache(`[Cache INVALIDATED] ${keys.length} keys matching "${pattern}"`)
    }
  } catch (err) {
    console.error(`[Cache PATTERN DEL error] ${pattern}:`, err)
  }
}
