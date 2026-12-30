/*
 * SentencePiece unigram tokenizer with byte fallback.
 * Adapted from https://github.com/Read-Aloud/piper-browser-extension/tree/pockettts (MIT, (c) 2024 Sarsa Parilla),
 * itself adapted from https://github.com/vlapky/pocket-tts-js (MIT, (c) 2026 vlapky).
 * License texts: THIRD_PARTY_LICENSES.txt
 */
const SPACE = '\u2581'
const UNK_PENALTY = 10
const BYTE_PIECE = /^<0x([0-9A-Fa-f]{2})>$/

interface Piece {
  text: string
  score: number
}

function readVarint(bytes: Uint8Array, start: number): [value: number, next: number] {
  let result = 0
  let factor = 1
  let i = start
  for (;;) {
    const b = bytes[i++]
    result += (b & 0x7f) * factor
    if ((b & 0x80) === 0) return [result, i]
    factor *= 128
  }
}

function* readFields(bytes: Uint8Array): Generator<{ field: number; data: Uint8Array }> {
  let i = 0
  while (i < bytes.length) {
    let tag: number
    ;[tag, i] = readVarint(bytes, i)
    const wire = tag & 7
    let end: number
    if (wire === 0) end = readVarint(bytes, i)[1]
    else if (wire === 1) end = i + 8
    else if (wire === 5) end = i + 4
    else if (wire === 2) {
      let len: number
      ;[len, i] = readVarint(bytes, i)
      end = i + len
    } else throw new Error(`Unsupported protobuf wire type ${wire}`)
    yield { field: tag >>> 3, data: bytes.subarray(i, end) }
    i = end
  }
}

function parsePieces(model: Uint8Array): Piece[] {
  const decoder = new TextDecoder()
  const pieces: Piece[] = []
  for (const { field, data } of readFields(model)) {
    if (field !== 1) continue
    const piece: Piece = { text: '', score: 0 }
    for (const inner of readFields(data)) {
      if (inner.field === 1) piece.text = decoder.decode(inner.data)
      else if (inner.field === 2)
        piece.score = new DataView(inner.data.buffer, inner.data.byteOffset, 4).getFloat32(0, true)
    }
    pieces.push(piece)
  }
  return pieces
}

export function createTokenizer(model: Uint8Array): (text: string) => number[] {
  const scores: number[] = []
  const pieceToId = new Map<string, number>()
  const byteToId = new Map<number, number>()
  let minScore = 0
  let maxPieceChars = 1
  parsePieces(model).forEach(({ text, score }, id) => {
    scores.push(score)
    pieceToId.set(text, id)
    minScore = Math.min(minScore, score)
    maxPieceChars = Math.max(maxPieceChars, Array.from(text).length)
    const byte = BYTE_PIECE.exec(text)
    if (byte) byteToId.set(parseInt(byte[1], 16), id)
  })
  const encoder = new TextEncoder()

  return (text) => {
    if (!text) return []
    const chars = Array.from(SPACE + text.replaceAll(' ', SPACE))
    const n = chars.length
    const best = new Float64Array(n + 1).fill(-Infinity)
    const backId = new Int32Array(n + 1).fill(-1)
    const backStart = new Int32Array(n + 1)
    best[0] = 0
    for (let i = 0; i < n; i++) {
      let candidate = ''
      for (let end = i + 1; end <= Math.min(n, i + maxPieceChars); end++) {
        candidate += chars[end - 1]
        const id = pieceToId.get(candidate)
        if (id === undefined || best[i] + scores[id] <= best[end]) continue
        best[end] = best[i] + scores[id]
        backId[end] = id
        backStart[end] = i
      }
      const unknown = best[i] + minScore - UNK_PENALTY
      if (unknown > best[i + 1]) {
        best[i + 1] = unknown
        backId[i + 1] = -1
        backStart[i + 1] = i
      }
    }
    const segments: number[][] = []
    for (let end = n; end > 0; end = backStart[end]) {
      if (backId[end] >= 0) segments.push([backId[end]])
      else
        segments.push(
          Array.from(encoder.encode(chars[end - 1]))
            .map((b) => byteToId.get(b))
            .filter((id) => id !== undefined),
        )
    }
    return segments.reverse().flat()
  }
}
