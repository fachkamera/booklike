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
  SCORE,
  tidy,
  type Form,
} from './shared.ts'
import { TTS_YEAR_MIN } from '../../config.ts'

const ONES =
  'nul een twee drie vier vijf zes zeven acht negen tien elf twaalf dertien veertien vijftien zestien zeventien achttien negentien'.split(
    ' ',
  )
const TENS = '- - twintig dertig veertig vijftig zestig zeventig tachtig negentig'.split(' ')
const MONTHS =
  'januari februari maart april mei juni juli augustus september oktober november december'.split(' ')
const LARGE: [number, string][] = [
  [1e12, 'biljoen'],
  [1e9, 'miljard'],
  [1e6, 'miljoen'],
]
const MAGNITUDE = 'duizend|miljoen|miljard|biljoen'

const abbreviations = createAbbreviations([
  ['d\\.w\\.z\\.', 'dat wil zeggen'],
  ['o\\.a\\.', 'onder andere'],
  ['m\\.b\\.t\\.', 'met betrekking tot'],
  ['i\\.v\\.m\\.', 'in verband met'],
  ['t\\.o\\.v\\.', 'ten opzichte van'],
  ['m\\.a\\.w\\.', 'met andere woorden'],
  ['v\\.Chr\\.', 'voor Christus'],
  ['n\\.Chr\\.', 'na Christus'],
  ['t/m(?!\\p{L})', 'tot en met'],
  ['bijv\\.', 'bijvoorbeeld'],
  ['bv\\.', 'bijvoorbeeld'],
  ['enz\\.', 'enzovoort'],
  ['etc\\.', 'et cetera'],
  ['ca\\.', 'circa'],
  ['resp\\.', 'respectievelijk'],
  ['[dD]hr\\.', 'de heer'],
  ['[mM]evr\\.', 'mevrouw'],
  ['[dD]r\\.', 'dokter'],
  ['[pP]rof\\.', 'professor'],
  ['[nN]r\\.', 'nummer'],
  ['mln\\.?(?!\\p{L})', 'miljoen'],
  ['(?:mld|mrd)\\.?(?!\\p{L})', 'miljard'],
])

const UNITS: Record<string, string> = {
  '%': 'procent',
  '€': 'euro',
  $: 'dollar',
  R$: 'real',
  '£': 'pond',
  '°C': 'graden Celsius',
  '°': 'graden',
  'km/h': 'kilometer per uur',
  'km²': 'vierkante kilometer',
  'm²': 'vierkante meter',
  km: 'kilometer',
  cm: 'centimeter',
  mm: 'millimeter',
  m: 'meter',
  kg: 'kilo',
  g: 'gram',
}

const APOSTROPHE = /['\u2018\u2019](?=\d0(?!\d))/g
const KM_PER_HOUR = /(?<=\d\s?)km\/u(?:ur)?(?!\p{L})/gu
const ROUND_PRICE = /(?<=\d),[-\u2013]+/g
const CLOCK_HOUR = /(?<![\d:.,])([01]?\d|2[0-4])[:.]([0-5]\d)\s?(?:uur|u)(?!\p{L})/gu
const DECADE = /(?<![\p{L}\d.,])(\d+)er(?=s?(?!\p{L}))/gu
const ORDINAL = /(?<![\p{L}\d.,])(\d+)(?:ste|de|e)(?!\p{L})/gu
const COMPOUND = /(?<![\p{L}\d.,])(\d+)-(?=(?:jarig|daags|voudig|koppig|procent)\p{L}*)/giu

function belowHundred(n: number): string {
  if (n < 20) return ONES[n]
  const one = n % 10
  const tens = TENS[Math.floor(n / 10)]
  if (one === 0) return tens
  return `${ONES[one]}${one === 2 || one === 3 ? 'ën' : 'en'}${tens}`
}

function hundreds(count: number, rest: number): string {
  return `${count === 1 ? '' : belowHundred(count)}honderd${rest ? belowHundred(rest) : ''}`
}

/** Four-digit numbers are mostly spoken in hundreds: "negentienhonderd…". */
function cardinal(n: number, form: Form = 'alone'): string {
  if (n === 1 && form !== 'alone') return 'één'
  for (const [size, name] of LARGE) {
    if (n < size) continue
    const rest = n % size
    return `${cardinal(Math.floor(n / size), 'm')} ${name}${rest ? ` ${cardinal(rest)}` : ''}`
  }
  if (n < 100) return belowHundred(n)
  if (n < 1000 || (n >= TTS_YEAR_MIN && n < 2000)) return hundreds(Math.floor(n / 100), n % 100)
  const count = Math.floor(n / 1000)
  const rest = n % 1000
  return `${count === 1 ? '' : cardinal(count)}duizend${rest ? ` ${cardinal(rest)}` : ''}`
}

const { whole, amount } = createReader(ONES, (n, form) => cardinal(n, form), 'komma', 'punt')

const spoken = (digits: string) => (digits === '1' ? 'één' : amount(digits))

function ordinal(n: number): string {
  const last = n % 100
  const words = cardinal(n)
  if (last === 1) return `${words.slice(0, -3)}eerste`
  if (last === 3) return `${words.slice(0, -4)}derde`
  if (last === 8 || last === 0 || last > 19) return `${words}ste`
  return `${words}de`
}

function time(hour: string, minute: string): string {
  return `${cardinal(Number(hour), 'm')} uur${Number(minute) ? ` ${cardinal(Number(minute))}` : ''}`
}

function measure(digits: string, magnitude: string | undefined, unit: string): string {
  const name = UNITS[unit]
  if (magnitude) return `${spoken(digits)} ${magnitude} ${name}`
  const [integer, fraction] = digits.split(/[.,]/)
  if (!/[€$£]/.test(unit) || fraction?.length !== 2)
    return `${spoken(digits)} ${digits === '1' ? name.replace('graden', 'graad') : name}`
  const cents = Number(fraction)
  if (Number(integer) === 0) return `${spoken(String(cents))} cent`
  return `${whole(integer, 'm')} ${name}${cents ? ` ${cardinal(cents)}` : ''}`
}

/** Writes numbers and abbreviations in Dutch text the way they are spoken. */
export function spellDutch(text: string): string {
  let out = normalizeDigits(abbreviations(text), '.\u00a0\u202f')
    .replace(APOSTROPHE, '')
    .replace(KM_PER_HOUR, 'km/h')
    .replace(ROUND_PRICE, '')
    .replace(DATE, (match: string, day: string, _: string, month: string, year: string) => {
      const name = MONTHS[Number(month) - 1]
      if (!name || Number(day) < 1 || Number(day) > 31) return match
      return `${cardinal(Number(day), 'm')} ${name} ${whole(year)}`
    })
    .replace(CLOCK_HOUR, (_, hour: string, minute: string) => time(hour, minute))
    .replace(CLOCK, (_, hour: string, minute: string) => time(hour, minute))
    .replace(SCORE, '$1 tegen $2')
    .replace(MINUS, 'min ')
    .replace(RANGE, ' tot ')
    .replace(DECADE, (_, digits: string) => `${whole(digits)}er`)
    .replace(ORDINAL, (_, digits: string) => ordinal(Number(digits)))
    .replace(COMPOUND, (_, digits: string) => whole(digits))
  out = replaceMeasures(out, MAGNITUDE, measure)
    .replace(DOTTED, ' punt ')
    .replace(NUMBER, (_, digits: string) => ` ${spoken(digits)} `)
  return tidy(out)
}
