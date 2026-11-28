import { createServer, type IncomingMessage } from 'node:http'
import { randomUUID, createHash } from 'node:crypto'
import {
  categories,
  email,
  MAX_BYTES,
  metadata,
  schema,
  type DocumentMetadata,
} from '../src/onboarding/schema.ts'

const taken = new Set(['taken@example.test'])
const uploads = new Map<
  string,
  { file: DocumentMetadata; category: string; expires: number }
>()
const submissions = new Map<string, { hash: string; reference: string }>()
const uploadLifetime = 2 * 60 * 60 * 1000
const port = Number(process.env.API_PORT ?? 4174)

async function readBody(request: IncomingMessage, limit: number) {
  const data: Buffer[] = []
  let size = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    const bytes = Buffer.from(chunk)
    size += bytes.length
    if (size > limit) {
      request.resume()
      return null
    }
    data.push(bytes)
  }
  return Buffer.concat(data, size)
}

function signature(data: Buffer) {
  if (data.subarray(0, 5).toString() === '%PDF-') return 'application/pdf'
  if (data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')))
    return 'image/png'
  if (data.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex')))
    return 'image/jpeg'
}

createServer(async (request, response) => {
  const send = (status: number, body: unknown) => {
    response.writeHead(status, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    })
    response.end(JSON.stringify(body))
  }
  try {
    const url = new URL(request.url ?? '/', 'http://localhost')
    for (const [id, upload] of uploads)
      if (upload.expires <= Date.now()) uploads.delete(id)
    if (request.method === 'GET' && url.pathname === '/api/email') {
      const address = email.safeParse(url.searchParams.get('email'))
      if (!address.success)
        return send(400, { message: 'Enter a valid email address' })
      return send(200, { available: !taken.has(address.data.toLowerCase()) })
    }
    if (request.method === 'POST' && url.pathname === '/api/uploads') {
      const category = categories.find(
        (value) => value === url.searchParams.get('category'),
      )
      if (!category)
        return send(400, { message: 'Select a valid document category' })
      const buffer = await readBody(request, MAX_BYTES)
      if (!buffer) return send(413, { message: 'The file exceeds 5 MB' })
      const file = metadata.safeParse({
        id: randomUUID(),
        name: url.searchParams.get('name'),
        size: buffer.length,
        type: signature(buffer),
      })
      if (!file.success || file.data.type !== request.headers['content-type'])
        return send(415, { message: 'Select a valid PDF, PNG, or JPEG file' })
      uploads.set(file.data.id, {
        file: file.data,
        category,
        expires: Date.now() + uploadLifetime,
      })
      return send(201, file.data)
    }
    if (
      request.method === 'DELETE' &&
      url.pathname.startsWith('/api/uploads/')
    ) {
      uploads.delete(url.pathname.slice('/api/uploads/'.length))
      return send(200, { removed: true })
    }
    if (request.method === 'POST' && url.pathname === '/api/submissions') {
      const key = request.headers['idempotency-key']
      if (typeof key !== 'string' || !/^[\da-f-]{36}$/i.test(key))
        return send(400, { message: 'Provide an idempotency key' })
      const buffer = await readBody(request, 64 * 1024)
      if (!buffer) return send(413, { message: 'Submission is too large' })
      let input: unknown
      try {
        input = JSON.parse(buffer.toString())
      } catch {
        return send(400, { message: 'Invalid JSON' })
      }
      const parsed = schema.safeParse(input)
      if (!parsed.success)
        return send(422, {
          message: 'Review the form and correct invalid fields',
        })
      const hash = createHash('sha256')
        .update(JSON.stringify(parsed.data))
        .digest('hex')
      const previous = submissions.get(key)
      if (previous)
        return previous.hash === hash
          ? send(200, { reference: previous.reference })
          : send(409, { message: 'This request key was already used' })
      const address = parsed.data.personal.email.toLowerCase()
      if (taken.has(address))
        return send(409, {
          message:
            'This email is already associated with an onboarding submission',
        })
      for (const [category, supplied] of Object.entries(
        parsed.data.documents,
      )) {
        if (!supplied) continue
        const stored = uploads.get(supplied.id)
        if (
          !stored ||
          stored.category !== category ||
          JSON.stringify(stored.file) !== JSON.stringify(supplied)
        )
          return send(422, {
            message:
              'An upload expired or changed. Return to Documents and upload it again.',
          })
      }
      const reference = 'ONB-' + randomUUID().slice(0, 8).toUpperCase()
      submissions.set(key, { hash, reference })
      taken.add(address)
      for (const file of Object.values(parsed.data.documents))
        if (file) uploads.delete(file.id)
      return send(201, { reference })
    }
    send(404, { message: 'Endpoint not found' })
  } catch {
    if (!response.headersSent && !response.destroyed)
      send(500, { message: 'The local API could not complete the request' })
  }
}).listen(port, '127.0.0.1', () =>
  console.log('Mock onboarding API listening on ' + port),
)
