export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { invalidateCachePattern } from '@/lib/cache'

const CRON_SECRET = process.env.CRON_SECRET || ''

/**
 * GET /api/cron/invalidate-cache
 *
 * Vercel Cron Job — runs daily at midnight.
 * Flushes stale Redis cache entries to ensure fresh data
 * for the next day's class schedule and announcements.
 */
export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization')
  if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Invalidate all cached API responses
    await Promise.all([
      invalidateCachePattern('routine:*'),
      invalidateCachePattern('announcements:*'),
      invalidateCachePattern('files:*'),
      invalidateCachePattern('exams:*'),
    ])

    console.log('[Cron invalidate-cache] All caches flushed at', new Date().toISOString())
    return NextResponse.json({
      success: true,
      message: 'All caches invalidated',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[Cron invalidate-cache] Error:', error)
    return NextResponse.json({ success: false, error: 'Cache invalidation failed' }, { status: 500 })
  }
}
