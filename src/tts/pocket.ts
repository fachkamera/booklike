/*
 * Pocket TTS inference on onnxruntime-web.
 * Adapted from https://github.com/ken107/piper-browser-extension (MIT, (c) 2024 Sarsa Parilla).
 * Model: Kyutai Pocket TTS (CC BY 4.0).
 */
import * as ort from 'onnxruntime-web/wasm'
import { createTokenizer } from './sentencepiece'
import {
  TTS_DECODE_FRAMES,
  TTS_FADE_SECONDS,
  TTS_FIRST_DECODE_FRAMES,
  TTS_KEEP_SILENCE_SECONDS,
  TTS_SILENCE_LEVEL,
} from '../config'

type State = Record<string, ort.Tensor>

interface Manifest {
  sample_rate: number
  frame_rate: number
  latent_dim: number
  conditioning_dim: number
  temperature: number
  eos_threshold: number
  min_frames_before_eos: number
  tokens_per_second: number
  gen_seconds_padding: number
  max_tokens_per_chunk: number
  remove_semicolons?: boolean
  /** Characters the model wasn't trained on. */
  replace_characters?: Record<string, string> | null
  flow_layers: { heads: number; head_dim: number }[]
  mimi_states: { key: string; dtype: 'float32' | 'int64' | 'bool'; shape: number[] }[]
}

export interface PocketFiles {
  manifest: Uint8Array
  tokenizer: Uint8Array
  textEmbeddings: Uint8Array
  flowLmMain: Uint8Array
  flowLmFlow: Uint8Array
  mimiDecoder: Uint8Array
  voice: Uint8Array
}

export interface PocketTts {
  sampleRate: number
  /** Streams audio to `onAudio`. Resolves early once `isCancelled` returns true. */
  synthesize: (
    text: string,
    onAudio: (samples: Float32Array) => void,
    isCancelled: () => boolean,
  ) => Promise<void>
  /** Frees the memory of the model. */
  release: () => Promise<void>
}

const SHORT_TEXT_WORDS = 4

function decodeFloat16(bytes: Uint8Array): Float32Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  return Float32Array.from({ length: bytes.length / 2 }, (_, i) => {
    const half = view.getUint16(i * 2, true)
    const sign = half & 0x8000 ? -1 : 1
    const exponent = (half >> 10) & 0x1f
    const fraction = half & 0x3ff
    if (exponent === 0) return sign * fraction * 2 ** -24
    return sign * (1024 + fraction) * 2 ** (exponent - 25)
  })
}

function createVoiceState(layers: Manifest['flow_layers'], voice: Float32Array): State {
  const state: State = {}
  const frames = voice.length / layers.reduce((sum, { heads, head_dim }) => sum + 2 * heads * head_dim, 0)
  let read = 0
  layers.forEach(({ heads, head_dim }, i) => {
    const size = 2 * frames * heads * head_dim
    const cache = voice.slice(read, read + size)
    state[`cache_${i}`] = new ort.Tensor('float32', cache, [2, 1, frames, heads, head_dim])
    state[`offset_${i}`] = new ort.Tensor('int64', [BigInt(frames)], [1])
    read += size
  })
  return state
}

function createDecoderState(entries: Manifest['mimi_states']): State {
  const state: State = {}
  entries.forEach(({ key, dtype, shape }, i) => {
    const size = shape.reduce((a, b) => a * b, 1)
    const data =
      dtype === 'int64'
        ? new BigInt64Array(size)
        : dtype === 'bool'
          ? new Uint8Array(size).fill(key === 'first' ? 1 : 0)
          : new Float32Array(size)
    state[`mimi_${i}`] = new ort.Tensor(dtype, data, shape)
  })
  return state
}

function updateState(state: State, result: ort.InferenceSession.ReturnType): void {
  for (const name of Object.keys(state)) state[name] = result[`out_${name}`]
}

function gaussian(): number {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random())
}

/** Yields to the event loop so that queued cancel messages get handled. */
const breathe = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => {
      port1.close()
      resolve()
    }
    port2.postMessage(null)
  })

function pack(pieces: string[], fits: (s: string) => boolean, split: (s: string) => string[]): string[] {
  const out: string[] = []
  let current = ''
  for (const piece of pieces) {
    const joined = current ? `${current} ${piece}` : piece
    if (fits(joined)) {
      current = joined
      continue
    }
    if (current) out.push(current)
    current = ''
    if (fits(piece)) current = piece
    else out.push(...split(piece))
  }
  if (current) out.push(current)
  return out
}

function splitToFit(text: string, fits: (s: string) => boolean): string[] {
  return pack(text.split(/(?<=[,;:])\s+/), fits, (clause) => pack(clause.split(' '), fits, (word) => [word]))
}

/** Index range of `audio` that is louder than silence, padded by a small margin. */
function audibleRange(audio: Float32Array, sampleRate: number): [start: number, end: number] | null {
  let first = 0
  while (first < audio.length && Math.abs(audio[first]) < TTS_SILENCE_LEVEL) first++
  if (first === audio.length) return null
  let last = audio.length
  while (Math.abs(audio[last - 1]) < TTS_SILENCE_LEVEL) last--
  const margin = Math.floor(TTS_KEEP_SILENCE_SECONDS * sampleRate)
  return [Math.max(0, first - margin), Math.min(audio.length, last + margin)]
}

