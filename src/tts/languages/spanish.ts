import { spellSpanishAcronyms } from './spanishAcronyms.ts'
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
} from './shared.ts'
import { CURRENCIES, CURRENCY_MARK, normalizeCurrencies, type SpanishCurrencies } from './spanishCurrency.ts'

const ONES =
  'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(
    ' ',
  )
const TENS = '- - - treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' ')
const HUNDREDS =
  '- ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos'.split(
    ' ',
  )
const MONTHS =
  'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ')
const ORDINALS = 'primero segundo tercero cuarto quinto sexto séptimo octavo noveno décimo'.split(' ')
const LARGE: [number, string, string][] = [
  [1e12, 'billón', 'billones'],
  [1e6, 'millón', 'millones'],
]
const MAGNITUDE = 'mil(?: millones)?|mill[oó]n(?:es)?|bill[oó]n(?:es)?'

const abbreviations = createAbbreviations([
  ['a\\.\\s?C\\.', 'antes de Cristo'],
  ['d\\.\\s?C\\.', 'después de Cristo'],
  ['p\\.\\s?ej\\.', 'por ejemplo'],
  ['E\\.?\\s?E\\.?\\s?U\\.?\\s?U(?![\\p{L}\\p{N}])\\.?', 'Estados Unidos'],
  ['etc\\.', 'etcétera'],
  ['aprox\\.', 'aproximadamente'],
  ['Sr\\.', 'señor'],
  ['Sra\\.', 'señora'],
  ['Dr\\.', 'doctor'],
  ['Dra\\.', 'doctora'],
  ['Ud\\.', 'usted'],
  ['Uds\\.', 'ustedes'],
  ['(?:[nN]\\.?[º°]|[nN]úm\\.)\\s?(?=\\d)', 'número '],
])

const UNITS: Record<string, [one: string, many: string, cent?: string] | undefined> = {
  '%': ['por ciento', 'por ciento'],
  '°C': ['grado Celsius', 'grados Celsius'],
  '°': ['grado', 'grados'],
  'km/h': ['kilómetro por hora', 'kilómetros por hora'],
  'km²': ['kilómetro cuadrado', 'kilómetros cuadrados'],
  'm²': ['metro cuadrado', 'metros cuadrados'],
  km: ['kilómetro', 'kilómetros'],
  cm: ['centímetro', 'centímetros'],
  mm: ['milímetro', 'milímetros'],
  m: ['metro', 'metros'],
  kg: ['kilogramo', 'kilogramos'],
  g: ['gramo', 'gramos'],
}

const NOT_A_NOUN =
  /^(?:de|del|al?|y|e|o|u|en|es|por|que|el|las?|los|más|menos|con|sin|se|su|para|como|fue|si|no)$/
const MASCULINE_A = /^(?:días?|mapas?|planetas?|\p{L}+(?:ema|ama|oma|ista)s?)$/u
const FEMININE =
  /^(?:\p{L}+as?|veces|vez|mujer(?:es)?|partes?|calles?|noches?|tardes?|clases?|leyes|imágenes|\p{L}+(?:ción|sión|ciones|siones|dad|dades|tud|tudes))$/u

const APOSTROPHE_GROUPS = /(?<![\d.,])\d{1,3}['\u2019\u2032\u00b4]\d{3}(?:[.,]\d{3})+(?!\d)/g
const LEFTOVER_MARK = new RegExp(`${CURRENCY_MARK}\\p{L}+\\s?`, 'gu')
const COMMA_GROUPS = /(?<![\d.,])[1-9]\d{0,2}(?:,\d{3})+(?!,?\d)/g
const HOURS = /(?<![\d:.,])([01]?\d|2[0-4])(?:[:.]([0-5]\d))?\s?(?:h|hs|hrs)(?!\p{L})\.?/gu
const CENTURY = /(?<=(?<!\p{L})siglos?\s+(?:[IVX]+\s+(?:y|al?|o)\s+)?)([IVX]+)(?!\p{L})/giu
const ORDINAL = /(?<![\p{L}\d.,])(\d{1,2})\.?(er|[ºª°])(?=\s+\p{L}|[.,;:)]|$)(?!\s+C(?!\p{L}))/gu

function belowThousand(n: number): string {
  if (n === 100) return 'cien'
  if (n >= 100) return HUNDREDS[Math.floor(n / 100)] + (n % 100 ? ` ${belowThousand(n % 100)}` : '')
  if (n < 30) return ONES[n]
  return TENS[Math.floor(n / 10)] + (n % 10 ? ` y ${ONES[n % 10]}` : '')
}

function inflect(words: string, form: Form): string {
  if (form === 'alone') return words
  if (form === 'f') return words.replace(/uno$/, 'una').replace(/(cient|quinient)os(?!\p{L})/gu, '$1as')
  return words.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un')
}

