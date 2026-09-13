import { redis } from './redis'

export type ChangeEvent =
  | { type: 'announcements:changed' }
  | { type: 'routine:changed' }
  | { type: 'exams:changed' }
  | { type: 'polls:changed' }
  | { type: 'files:changed'; courseId?: string }
  | { type: 'courses:changed' }
  | { type: 'knowledge:changed' }
  | { type: 'notifications:changed'; userId: string }

/**
 * Publish a change event to all connected clients via Redis pub/sub.
 * Call this in any API route that mutates data.
 *
 * Usage:
 *   await publishChangeEvent({ type: 'announcements:changed' })
 */
export async function publishChangeEvent(event: ChangeEvent): Promise<void> {
  try {
    const channel = 'userId' in event
      ? `ipe24:events:user:${event.userId}` // Targeted (one user)
      : 'ipe24:events:global'               // Broadcast (all users)

    await redis.publish(channel, JSON.stringify(event))
  } catch (err) {
    // Non-fatal — clients catch up via ETag mismatch on next mount
    console.error('[SSE] Failed to publish event:', err)
  }
}
