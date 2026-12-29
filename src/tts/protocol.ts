import type { SpanishCurrencies } from './languages/spanishCurrency'
import type { TtsLanguage } from '../config'

export const TTS_PORT = 'booklike-tts'

export interface SpokenSentence {
  text: string
  endsBlock: boolean
}

export interface SpeechOptions {
  lang: TtsLanguage
  isRaw: boolean
  currencies?: SpanishCurrencies
}

export type ReaderToPlayer =
  | ({ type: 'start'; sentences: SpokenSentence[]; index: number } & SpeechOptions)
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'stop' }

export type PlayerToReader =
  | { type: 'progress'; loaded: number; total: number }
  | { type: 'sentence'; index: number }
  | { type: 'position'; index: number; fraction: number }
  | { type: 'ended' }
  | { type: 'interrupted' }
  | { type: 'error'; message: string }

export type PlayerToWorker =
  ({ type: 'speak'; job: number; text: string } & SpeechOptions) | { type: 'cancel' }

export type WorkerToPlayer =
  | { type: 'progress'; loaded: number; total: number }
  | { type: 'audio'; job: number; samples: Float32Array<ArrayBuffer>; sampleRate: number }
  | { type: 'spoken'; job: number }
  | { type: 'error'; job: number; message: string }
