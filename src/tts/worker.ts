import * as ort from 'onnxruntime-web/wasm'
import { loadPocketTts, type PocketFiles, type PocketTts } from './pocket'
import type { PlayerToWorker, SpeechOptions, WorkerToPlayer } from './protocol'
import { toSpoken } from './languages'
import { createStretcher } from './stretch'
import {
  TTS_MODEL_CACHE,
  TTS_MODELS,
  TTS_SPEED,
  TTS_THREADS,
  type TtsLanguage,
  type TtsModel,
} from '../config'

ort.env.wasm.numThreads = self.crossOriginIsolated ? TTS_THREADS : 1
ort.env.wasm.wasmPaths = {
  wasm: new URL('ort.wasm', self.location.href).href,
  mjs: new URL('ort.mjs', self.location.href).href,
}

const send = (msg: WorkerToPlayer, transfer: Transferable[] = []) => self.postMessage(msg, { transfer })

async function download(url: string, onBytes: (count: number) => void): Promise<Uint8Array<ArrayBuffer>> {
  const res = await fetch(url)
  if (!res.ok || !res.body) throw new Error(`Voice download failed (${res.status})`)
  const parts: Uint8Array<ArrayBuffer>[] = []
  const reader = res.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    onBytes(value.length)
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer())
}

async function openModelCache(): Promise<Cache> {
  for (const key of await caches.keys()) if (key !== TTS_MODEL_CACHE) await caches.delete(key)
  const cache = await caches.open(TTS_MODEL_CACHE)
  const current = new Set(
    Object.values<TtsModel>(TTS_MODELS).flatMap(({ base, files }) =>
      Object.values(files).map(({ name }) => base + name),
    ),
  )
  for (const request of await cache.keys()) if (!current.has(request.url)) await cache.delete(request)
  return cache
}

async function loadEngine(lang: TtsLanguage): Promise<PocketTts> {
  const { base, files, temperature }: TtsModel = TTS_MODELS[lang]
  const cache = await openModelCache()
  const total = Object.values(files).reduce((sum, { bytes }) => sum + bytes, 0)
  let loaded = 0
  const entries = await Promise.all(
    Object.entries(files).map(async ([key, { name, bytes }]) => {
      const url = base + name
      const cached = await cache.match(url)
      if (cached) {
        loaded += bytes
        return [key, new Uint8Array(await cached.arrayBuffer())] as const
      }
      const data = await download(url, (count) => {
        loaded += count
        send({ type: 'progress', loaded, total })
      })
      if (data.length !== bytes) throw new Error(`Voice download incomplete (${name})`)
      await cache.put(url, new Response(data))
      return [key, data] as const
    }),
  )
  const tokenizer = new Uint8Array(
    await (await fetch(new URL(`tokenizer.${lang}.model`, self.location.href))).arrayBuffer(),
  )
  return loadPocketTts({ ...Object.fromEntries(entries), tokenizer } as PocketFiles, temperature)
}

let engine: Promise<PocketTts> | null = null
let engineLang: TtsLanguage | null = null

/** Keeps only one language in memory. */
async function getEngine(lang: TtsLanguage): Promise<PocketTts> {
  if (engine && engineLang !== lang) {
    const previous = engine
    engine = null
    await previous.then((tts) => tts.release()).catch(() => undefined)
  }
  engineLang = lang
  engine ??= loadEngine(lang)
  return engine.catch((err: unknown) => {
    engine = null
    throw err
  })
}

let currentJob = 0
let queue = Promise.resolve()

async function speak(job: number, text: string, { lang, isRaw, currencies }: SpeechOptions): Promise<void> {
  if (job !== currentJob) return
  try {
    const { sampleRate, synthesize } = await getEngine(lang)
    const isCancelled = () => job !== currentJob
    const started = performance.now()
    let count = 0
    const stretcher = createStretcher(TTS_SPEED, sampleRate)
    const emit = (samples: Float32Array<ArrayBuffer>) => {
      if (isCancelled() || !samples.length) return
      count += samples.length
      send({ type: 'audio', job, samples, sampleRate }, [samples.buffer])
    }
    await synthesize(
      isRaw ? text : toSpoken[lang](text, currencies),
      (samples) => emit(stretcher.push(samples)),
      isCancelled,
    )
    emit(stretcher.flush())
    if (isCancelled()) return
    const seconds = (performance.now() - started) / 1000
    // eslint-disable-next-line no-console
    console.debug(`[tts] ${(count / sampleRate / seconds || 0).toFixed(1)}x real time: ${text}`)
    send({ type: 'spoken', job })
  } catch (err) {
    if (job === currentJob) send({ type: 'error', job, message: String(err) })
  }
}

self.onmessage = ({ data }: MessageEvent<PlayerToWorker>) => {
  if (data.type === 'cancel') {
    currentJob = 0
    return
  }
  const { job, text } = data
  currentJob = job
  queue = queue.then(() => speak(job, text, data))
}
