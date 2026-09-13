import { createHash } from 'crypto'
import { NextResponse } from 'next/server'

/**
 * Compute a strong ETag from any serializable value.
 * Uses SHA-256 of the JSON representation, truncated to 16 hex chars.
 */
export function computeETag(data: unknown): string {
  const hash = createHash('sha256')
    .update(JSON.stringify(data))
    .digest('hex')
    .slice(0, 16)
  return `"${hash}"`
}

/**
 * Wrap a route handler response with ETag logic.
 *
 * Returns 304 if the client's ETag matches (zero bandwidth).
 * Returns 200 + data + new ETag if data changed.
 *
 * Usage in any GET route:
 *   return etagResponse(req, data)
 */
export function etagResponse(
  req: Request,
  data: unknown,
  meta?: unknown,
  options?: { maxAge?: number; staleWhileRevalidate?: number }
): NextResponse {
  const payload = meta ? { data, meta } : data;
  const etag = computeETag(payload)
  const clientETag = req.headers.get('If-None-Match')

  if (clientETag === etag) {
    // Client has the latest version — 304 with zero body
    return new NextResponse(null, {
      status: 304,
      headers: {
        'ETag': etag,
        'Cache-Control': buildCacheControl(options),
      },
    })
  }

  // New data — return 200 with full payload + ETag
  return NextResponse.json(
    { success: true, data, ...(meta ? { meta } : {}) },
    {
      headers: {
        'ETag': etag,
        'Cache-Control': buildCacheControl(options),
        'Vary': 'Accept-Encoding',
      },
    }
  )
}

function buildCacheControl(options?: { maxAge?: number; staleWhileRevalidate?: number }): string {
  const maxAge = options?.maxAge ?? 0
  const swr = options?.staleWhileRevalidate ?? 86400 // 1 day default
  return `public, max-age=${maxAge}, stale-while-revalidate=${swr}, must-revalidate`
}