/** Joins "mil" with the hundreds, because the speech model tends to pause between them. */
function cardinal(n: number, form: Form = 'alone'): string {
  for (const [size, one, many] of LARGE) {
    if (n < size) continue
    const count = Math.floor(n / size)
    const rest = n % size
    return `${cardinal(count, 'm')} ${count === 1 ? one : many}${rest ? ` ${cardinal(rest, form)}` : ''}`
  }
  if (n < 1000) return inflect(belowThousand(n), form)
  const count = Math.floor(n / 1000)
  const rest = n % 1000
  const head =
    count === 1 ? 'mil' : `${inflect(belowThousand(count), form === 'f' && count > 199 ? 'f' : 'm')} mil`
  const gap = count === 1 && rest >= 100 ? '' : ' '
  return head + (rest ? `${gap}${inflect(belowThousand(rest), form)}` : '')
}

const { whole, amount } = createReader(ONES, cardinal, 'coma', 'punto')

function ordinal(n: number, sign: string): string {
  const words = ORDINALS[n - 1]
  if (!words) return cardinal(n, sign === 'ª' ? 'f' : 'alone')
  if (sign === 'er') return words.replace(/o$/, '')
  return sign === 'ª' ? words.replace(/o$/, 'a') : words
}

function formBefore(digits: string, next: string): Form {
  if (!next || NOT_A_NOUN.test(next) || (digits !== '1' && !next.endsWith('s'))) return 'alone'
  return FEMININE.test(next) && !MASCULINE_A.test(next) ? 'f' : 'm'
}

function time(hour: string, minute = '00'): string {
  return cardinal(Number(hour), 'f') + (Number(minute) ? ` ${whole(minute)}` : '')
}

function measure(digits: string, magnitude: string | undefined, unit: string): string {
  const currency = unit.startsWith(CURRENCY_MARK) ? unit.slice(CURRENCY_MARK.length) : null
  const names = currency ? CURRENCIES[currency] : UNITS[unit]
  if (!names) return magnitude ? `${amount(digits, 'm')} ${magnitude}` : amount(digits)
  const [one, many, cent] = names
  if (magnitude) return `${amount(digits, 'm')} ${magnitude}${magnitude === 'mil' ? '' : ' de'} ${many}`
  const [integer, fraction] = digits.split(/[.,]/)
  const isPrice = cent && fraction?.length === 2
  const name = digits === '1' || (integer === '1' && isPrice) ? one : many
  const form = unit === '%' ? 'alone' : currency === 'libra' ? 'f' : 'm'
  if (!isPrice) return `${amount(digits, form)} ${name}`
  const cents = Number(fraction)
  if (Number(integer) === 0) return `${cardinal(cents, 'm')} ${cent}${cents === 1 ? '' : 's'}`
  return `${whole(integer, form)} ${name}${cents ? ` con ${cardinal(cents)}` : ''}`
}

/** Writes numbers and abbreviations in Spanish text the way they are spoken. */
export function spellSpanish(
  text: string,
  currencies: SpanishCurrencies = { dollar: null, bs: null, letter: null },
): string {
  let out = normalizeDigits(abbreviations(normalizeCurrencies(text, currencies)), '.\u00a0\u202f ')
    .replace(APOSTROPHE_GROUPS, (match) => match.replace(/\D/g, ''))
    .replace(COMMA_GROUPS, (match) => match.replaceAll(',', ''))
    .replace(DATE, (match: string, day: string, _: string, month: string, year: string) => {
      const name = MONTHS[Number(month) - 1]
      if (!name || Number(day) < 1 || Number(day) > 31) return match
      return `${cardinal(Number(day))} de ${name} de ${whole(year)}`
    })
    .replace(HOURS, (_, hour: string, minute?: string) => {
      return `${time(hour, minute)} ${Number(hour) === 1 ? 'hora' : 'horas'}`
    })
    .replace(CLOCK, (_, hour: string, minute: string) => time(hour, minute))
    .replace(SCORE, '$1 a $2')
    .replace(MINUS, 'menos ')
    .replace(RANGE, ' a ')
    .replace(CENTURY, (_, roman: string) => ordinal(romanValue(roman.toUpperCase()), 'º'))
    .replace(ORDINAL, (_, digits: string, sign: string) => ordinal(Number(digits), sign))
  out = replaceMeasures(out, MAGNITUDE, measure, `${CURRENCY_MARK}\\p{L}+`)
    .replace(LEFTOVER_MARK, '')
    .replace(DOTTED, ' punto ')
    .replace(
      NUMBER,
      (_, digits: string, next?: string) => ` ${amount(digits, formBefore(digits, next ?? ''))} `,
    )
  const isAllCaps = !/\p{Ll}/u.test(text)
  return tidy(isAllCaps ? out : spellSpanishAcronyms(out))
}
