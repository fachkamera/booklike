/** Spoken spelling of words the speech model mispronounces. */
const RESPELLINGS: Record<string, string> = {
  LaTeX: 'Lah-tek',
  OpenAI: 'Open A I',
  PostgreSQL: 'Postgres Q L',
  iPhone: 'I phone',
  iPhones: 'I phones',
}

const WORDS = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${Object.keys(RESPELLINGS).join('|')})(?![\\p{L}\\p{N}])`,
  'gu',
)

export function respell(text: string): string {
  return text.replace(WORDS, (word) => RESPELLINGS[word])
}
