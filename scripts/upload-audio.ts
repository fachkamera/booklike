// Uploads the transcoded pronunciations to the R2 bucket they are served from:
//
//   node scripts/upload-audio.ts             # upload whatever is missing
//   node scripts/upload-audio.ts --dry-run   # report what would be uploaded
//
// Needs .cache/audio-opus/ from scripts/build-audio.ts and R2 credentials in .env:
//
//   R2_ACCOUNT_ID=...
//   R2_ACCESS_KEY_ID=...
//   R2_SECRET_ACCESS_KEY=...
//
// Object keys are the filenames decoded back to words, so `%50olish.opus` is stored as
// `v1/en/Polish.opus` — see outName() for why the local files are encoded at all. Existing
// keys are listed first, so re-running only uploads what changed.

import { readdirSync, readFileSync } from 'node:fs'
import { nameToWord } from './audio-index.ts'
import { listObjects, putObject } from './r2.ts'

const BUCKET = 'booklike-audio'
const SOURCE_DIR = '.cache/audio-opus'

const PREFIX = 'v1/en'

/** Recordings never change under a given key, so they may be cached indefinitely. */
const CACHE_CONTROL = 'public, max-age=31536000, immutable'

const CONTENT_TYPE = 'audio/ogg'

/** Parallel uploads. R2 is not the bottleneck; request latency is. */
const CONCURRENCY = 32

const files = readdirSync(SOURCE_DIR).filter((f) => f.endsWith('.opus'))
process.stderr.write(`${files.length.toLocaleString()} local files\nlisting bucket…\n`)
const have = await listObjects(BUCKET, `${PREFIX}/`)

const pending = files.filter((f) => !have.has(`${PREFIX}/${nameToWord(f)}.opus`))
const bytes = pending.reduce((n, f) => n + readFileSync(`${SOURCE_DIR}/${f}`).byteLength, 0)
process.stderr.write(
  `${have.size.toLocaleString()} already in bucket, ` +
    `${pending.length.toLocaleString()} to upload (${(bytes / 1048576).toFixed(0)} MB)\n`,
)

if (process.argv.includes('--dry-run')) process.exit(0)

let done = 0
let failed = 0
const started = Date.now()
const queue = [...pending]
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    let file
    while ((file = queue.shift())) {
      const key = `${PREFIX}/${nameToWord(file)}.opus`
      try {
        await putObject(BUCKET, key, readFileSync(`${SOURCE_DIR}/${file}`), {
          'content-type': CONTENT_TYPE,
          'cache-control': CACHE_CONTROL,
        })
        done++
      } catch (err) {
        failed++
        process.stderr.write(`\n  ${key}: ${err instanceof Error ? err.message : String(err)}\n`)
      }
      if ((done + failed) % 500 === 0) {
        const rate = done / ((Date.now() - started) / 1000)
        process.stderr.write(
          `  ${done.toLocaleString()}/${pending.length.toLocaleString()} at ${rate.toFixed(0)}/s\r`,
        )
      }
    }
  }),
)

process.stderr.write(
  `\n${done.toLocaleString()} uploaded, ${failed.toLocaleString()} failed` +
    (failed ? ' — re-run to retry\n' : '\n'),
)
if (failed) process.exit(1)
