import {
  metadata,
  type Category,
  type DocumentMetadata,
  type Submission,
} from './schema'
import { z } from 'zod'

async function json(response: Response) {
  const body: unknown = await response.json()
  if (!response.ok) {
    const failure = z.object({ message: z.string() }).safeParse(body)
    throw new Error(
      failure.success
        ? failure.data.message
        : 'The local API could not complete the request',
    )
  }
  return body
}

export async function checkEmail(email: string, signal?: AbortSignal) {
  const response = await fetch('/api/email?' + new URLSearchParams({ email }), {
    signal,
  })
  return z.object({ available: z.boolean() }).parse(await json(response))
    .available
}

export async function submitOnboarding(payload: Submission, key: string) {
  const response = await fetch('/api/submissions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(payload),
  })
  return z.object({ reference: z.string() }).parse(await json(response))
}

export function uploadDocument(
  category: Category,
  file: File,
  signal: AbortSignal,
  onProgress: (progress: number) => void,
): Promise<DocumentMetadata> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    const abort = () => request.abort()
    signal.addEventListener('abort', abort, { once: true })
    request.open(
      'POST',
      '/api/uploads?' + new URLSearchParams({ category, name: file.name }),
    )
    request.setRequestHeader('Content-Type', file.type)
    request.upload.onprogress = (event) => {
      if (event.lengthComputable)
        onProgress(Math.round((event.loaded / event.total) * 100))
    }
    request.onloadend = () => signal.removeEventListener('abort', abort)
    request.onerror = () =>
      reject(new Error('Upload connection failed. Try again.'))
    request.onabort = () =>
      reject(new DOMException('Upload cancelled', 'AbortError'))
    request.onload = () => {
      try {
        const body: unknown = JSON.parse(request.responseText)
        if (request.status >= 200 && request.status < 300)
          resolve(metadata.parse(body))
        else
          reject(
            new Error(z.object({ message: z.string() }).parse(body).message),
          )
      } catch {
        reject(new Error('The API returned an invalid upload response.'))
      }
    }
    request.send(file)
  })
}
