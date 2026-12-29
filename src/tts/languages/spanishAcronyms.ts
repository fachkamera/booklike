import { TTS_ACRONYM_MAX_LETTERS } from '../../config.ts'

const LETTER_NAMES: Record<string, string> = {
  A: 'a',
  B: 'be',
  C: 'ce',
  D: 'de',
  E: 'e',
  F: 'efe',
  G: 'ge',
  H: 'hache',
  I: 'i',
  J: 'jota',
  K: 'ka',
  L: 'ele',
  M: 'eme',
  N: 'ene',
  Ñ: 'eñe',
  O: 'o',
  P: 'pe',
  Q: 'cu',
  R: 'erre',
  S: 'ese',
  T: 'te',
  U: 'u',
  V: 'uve',
  W: 'doble u',
  X: 'equis',
  Y: 'i griega',
  Z: 'zeta',
}

const VOWEL = '[AEIOU]'
const CONSONANT = '[B-DF-HJ-NP-TV-ZÑ]'
const WORD_START = `(?:[BCFGP][LR]|[DT]R|CH|LL|PS|QU|${CONSONANT})`
const WORD_END = '(?:R?[BCDFGJKLMNPRSTXYZ])'
const PRONOUNCEABLE = new RegExp(`^${WORD_START}?${VOWEL}+(?:${CONSONANT}{1,2}${VOWEL}+)*${WORD_END}?$`)
const ROMAN = /^[IVX]+$/
const ACRONYM = new RegExp(
  `(?<![\\p{L}\\p{N}])([A-ZÑ]{2,${TTS_ACRONYM_MAX_LETTERS}})s?(?![\\p{L}\\p{N}])`,
  'gu',
)

/** Spells out Spanish acronyms that can't be read as a word: "EPM" becomes "e-pe-eme", "ONU" stays. */
export function spellSpanishAcronyms(text: string): string {
  return text.replace(ACRONYM, (match, acronym: string) =>
    PRONOUNCEABLE.test(acronym) || ROMAN.test(acronym)
      ? match
      : Array.from(acronym, (letter) => LETTER_NAMES[letter]).join('-'),
  )
}
