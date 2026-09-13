export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'

const CRON_SECRET = process.env.CRON_SECRET || ''

/**
 * GET /api/cron/sync-routine
 *
 * Vercel Cron Job — runs every 6 hours.
 * Calls the internal sync-routine endpoint to refresh
 * the AI knowledge base with the latest routine, exams, and files.
 */
export async function GET(req: Request) {
  // Verify Vercel cron secret
  const authHeader = req.headers.get('authorization')
  if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const baseUrl = process.env.NEXTAUTH_URL || process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000'

    const res = await fetch(`${baseUrl}/api/v1/internal/knowledge/sync-routine`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-secret': process.env.INTERNAL_API_SECRET || '',
      },
    })

    const data = await res.json()

    if (!res.ok) {
      console.error('[Cron sync-routine] Failed:', data)
      return NextResponse.json({ success: false, error: data.error }, { status: 500 })
    }

    console.log('[Cron sync-routine] Success:', data)
    return NextResponse.json({ success: true, data: data.data })
  } catch (error) {
    console.error('[Cron sync-routine] Error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