export async function loadPocketTts(files: PocketFiles, temperature?: number): Promise<PocketTts> {
  const md = JSON.parse(new TextDecoder().decode(files.manifest)) as Manifest
  const tokenize = createTokenizer(files.tokenizer)
  const embeddings = decodeFloat16(files.textEmbeddings)
  const create = (model: Uint8Array) =>
    ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' })
  const flowLmMain = await create(files.flowLmMain)
  const flowLmFlow = await create(files.flowLmFlow)
  const mimiDecoder = await create(files.mimiDecoder)

  const latentDim = md.latent_dim
  const noLatents = new ort.Tensor('float32', new Float32Array(0), [1, 0, latentDim])
  const noText = new ort.Tensor('float32', new Float32Array(0), [1, 0, md.conditioning_dim])
  const flowStart = new ort.Tensor('float32', [0], [1, 1])
  const flowEnd = new ort.Tensor('float32', [1], [1, 1])
  const noiseScale = Math.sqrt(temperature ?? md.temperature)
  const voiceState = createVoiceState(md.flow_layers, decodeFloat16(files.voice))

  function prepareText(text: string): string {
    let out = text.replace(/\s*[\u2013\u2014]\s*/g, ', ')
    for (const [from, to] of Object.entries(md.replace_characters ?? {})) out = out.replaceAll(from, to)
    out = out
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/([!?\u2026])\s*[,;:]/g, '$1')
    if (md.remove_semicolons) out = out.replaceAll(';', ',')
    out = out.replace(/\s+/g, ' ').trim()
    out = out.charAt(0).toUpperCase() + out.slice(1)
    return /[\p{L}\p{N}]$/u.test(out) ? out + '.' : out
  }

  async function synthesizeChunk(
    text: string,
    onAudio: (samples: Float32Array) => void,
    isCancelled: () => boolean,
  ): Promise<void> {
    const ids = tokenize(text)
    const isShort = text.split(' ').length <= SHORT_TEXT_WORDS
    const framesAfterEos = isShort ? 5 : 3
    const maxFrames = Math.ceil((ids.length / md.tokens_per_second + md.gen_seconds_padding) * md.frame_rate)
    const flowState = { ...voiceState }
    const mimiState = createDecoderState(md.mimi_states)

    const dim = md.conditioning_dim
    const textEmbeddings = new Float32Array(ids.length * dim)
    ids.forEach((id, i) => textEmbeddings.set(embeddings.subarray(id * dim, (id + 1) * dim), i * dim))
    updateState(
      flowState,
      await flowLmMain.run({
        sequence: noLatents,
        text_embeddings: new ort.Tensor('float32', textEmbeddings, [1, ids.length, dim]),
        ...flowState,
      }),
    )

    let sequence = new ort.Tensor('float32', new Float32Array(latentDim).fill(NaN), [1, 1, latentDim])
    let pending: Float32Array[] = []
    let decodeFrames = TTS_FIRST_DECODE_FRAMES
    let started = false
    let eosFrame = Infinity

    for (let frame = 0; frame < maxFrames; frame++) {
      const step = await flowLmMain.run({ sequence, text_embeddings: noText, ...flowState })
      updateState(flowState, step)
      const eos = (step.eos_logit.data as Float32Array)[0] > md.eos_threshold
      if (eos && eosFrame === Infinity && frame >= md.min_frames_before_eos) eosFrame = frame
      const isLast = frame >= eosFrame + framesAfterEos || frame === maxFrames - 1

      const noise = Float32Array.from({ length: latentDim }, () => gaussian() * noiseScale)
      const flow = await flowLmFlow.run({
        c: step.conditioning,
        s: flowStart,
        t: flowEnd,
        x: new ort.Tensor('float32', noise, [1, latentDim]),
      })
      const direction = flow.flow_dir.data as Float32Array
      const latent = noise.map((value, i) => value + direction[i])
      sequence = new ort.Tensor('float32', latent, [1, 1, latentDim])
      pending.push(latent)
      if (pending.length < decodeFrames && !isLast) continue

      const batch = new Float32Array(pending.length * latentDim)
      pending.forEach((l, i) => batch.set(l, i * latentDim))
      const decoded = await mimiDecoder.run({
        latent: new ort.Tensor('float32', batch, [1, pending.length, latentDim]),
        ...mimiState,
      })
      updateState(mimiState, decoded)
      pending = []

      const audio = decoded.audio.data as Float32Array
      const range = started && !isLast ? [0, audio.length] : audibleRange(audio, md.sample_rate)
      if (range) {
        const samples = audio.slice(started ? 0 : range[0], isLast ? range[1] : audio.length)
        const fade = Math.min(samples.length, Math.floor(TTS_FADE_SECONDS * md.sample_rate))
        for (let i = 0; i < fade; i++) {
          if (!started) samples[i] *= i / fade
          if (isLast) samples[samples.length - 1 - i] *= i / fade
        }
        onAudio(samples)
        started = true
        decodeFrames = TTS_DECODE_FRAMES
      }
      await breathe()
      if (isLast || isCancelled()) return
    }
  }

  return {
    sampleRate: md.sample_rate,
    async synthesize(text, onAudio, isCancelled) {
      const fits = (s: string) => tokenize(s).length <= md.max_tokens_per_chunk
      for (const chunk of splitToFit(prepareText(text), fits)) {
        if (isCancelled()) return
        await synthesizeChunk(chunk, onAudio, isCancelled)
      }
    },
    async release() {
      await Promise.all([flowLmMain.release(), flowLmFlow.release(), mimiDecoder.release()])
    },
  }
}
