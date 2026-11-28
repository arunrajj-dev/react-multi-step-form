import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, it } from 'vitest'
import {
  draftKey,
  readDraft,
  useEmailAvailability,
  useOnboardingSubmission,
} from '../src/onboarding/hooks'
import { schema } from '../src/onboarding/schema'
import { valid } from './fixtures'
import { server } from './setup'

const saved = {
  version: 1,
  savedAt: Date.now(),
  step: 1,
  location: 'Remote',
  years: '3',
  status: 'Seeking work',
  skills: ['React'],
}
it('restores only validated draft keys', () => {
  localStorage.setItem(
    draftKey,
    JSON.stringify({ ...saved, email: 'private@example.test' }),
  )
  expect(readDraft()).toEqual(saved)
})
it.each([
  { version: 2 },
  { savedAt: Date.now() - 8 * 86400000 },
  { skills: ['a'.repeat(51)] },
])('clears an incompatible, expired, or invalid draft (%j)', (change) => {
  localStorage.setItem(draftKey, JSON.stringify({ ...saved, ...change }))
  expect(readDraft()).toBeUndefined()
  expect(localStorage.getItem(draftKey)).toBeNull()
})
it('reports availability and rejects an in-flight stale response', async () => {
  let release: () => void = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  let started: () => void = () => {}
  const requested = new Promise<void>((resolve) => {
    started = resolve
  })
  server.use(
    http.get('/api/email', async ({ request }) => {
      if (
        new URL(request.url).searchParams.get('email') === 'old@example.test'
      ) {
        started()
        await gate
        return HttpResponse.json({ available: false })
      }
      return HttpResponse.json({ available: true })
    }),
  )
  const { result, rerender } = renderHook(
    ({ value }) => useEmailAvailability(value),
    { initialProps: { value: 'old@example.test' } },
  )
  expect(result.current?.message).toMatch(/Checking/)
  await requested
  rerender({ value: 'new@example.test' })
  await waitFor(() =>
    expect(result.current?.message).toBe('Email is available'),
  )
  await act(async () => release())
  expect(result.current?.message).toBe('Email is available')
})
it('reports a failed availability request', async () => {
  server.use(http.get('/api/email', () => HttpResponse.error()))
  const { result } = renderHook(() =>
    useEmailAvailability('network@example.test'),
  )
  await waitFor(() => expect(result.current?.message).toMatch(/unavailable/))
})
it('retries a failed submission with the same key and prevents concurrent submissions', async () => {
  const keys: (string | null)[] = []
  server.use(
    http.post('/api/submissions', ({ request }) => {
      keys.push(request.headers.get('Idempotency-Key'))
      return keys.length === 1
        ? HttpResponse.json({ message: 'Temporary failure' }, { status: 503 })
        : HttpResponse.json({ reference: 'ONB-TEST' })
    }),
  )
  const { result } = renderHook(useOnboardingSubmission)
  const payload = schema.parse(valid)
  await act(async () => {
    const first = result.current.submit(payload)
    expect(await result.current.submit(payload)).toBe(false)
    expect(await first).toBe(false)
  })
  expect(result.current.error).toBe('Temporary failure')
  await act(async () => {
    expect(await result.current.submit(payload)).toBe(true)
  })
  expect(keys).toHaveLength(2)
  expect(keys[0]).toBeTruthy()
  expect(keys[0]).toBe(keys[1])
  expect(result.current.reference).toBe('ONB-TEST')
})
