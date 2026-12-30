type CountTokens = (text: string) => number

function pack(pieces: string[], count: CountTokens, limit: number): string[] {
  const out: string[] = []
  for (const piece of pieces) {
    const joined = out.length ? `${out[out.length - 1]} ${piece}` : piece
    if (out.length && count(joined) <= limit) out[out.length - 1] = joined
    else out.push(piece)
  }
  return out
}

/** Packs into as few chunks as possible, of similar size so that no stray word is left over. */
function packEvenly(pieces: string[], count: CountTokens, max: number): string[] {
  let best = pack(pieces, count, max)
  let low = 1
  let high = max
  while (low < high) {
    const limit = Math.floor((low + high) / 2)
    const chunks = pack(pieces, count, limit)
    if (chunks.length === best.length) {
      best = chunks
      high = limit
    } else low = limit + 1
  }
  return best
}

/**
 * Splits text into chunks of at most `max` tokens, at commas and the like where possible.
 * A single clause may have up to `maxClause` tokens before it is cut.
 */
export function splitToFit(text: string, count: CountTokens, max: number, maxClause = max): string[] {
  const out: string[] = []
  let clauses: string[] = []
  const flush = () => {
    out.push(...packEvenly(clauses, count, max))
    clauses = []
  }
  for (const clause of text.split(/(?<=[,;:]["')\]»]*)\s+/)) {
    if (count(clause) <= max) {
      clauses.push(clause)
      continue
    }
    flush()
    if (count(clause) <= maxClause) out.push(clause)
    else out.push(...packEvenly(clause.split(' '), count, max))
  }
  flush()
  return out
}
