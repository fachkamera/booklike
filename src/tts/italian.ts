import {
  CLOCK,
  createAbbreviations,
  createReader,
  DATE,
  DOTTED,
  MINUS,
  normalizeDigits,
  NUMBER,
  RANGE,
  replaceMeasures,
  romanValue,
  SCORE,
  tidy,
  type Form,
} from './spelling.ts'

const ONES =
  'zero uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove'.split(
    ' ',
  )
const TENS = '- - venti trenta quaranta cinquanta sessanta settanta ottanta novanta'.split(' ')
const MONTHS =
  'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ')
const ORDINALS = 'primo secondo terzo quarto quinto sesto settimo ottavo nono decimo'.split(' ')
const LARGE: [number, string, string][] = [
  [1e12, 'bilione', 'bilioni'],
  [1e9, 'miliardo', 'miliardi'],
  [1e6, 'milione', 'milioni'],
]
const MAGNITUDE = 'mila|milion[ei]|miliard[oi]|bilion[ei]'

const abbreviations = createAbbreviations([
  ['a\\.\\s?C\\.', 'avanti Cristo'],
  ['d\\.\\s?C\\.', 'dopo Cristo'],
  ['(?:p|per)\\.?\\s?es\\.', 'per esempio'],
  ['ecc\\.', 'eccetera'],
  ['ca\\.', 'circa'],
  ['sig\\.ra', 'signora'],
  ['Sig\\.ra', 'Signora'],
  ['[sS]ig\\.', 'signor'],
  ['[dD]ott\\.ssa', 'dottoressa'],
  ['[dD]ott\\.', 'dottor'],
  ['[pP]rof\\.', 'professor'],
  ['sec\\.', 'secolo'],
  ['mln\\.?(?!\\p{L})', 'milioni'],
  ['mld\\.?(?!\\p{L})', 'miliardi'],
  ['[nN]\\.\\s?(?=\\d)', 'numero '],
])

const UNITS: Record<string, [one: string, many: string]> = {
  '%': ['per cento', 'per cento'],
  '€': ['euro', 'euro'],
  $: ['dollaro', 'dollari'],
  R$: ['real', 'real'],
  '£': ['sterlina', 'sterline'],
  '°C': ['grado Celsius', 'gradi Celsius'],
  '°': ['grado', 'gradi'],
  'km/h': ['chilometro orario', 'chilometri orari'],
  'km²': ['chilometro quadrato', 'chilometri quadrati'],
  'm²': ['metro quadrato', 'metri quadrati'],
  km: ['chilometro', 'chilometri'],
  cm: ['centimetro', 'centimetri'],
  mm: ['millimetro', 'millimetri'],
  m: ['metro', 'metri'],
  kg: ['chilo', 'chili'],
  g: ['grammo', 'grammi'],
}

const NOT_A_NOUN =
  /^(?:d[aei]|del(?:la|le|lo)?|al?|alla|e|o|in|nel(?:la)?|è|per|che|il|l[aeo]|i|gli|con|si|su|non|ha|fu|era|più|meno)$/
const MASCULINE_A = /^(?:\p{L}+(?:ema|amma|oma|ista))$/u
const IMPURE = /^(?:z|s[^aeiouàèéìòù]|gn|ps|x|y)/

const APOSTROPHE = /['\u2018\u2019](?=\d0(?!\d))/g
const CLOCK_DOT = /(?<=(?<!\p{L})(?:ore|alle|dalle)\s+)([01]?\d|2[0-4])\.([0-5]\d)(?!\.?\d)/giu
const FIRST_OF_MONTH = new RegExp(`(?<![\\d.,])1(?:[°º])?(?=\\s+(?:${MONTHS.join('|')}))`, 'giu')
const CENTURY =
  /(?<!\p{L})(?!I\s+secoli)([IVX]+)(?=(?:\s+(?:e|o|al)\s+(?:il\s+)?[IVX]+)?\s+secol[oi])|(?<=(?<!\p{L})secolo\s+)([IVX]+)(?!\p{L})/gu
const ORDINAL =
  /(?<![\p{L}\d.,])(\d{1,3})(?:([ºª])|(?<=(?<!\d)[1-3])°)(?=\s+\p{L}|[.,;:)]|$)(?!\s+C(?!\p{L}))/gu

function belowThousand(n: number): string {
  if (n >= 100) {
    const head = n >= 200 ? `${ONES[Math.floor(n / 100)]}cento` : 'cento'
    if (n % 100 === 0) return head
    const tail = belowThousand(n % 100)
    return (tail.startsWith('ott') ? head.slice(0, -1) : head) + tail
  }
  if (n < 20) return ONES[n]
  const tens = TENS[Math.floor(n / 10)]
  const one = n % 10
  if (one === 0) return tens
  return (one === 1 || one === 8 ? tens.slice(0, -1) : tens) + ONES[one]
}

