import { TTS_STRETCH_SEARCH_SECONDS, TTS_STRETCH_SEGMENT_SECONDS } from '../config.ts'

export interface Stretcher {
  push: (samples: Float32Array) => Float32Array<ArrayBuffer>
  flush: () => Float32Array<ArrayBuffer>
}

/** Correlation is computed on every nth sample, which is accurate enough for speech. */
const STRIDE = 2

/** Changes the speed of streamed speech without changing its pitch (WSOLA). */
export function createStretcher(speed: number, sampleRate: number): Stretcher {
  const segment = Math.round(TTS_STRETCH_SEGMENT_SECONDS * sampleRate)
  const search = Math.round(TTS_STRETCH_SEARCH_SECONDS * sampleRate)
  let input = new Float32Array(0)
  let inputStart = 0
  let received = 0
  let produced = 0
  let tail: Float32Array | null = null

  function append(samples: Float32Array): void {
    const joined = new Float32Array(input.length + samples.length)
    joined.set(input)
    joined.set(samples, input.length)
    input = joined
  }

  function bestMatch(target: Float32Array, from: number, to: number): number {
    let best = from
    let bestScore = -Infinity
    for (let pos = from; pos <= to; pos++) {
      let dot = 0
      let energy = 1e-9
      for (let i = 0; i < segment; i += STRIDE) {
        const value = input[pos + i]
        dot += value * target[i]
        energy += value * value
      }
      const score = dot / Math.sqrt(energy)
      if (score > bestScore) {
        bestScore = score
        best = pos
      }
    }
    return best
  }

  function process(limit: number): Float32Array<ArrayBuffer> {
    const out: Float32Array[] = []
    while (produced < limit) {
      const ideal = Math.round(produced * speed) - inputStart
      if (ideal + search + 2 * segment > input.length) break
      const pos: number = tail ? bestMatch(tail, Math.max(0, ideal - search), ideal + search) : ideal
      const piece = input.slice(pos, pos + segment)
      if (tail) for (let i = 0; i < segment; i++) piece[i] += (tail[i] - piece[i]) * (1 - i / segment)
      out.push(piece)
      tail = input.slice(pos + segment, pos + 2 * segment)
      produced += segment
      const consumed = Math.max(0, Math.round(produced * speed) - inputStart - search)
      input = input.subarray(consumed)
      inputStart += consumed
    }
    const joined = new Float32Array(out.length * segment)
    out.forEach((piece, i) => joined.set(piece, i * segment))
    return joined
  }

  return {
    push(samples) {
      received += samples.length
      append(samples)
      return process(Infinity)
    },
    flush() {
      const length = Math.round(received / speed) - produced
      if (length <= 0) return new Float32Array(0)
      append(new Float32Array(search + 3 * segment))
      return process(produced + length).slice(0, length)
    },
  }
}
