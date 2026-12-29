import { TTS_YEAR_MAX, TTS_YEAR_MIN } from '../../config.ts'

const ONES =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  )
const TENS = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
const SCALES: [number, string][] = [
  [1e12, 'trillion'],
  [1e9, 'billion'],
  [1e6, 'million'],
  [1e3, 'thousand'],
  [100, 'hundred'],
]
const MAX_DIGITS = 15

const IRREGULAR_ORDINALS: Record<string, string> = {
  one: 'first',
  two: 'second',
  three: 'third',
  five: 'fifth',
  eight: 'eighth',
  nine: 'ninth',
  twelve: 'twelfth',
}

const CURRENCIES: Record<string, { unit: [string, string]; cent: [string, string] }> = {
  $: { unit: ['dollar', 'dollars'], cent: ['cent', 'cents'] },
  '€': { unit: ['euro', 'euros'], cent: ['cent', 'cents'] },
  '£': { unit: ['pound', 'pounds'], cent: ['penny', 'pence'] },
}

const MAGNITUDES: Record<string, string> = {
  k: 'thousand',
  m: 'million',
  mn: 'million',
  b: 'billion',
  bn: 'billion',
  t: 'trillion',
  tn: 'trillion',
}

const AMOUNT = String.raw`(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?`
const START = String.raw`(?<![\p{L}\p{N}_$€£#.,:/\-\u2013])`
const END = String.raw`(?![\p{L}\p{N}_$€£°]|[.,:/\-\u2013]\d)`

const YEAR_RANGE = new RegExp(String.raw`${START}(\d{4})-(\d{4})(?!-)${END}`, 'gu')
const CURRENCY_RANGE = new RegExp(String.raw`([$€£])(${AMOUNT})\s?\u2013\s?\1?(?=\d)`, 'gu')
const RANGE = /(?<=\d%?)\s?\u2013\s?(?=[$€£]?\d)/gu
const NUMBER = new RegExp(
  [
    String.raw`(?<phone>\(?\b\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4}\b)`,
    String.raw`${START}['\u2018\u2019]?(?<decade>(?:\d\d)?[1-9]0|\d00|\d{2}00)s${END}`,
    String.raw`${START}(?<ordinal>\d{1,3}(?:,\d{3})+|\d+)(?:st|nd|rd|th)${END}`,
    String.raw`${START}(?:US)?(?<currency>[$€£])(?<money>${AMOUNT})(?:\s?(?<magnitude>thousand|million|billion|trillion|[kKmMbBtT]|[mbt]n))?${END}`,
    String.raw`${START}(?<number>${AMOUNT})(?<percent>\s?%)?${END}`,
  ].join('|'),
  'gu',
)

function cardinal(n: number): string {
  if (n < 20) return ONES[n]
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '')
  const [size, name] = SCALES.find(([scale]) => n >= scale)!
  const rest = n % size
  return `${cardinal(Math.floor(n / size))} ${name}` + (rest ? ` ${cardinal(rest)}` : '')
}

function year(n: number): string {
  const rest = n % 100
  if (Math.floor(n / 100) % 10 === 0 && rest < 10) return cardinal(n)
  const century = cardinal(Math.floor(n / 100))
  if (rest === 0) return `${century} hundred`
  return `${century} ${rest < 10 ? `oh ${ONES[rest]}` : cardinal(rest)}`
}

function amount(digits: string): string {
  const [whole, fraction] = digits.replaceAll(',', '').split('.')
  const words = cardinal(Number(whole))
  return fraction ? `${words} point ${Array.from(fraction, (d) => ONES[Number(d)]).join(' ')}` : words
}

function ordinal(n: number): string {
  return cardinal(n).replace(
    /[a-z]+$/,
    (last) => IRREGULAR_ORDINALS[last] ?? (last.endsWith('y') ? `${last.slice(0, -1)}ieth` : `${last}th`),
  )
}

function plural(words: string): string {
  return words.endsWith('y') ? `${words.slice(0, -1)}ies` : `${words}s`
}

function money(symbol: string, digits: string, magnitude?: string): string {
  const { unit, cent } = CURRENCIES[symbol]
  if (magnitude) return `${amount(digits)} ${MAGNITUDES[magnitude.toLowerCase()] ?? magnitude} ${unit[1]}`
  const [whole, fraction] = digits.replaceAll(',', '').split('.')
  const count = (n: number, [one, many]: [string, string]) => `${cardinal(n)} ${n === 1 ? one : many}`
  if (!fraction) return count(Number(whole), unit)
  if (fraction.length !== 2) return `${amount(digits)} ${unit[1]}`
  const parts: string[] = []
  if (Number(whole) || !Number(fraction)) parts.push(count(Number(whole), unit))
  if (Number(fraction)) parts.push(count(Number(fraction), cent))
  return parts.join(' and ')
}

const isYear = (digits: string) =>
  /^\d{4}$/.test(digits) && Number(digits) >= TTS_YEAR_MIN && Number(digits) <= TTS_YEAR_MAX

const isCode = (digits: string) =>
  /^0\d/.test(digits) || digits.split('.')[0].replaceAll(',', '').length > MAX_DIGITS

/** Spells out numbers in US English, because the speech model misreads digits. */
export function spellNumbers(text: string): string {
  return text
    .replace(YEAR_RANGE, (range: string, from: string, to: string) =>
      isYear(from) && isYear(to) ? `${from} to ${to}` : range,
    )
    .replace(CURRENCY_RANGE, '$2 to $1')
    .replace(RANGE, ' to ')
    .replace(NUMBER, (match: string, ...args: unknown[]) => {
      const g = args[args.length - 1] as Record<string, string | undefined>
      const digits = g.decade ?? g.ordinal ?? g.money ?? g.number
      if (!digits || isCode(digits)) return match
      if (g.decade) return plural(isYear(digits) ? year(Number(digits)) : cardinal(Number(digits)))
      if (g.ordinal) return ordinal(Number(digits.replaceAll(',', '')))
      if (g.currency) return money(g.currency, digits, g.magnitude)
      if (g.percent) return `${amount(digits)} percent`
      return isYear(digits) ? year(Number(digits)) : amount(digits)
    })
}
