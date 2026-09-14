import { auth } from '@/lib/auth'
import { redis } from '@/lib/redis'
import { NextRequest } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * SSE endpoint — clients connect once and receive change events indefinitely.
 *
 * Events are published to Redis pub/sub by any API route that mutates data.
 * This handler subscribes to Redis and forwards events to the browser.
 */
export async function GET(req: NextRequest) {
  const session = await auth() as any
  if (!session?.user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const userId = session.user.id
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      // Initial handshake
      controller.enqueue(encoder.encode('data: {"type":"connected"}\n\n'))

      // Use a separate Redis connection for pub/sub (required by Redis protocol)
      const subscriber = redis.duplicate()
      await subscriber.subscribe(
        `classroom:events:global`,          // Broadcast channel (all users)
        `classroom:events:user:${userId}`   // Targeted channel (this user only)
      )

      subscriber.on('message', (_channel: string, message: string) => {
        try {
          controller.enqueue(encoder.encode(`data: ${message}\n\n`))
        } catch {
          subscriber.unsubscribe()
          subscriber.quit()
        }
      })

      // Heartbeat every 25s to survive proxy timeouts
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': heartbeat\n\n'))
        } catch {
          clearInterval(heartbeat)
        }
      }, 25000)

      req.signal.addEventListener('abort', () => {
        clearInterval(heartbeat)
        subscriber.unsubscribe()
        subscriber.quit()
        controller.close()
      })
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no', // Disable Nginx response buffering
    },
  })
}
