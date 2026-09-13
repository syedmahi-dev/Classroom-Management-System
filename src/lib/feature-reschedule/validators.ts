import { z } from 'zod'

export const ReschedulePayloadSchema = z.object({
  examId: z.string().cuid(),
  newDate: z.string().datetime(),
  reason: z.string().min(3).max(255).optional()
})

export type ReschedulePayload = z.infer<typeof ReschedulePayloadSchema>
