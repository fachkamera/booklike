import { TTS_PORT, type PlayerToReader, type PlayerToWorker, type ReaderToPlayer } from './protocol'
import type { SpeechOptions, SpokenSentence, WorkerToPlayer } from './protocol'
import {
  TTS_BLOCK_PAUSE_SECONDS,
  TTS_BUFFER_SECONDS,
  TTS_IDLE_UNLOAD_MS,
  TTS_PREBUFFER_SECONDS,
  TTS_SENTENCE_PAUSE_SECONDS,
  TTS_START_DELAY_SECONDS,
  TTS_TICK_MS,
} from '../config'

interface Utterance {
  index: number
  start: number
  end: number | null
}

interface Session {
  port: chrome.runtime.Port
  options: SpeechOptions
  sentences: SpokenSentence[]
  audio: AudioContext
  next: number
  job: number | null
  synthesizing: Utterance | null
  scheduledUntil: number
  primed: boolean
  upcoming: Utterance[]
  playing: Utterance | null
}

const worker = new Worker('worker.js', { type: 'module' })
const toWorker = (msg: PlayerToWorker) => worker.postMessage(msg)
const ports = new Set<chrome.runtime.Port>()
let session: Session | null = null
let lastJob = 0
let unloadTimer: ReturnType<typeof setTimeout> | undefined

const reply = (port: chrome.runtime.Port, msg: PlayerToReader) => port.postMessage(msg)

function endSession(): void {
  if (!session) return
  void session.audio.close()
  session = null
  toWorker({ type: 'cancel' })
}

function fill(s: Session): void {
  if (s.job !== null || s.next >= s.sentences.length) return
  if (s.scheduledUntil - s.audio.currentTime > TTS_BUFFER_SECONDS) return
  s.job = ++lastJob
  s.synthesizing = null
  toWorker({ type: 'speak', job: s.job, text: s.sentences[s.next].text, ...s.options })
}

function tick(): void {
  const s = session
  if (!s) return
  const now = s.audio.currentTime
  const previous = s.playing
  while (s.upcoming.length && s.upcoming[0].start <= now) s.playing = s.upcoming.shift()!
  const { playing } = s
  if (playing && playing !== previous) reply(s.port, { type: 'sentence', index: playing.index })
  if (playing && playing.end !== null && s.audio.state === 'running') {
    const fraction = Math.min(1, (now - playing.start) / (playing.end - playing.start))
    reply(s.port, { type: 'position', index: playing.index, fraction })
  }
  fill(s)
  if (s.job === null && s.next >= s.sentences.length && now >= s.scheduledUntil) {
    const { port } = s
    endSession()
    reply(port, { type: 'ended' })
  }
}

setInterval(tick, TTS_TICK_MS)

function prime(s: Session): void {
  if (s.primed) return
  s.primed = true
  void s.audio.resume()
}

function schedule(s: Session, samples: Float32Array<ArrayBuffer>, sampleRate: number): void {
  const buffer = s.audio.createBuffer(1, samples.length, sampleRate)
  buffer.copyToChannel(samples, 0)
  const source = s.audio.createBufferSource()
  source.buffer = buffer
  source.connect(s.audio.destination)
  const earliest = s.audio.currentTime + TTS_START_DELAY_SECONDS
  if (s.scheduledUntil > 0 && s.scheduledUntil < earliest)
    // eslint-disable-next-line no-console
    console.warn(`[tts] buffer ran dry before sentence ${s.next}`)
  const start = Math.max(s.scheduledUntil, earliest)
  source.start(start)
  if (!s.synthesizing) {
    s.synthesizing = { index: s.next, start, end: null }
    s.upcoming.push(s.synthesizing)
  }
  s.scheduledUntil = start + buffer.duration
  if (s.scheduledUntil >= TTS_PREBUFFER_SECONDS) prime(s)
}

worker.onmessage = ({ data }: MessageEvent<WorkerToPlayer>) => {
  const s = session
  if (!s) return
  if (data.type === 'progress') {
    reply(s.port, data)
    return
  }
  if (data.job !== s.job) return
  if (data.type === 'audio') {
    schedule(s, data.samples, data.sampleRate)
  } else if (data.type === 'spoken') {
    if (s.synthesizing) s.synthesizing.end = s.scheduledUntil
    s.scheduledUntil += s.sentences[s.next].endsBlock ? TTS_BLOCK_PAUSE_SECONDS : TTS_SENTENCE_PAUSE_SECONDS
    s.next++
    s.job = null
    prime(s)
    fill(s)
  } else {
    endSession()
    reply(s.port, { type: 'error', message: data.message })
  }
}

worker.onerror = (e) => {
  const s = session
  endSession()
  if (s) reply(s.port, { type: 'error', message: e.message })
}

function start(
  port: chrome.runtime.Port,
  sentences: SpokenSentence[],
  index: number,
  options: SpeechOptions,
): void {
  const previous = session?.port
  endSession()
  if (previous && previous !== port) reply(previous, { type: 'interrupted' })
  session = {
    port,
    options,
    sentences,
    audio: new AudioContext(),
    next: index,
    job: null,
    synthesizing: null,
    scheduledUntil: 0,
    primed: false,
    upcoming: [],
    playing: null,
  }
  void session.audio.suspend()
  fill(session)
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== TTS_PORT) return
  clearTimeout(unloadTimer)
  ports.add(port)
  port.onMessage.addListener((msg: ReaderToPlayer) => {
    if (msg.type === 'start') {
      const { lang, isRaw, currencies } = msg
      start(port, msg.sentences, msg.index, { lang, isRaw, currencies })
    } else if (session?.port !== port) return
    else if (msg.type === 'pause') void session.audio.suspend()
    else if (msg.type === 'stop') endSession()
    else void session.audio.resume()
  })
  port.onDisconnect.addListener(() => {
    ports.delete(port)
    if (session?.port === port) endSession()
    if (ports.size === 0) unloadTimer = setTimeout(() => window.close(), TTS_IDLE_UNLOAD_MS)
  })
})
