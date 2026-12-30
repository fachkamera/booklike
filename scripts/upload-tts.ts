// Uploads the text-to-speech models to the R2 bucket they are served from:
//
//   node scripts/upload-tts.ts             # upload whatever is missing
//   node scripts/upload-tts.ts --dry-run   # report what would be uploaded
//
// Needs tts-models/<lang>/ and the R2 credentials described in upload-audio.ts. Only files listed
// in TTS_MODELS are uploaded. Published files are cached forever, so a changed file needs a new name.

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { TTS_MODELS, type TtsModel } from '../src/config.ts'
import { listObjects, putObject } from './r2.ts'

const BUCKET = 'booklike-tts'
const SOURCE_DIR = 'tts-models'
const PREFIX = 'v1'

/** Files never change under a given key, so they may be cached indefinitely. */
const CACHE_CONTROL = 'public, max-age=31536000, immutable'

/** Parallel uploads. Low because each body, up to 76 MB, is held in memory. */
const CONCURRENCY = 4

const fail = (message: string): never => {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

const files = Object.entries<TtsModel>(TTS_MODELS).flatMap(([lang, model]) =>
  Object.values(model.files).map(({ name, bytes }) => ({
    path: `${SOURCE_DIR}/${lang}/${name}`,
    key: `${PREFIX}/${lang}/${name}`,
    bytes,
  })),
)

const have = await listObjects(BUCKET, `${PREFIX}/`)
const pending: typeof files = []
for (const file of files) {
  const body = readFileSync(file.path)
  if (body.length !== file.bytes) fail(`${file.path}: ${body.length} bytes, config says ${file.bytes}`)
  const etag = have.get(file.key)
  if (etag === undefined) pending.push(file)
  else if (etag !== createHash('md5').update(body).digest('hex'))
    fail(`${file.key} is already published with other content, give the file a new name`)
}

const megabytes = pending.reduce((sum, { bytes }) => sum + bytes, 0) / 1048576
process.stderr.write(
  `${files.length - pending.length} already in bucket, ${pending.length} to upload (${megabytes.toFixed(0)} MB)\n`,
)

if (process.argv.includes('--dry-run')) {
  for (const { key } of pending) process.stderr.write(`  ${key}\n`)
  process.exit(0)
}

let failed = 0
const queue = [...pending]
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    let file
    while ((file = queue.shift())) {
      try {
        await putObject(BUCKET, file.key, readFileSync(file.path), {
          'content-type': file.key.endsWith('.json') ? 'application/json' : 'application/octet-stream',
          'cache-control': CACHE_CONTROL,
        })
        process.stderr.write(`  ${file.key}\n`)
      } catch (err) {
        failed++
        process.stderr.write(`  ${file.key}: ${err instanceof Error ? err.message : String(err)}\n`)
      }
    }
  }),
)

process.stderr.write(
  `${pending.length - failed} uploaded, ${failed} failed${failed ? ', re-run to retry' : ''}\n`,
)
if (failed) process.exit(1)
