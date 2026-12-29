/** Grammatical form of a number: standing alone or in front of a masculine or feminine noun. */
export type Form = 'alone' | 'm' | 'f'

export type Cardinal = (n: number, form?: Form) => string

const MAX_DIGITS = 15
const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10 }
const UNIT_NAMES = ['km/h', 'km²', 'm²', 'km', 'cm', 'mm', 'm', 'kg', 'g']

const AMOUNT = String.raw`(?<![\d.,])\d+(?:[.,]\d+)?(?![.,]?\d)`
const UNIT = String.raw`(?:%|€|\$|£|°C|°|(?:${UNIT_NAMES.join('|')})(?![\p{L}\p{N}]))`

/** Matches day, separator, month and year. */
export const DATE = /(?<![\d./-])(\d{1,2})([./-])(\d{1,2})\2(\d{4}|(?<=\/)\d{2})(?![\d/-]|\.\d)/g
export const CLOCK = /(?<![\d:.,])([01]?\d|2[0-4]):([0-5]\d)(?![\d:])/g
export const SCORE = /(?<![\d:])(\d{1,2}):(\d{1,2})(?![\d:])/g
export const RANGE = /(?<=\d(?:\s?[%€])?)\s?[\u2013-]\s?(?=\d)/g
export const MINUS = /(?<![^\s(])[-\u2212](?=\d)/g
export const DOTTED = /(?<=\d)\.(?=\d)/g
/** Matches an amount and the word after it. */
export const NUMBER = /(\d+(?:,\d+)?)(?=(?:\s+(\p{L}+))?)/gu

export function createAbbreviations(pairs: [pattern: string, spoken: string][]): (text: string) => string {
  const rules = pairs.map(
    ([pattern, spoken]) => [new RegExp(`(?<![\\p{L}\\p{N}.])${pattern}`, 'gu'), spoken] as const,
  )
  return (text) => rules.reduce((out, [pattern, spoken]) => out.replace(pattern, spoken), text)
}

/** Removes thousands separators and brings ISO dates into day/month/year order. */
export function normalizeDigits(text: string, separators: string): string {
  return text
    .replace(/(?<![\d-])(\d{4})-(\d{2})-(\d{2})(?![\d-])/g, '$3/$2/$1')
    .replace(new RegExp(`(?<![\\d.,])[1-9]\\d{0,2}(?:[${separators}]\\d{3})+(?!\\d)`, 'g'), (match) =>
      match.replace(/\D/g, ''),
    )
}

export function createReader(ones: string[], cardinal: Cardinal, comma: string, point: string) {
  const digitByDigit = (digits: string) => Array.from(digits, (d) => ones[Number(d)]).join(' ')
  const whole = (digits: string, form: Form = 'alone') =>
    /^0\d/.test(digits) || digits.length > MAX_DIGITS ? digitByDigit(digits) : cardinal(Number(digits), form)
  const amount = (text: string, form: Form = 'alone') => {
    const [integer, fraction] = text.split(/[.,]/)
    if (!fraction) return whole(integer, form)
    const decimals = /^[1-9]\d?$/.test(fraction) ? cardinal(Number(fraction)) : digitByDigit(fraction)
    return `${whole(integer)} ${text.includes('.') ? point : comma} ${decimals}`
  }
  return { whole, amount }
}

/** Replaces amounts with a unit or currency symbol before or after them. `currencies` is a pattern of extra symbols. */
export function replaceMeasures(
  text: string,
  magnitude: string,
  say: (digits: string, magnitude: string | undefined, unit: string) => string,
  currencies = '(?!)',
): string {
  const scale = String.raw`(?:\s?(${magnitude})(?!\p{L}))?`
  return text
    .replace(
      new RegExp(String.raw`((?<!\p{L})(?:${currencies})|R\$|(?:US)?\$|[€£])\s?(${AMOUNT})${scale}`, 'gu'),
      (_, unit: string, digits: string, large?: string) => say(digits, large, unit.replace('US$', '$')),
    )
    .replace(
      new RegExp(String.raw`(${AMOUNT})${scale}\s?((?:${currencies})(?!\p{L})|${UNIT})`, 'gu'),
      (_, digits: string, large: string | undefined, unit: string) => say(digits, large, unit),
    )
}

export function romanValue(roman: string): number {
  const values = Array.from(roman, (c) => ROMAN[c])
  return values.reduce((sum, value, i) => sum + (value < (values[i + 1] ?? 0) ? -value : value), 0)
}

export function tidy(text: string): string {
  return text
    .replace(/ {2,}/g, ' ')
    .replace(/ (?=[.,;:!?)\u201d\u2019-])/g, '')
    .replace(/(?<=\() /g, '')
    .trim()
}