/** "tre" carries an accent at the end of a compound. */
const accented = (words: string) => words.replace(/(?<=\p{L})tre$/u, 'tré')

function cardinal(n: number, form: Form = 'alone'): string {
  if (n === 1 && form !== 'alone') return form === 'f' ? 'una' : 'un'
  for (const [size, one, many] of LARGE) {
    if (n < size) continue
    const count = Math.floor(n / size)
    const rest = n % size
    return (count === 1 ? `un ${one}` : `${cardinal(count)} ${many}`) + (rest ? ` ${cardinal(rest)}` : '')
  }
  const count = Math.floor(n / 1000)
  const rest = n % 1000
  if (count === 0) return accented(belowThousand(n))
  const thousands = belowThousand(count).replace(/uno$/, 'un')
  return accented((count === 1 ? 'mille' : `${thousands}mila`) + (rest ? belowThousand(rest) : ''))
}

const { whole, amount } = createReader(ONES, cardinal, 'virgola', 'punto')

function ordinal(n: number, isFeminine: boolean): string {
  const words =
    ORDINALS[n - 1] ??
    (/[36]$/.test(String(n)) && n > 20
      ? `${cardinal(n).replace('é', 'e')}esimo`
      : `${cardinal(n).slice(0, -1)}esimo`)
  return isFeminine ? words.replace(/o$/, 'a') : words
}

function beforeNoun(digits: string, next: string): string {
  if (digits !== '1' || !next || NOT_A_NOUN.test(next)) return amount(digits)
  if (/a$|zione$|sione$|tà$/.test(next) && !MASCULINE_A.test(next)) return 'una'
  return IMPURE.test(next) ? 'uno' : 'un'
}

function time(hour: string, minute: string): string {
  return cardinal(Number(hour), 'f') + (Number(minute) ? ` e ${cardinal(Number(minute))}` : '')
}

function measure(digits: string, magnitude: string | undefined, unit: string): string {
  const [one, many] = UNITS[unit]
  if (magnitude === 'mila') return `${amount(digits)}mila ${many}`
  if (magnitude) return `${amount(digits, 'm')} ${magnitude} di ${many}`
  const [integer, fraction] = digits.split(/[.,]/)
  const isPrice = /[€$£]/.test(unit) && fraction?.length === 2
  const name = digits === '1' || (isPrice && integer === '1') ? one : many
  const form = unit === '%' ? 'alone' : unit === '£' ? 'f' : 'm'
  if (!isPrice) return `${amount(digits, form)} ${name}`
  const cents = Number(fraction)
  if (Number(integer) === 0) return `${cardinal(cents, 'm')} centesim${cents > 1 ? 'i' : 'o'}`
  return `${whole(integer, form)} ${name}${cents ? ` e ${cardinal(cents)}` : ''}`
}

/** Writes numbers and abbreviations in Italian text the way they are spoken. */
export function spellItalian(text: string): string {
  let out = normalizeDigits(abbreviations(text), '.\u00a0\u202f')
    .replace(APOSTROPHE, '')
    .replace(DATE, (match: string, day: string, _: string, month: string, year: string) => {
      const name = MONTHS[Number(month) - 1]
      if (!name || Number(day) < 1 || Number(day) > 31) return match
      return `${Number(day) === 1 ? 'primo' : cardinal(Number(day))} ${name} ${whole(year)}`
    })
    .replace(FIRST_OF_MONTH, 'primo')
    .replace(CLOCK_DOT, (_, hour: string, minute: string) => time(hour, minute))
    .replace(CLOCK, (_, hour: string, minute: string) => time(hour, minute))
    .replace(SCORE, '$1 a $2')
    .replace(MINUS, 'meno ')
    .replace(RANGE, ' a ')
    .replace(CENTURY, (_, before?: string, after?: string) => ordinal(romanValue((before ?? after)!), false))
    .replace(ORDINAL, (match: string, digits: string, sign?: string) =>
      Number(digits) ? ordinal(Number(digits), sign === 'ª') : match,
    )
  out = replaceMeasures(out, MAGNITUDE, measure)
    .replace(DOTTED, ' punto ')
    .replace(NUMBER, (_, digits: string, next?: string) => ` ${beforeNoun(digits, next ?? '')} `)
  return tidy(out).replace(/(?<!\p{L})una\s+(?=[aeiou])/gu, "un'")
}
