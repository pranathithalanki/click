import { z } from 'zod'
import { requestSchema } from './study'

export async function ask<T>(body: z.infer<typeof requestSchema>, schema: z.ZodType<T>): Promise<T> {
  const data = requestSchema.safeParse(body)
  if (!data.success) throw new Error('Please check the text length and try again.')
  const response = await fetch('/api/study', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data.data),
    signal: AbortSignal.timeout(100000),
  }).catch(() => {
    throw new Error('Study server unavailable or timed out. Check npm run dev and retry.')
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result)
    throw new Error(
      typeof result?.error === 'string' ? result.error : 'Start the study server with npm run dev.',
    )
  const parsed = schema.safeParse(result)
  if (!parsed.success) throw new Error('The Gemini response was incomplete. Please retry.')
  return parsed.data
}
