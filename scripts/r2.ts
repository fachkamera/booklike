// Minimal R2 client for the upload scripts: SigV4 signing, listing and single-request uploads.

import { createHash, createHmac } from 'node:crypto'
import { env } from './audio-index.ts'

const MAX_RETRIES = 4

/** R2 ignores the region but SigV4 requires one. */
const REGION = 'auto'
const SERVICE = 's3'

function credentials(): { accountId: string; accessKeyId: string; secretAccessKey: string } {
  const accountId = env('R2_ACCOUNT_ID')
  const accessKeyId = env('R2_ACCESS_KEY_ID')
  const secretAccessKey = env('R2_SECRET_ACCESS_KEY')
  if (!accountId || !accessKeyId || !secretAccessKey) {
    process.stderr.write('missing R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY in .env\n')
    process.exit(1)
  }
  return { accountId, accessKeyId, secretAccessKey }
}

const { accountId, accessKeyId, secretAccessKey } = credentials()
const HOST = `${accountId}.r2.cloudflarestorage.com`

const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')
const hmac = (key: Buffer | string, data: string) => createHmac('sha256', key).update(data).digest()

/** S3 signs the path with RFC 3986 escaping, and does not escape the separators. */
function encodePath(key: string): string {
  return key
    .split('/')
    .map((segment) =>
      encodeURIComponent(segment).replace(
        /[!'()*]/g,
        (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
      ),
    )
    .join('/')
}

interface SignedRequest {
  bucket: string
  method: 'PUT' | 'GET'
  key?: string
  query?: Record<string, string>
  body?: Buffer
  headers?: Record<string, string>
}

function sign({ bucket, method, key = '', query = {}, body, headers = {} }: SignedRequest): {
  url: string
  headers: Record<string, string>
} {
  const now = new Date()
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const dateStamp = amzDate.slice(0, 8)
  const payloadHash = sha256(body ?? '')

  const path = `/${bucket}${key ? `/${encodePath(key)}` : ''}`
  const canonicalQuery = Object.keys(query)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(query[k])}`)
    .join('&')

  const all: Record<string, string> = {
    ...headers,
    host: HOST,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  }
  const names = Object.keys(all)
    .map((n) => n.toLowerCase())
    .sort()
  const canonicalHeaders = names
    .map((n) => `${n}:${String(all[n] ?? all[n.toLowerCase()]).trim()}\n`)
    .join('')
  const signedHeaders = names.join(';')

  const canonicalRequest = [method, path, canonicalQuery, canonicalHeaders, signedHeaders, payloadHash].join(
    '\n',
  )

  const scope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canonicalRequest)].join('\n')

  let signing = hmac(`AWS4${secretAccessKey}`, dateStamp)
  signing = hmac(signing, REGION)
  signing = hmac(signing, SERVICE)
  signing = hmac(signing, 'aws4_request')
  const signature = createHmac('sha256', signing).update(stringToSign).digest('hex')

  all.Authorization =
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`

  return {
    url: `https://${HOST}${path}${canonicalQuery ? `?${canonicalQuery}` : ''}`,
    headers: all,
  }
}

/**
 * Entity references as R2 writes them into a listing. Apostrophes come back as `&#39;`, so
 * missing this leaves every `o'clock` looking absent and re-uploads it on every run.
 */
function unescapeXml(value: string): string {
  return value
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

/** Keys already in the bucket mapped to their ETag, which is the MD5 of the content for single-request uploads. */
export async function listObjects(bucket: string, prefix: string): Promise<Map<string, string>> {
  const objects = new Map<string, string>()
  let token: string | undefined
  do {
    const query: Record<string, string> = { 'list-type': '2', prefix, 'max-keys': '1000' }
    if (token) query['continuation-token'] = token
    const { url, headers } = sign({ bucket, method: 'GET', query })
    const res = await fetch(url, { headers })
    const xml = await res.text()
    if (!res.ok) {
      process.stderr.write(`list failed (${res.status}): ${xml.slice(0, 300)}\n`)
      process.exit(1)
    }
    for (const [, entry] of xml.matchAll(/<Contents>(.*?)<\/Contents>/gs)) {
      const key = /<Key>([^<]*)<\/Key>/.exec(entry)?.[1]
      const etag = /<ETag>([^<]*)<\/ETag>/.exec(entry)?.[1] ?? ''
      if (key) objects.set(unescapeXml(key), unescapeXml(etag).replaceAll('"', ''))
    }
    token = /<NextContinuationToken>([^<]*)<\/NextContinuationToken>/.exec(xml)?.[1]
    process.stderr.write(`  listed ${objects.size.toLocaleString()}\r`)
  } while (token)
  process.stderr.write('\n')
  return objects
}

export async function putObject(
  bucket: string,
  key: string,
  body: Buffer,
  objectHeaders: Record<string, string>,
): Promise<void> {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const { url, headers } = sign({
      bucket,
      method: 'PUT',
      key,
      body,
      headers: objectHeaders,
    })
    try {
      const res = await fetch(url, { method: 'PUT', headers, body: new Uint8Array(body) })
      if (res.ok) {
        void res.body?.cancel()
        return
      }
      const text = await res.text()
      if (res.status < 500 && res.status !== 429) throw new Error(`${res.status} ${text.slice(0, 200)}`)
      if (attempt === MAX_RETRIES) throw new Error(`${res.status} after ${MAX_RETRIES} attempts`)
    } catch (err) {
      if (attempt === MAX_RETRIES) throw err
    }
    await new Promise((r) => setTimeout(r, 500 * attempt))
  }
}
