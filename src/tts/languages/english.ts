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

const UNITS: Record<string, [one: string, many: string]> = {
  'sq mi': ['square mile', 'square miles'],
  'sq ft': ['square foot', 'square feet'],
  mi: ['mile', 'miles'],
  ft: ['foot', 'feet'],
  yd: ['yard', 'yards'],
  in: ['inch', 'inches'],
  lbs: ['pound', 'pounds'],
  lb: ['pound', 'pounds'],
  oz: ['ounce', 'ounces'],
  mph: ['mile per hour', 'miles per hour'],
  'km/h': ['kilometer per hour', 'kilometers per hour'],
  'km²': ['square kilometer', 'square kilometers'],
  'm²': ['square meter', 'square meters'],
  km: ['kilometer', 'kilometers'],
  cm: ['centimeter', 'centimeters'],
  mm: ['millimeter', 'millimeters'],
  m: ['meter', 'meters'],
  kg: ['kilogram', 'kilograms'],
  g: ['gram', 'grams'],
  '°C': ['degree Celsius', 'degrees Celsius'],
  '°F': ['degree Fahrenheit', 'degrees Fahrenheit'],
  '°': ['degree', 'degrees'],
}
const FRACTION_GLYPHS: Record<string, [top: number, bottom: number]> = {
  '½': [1, 2],
  '⅓': [1, 3],
  '⅔': [2, 3],
  '¼': [1, 4],
  '¾': [3, 4],
  '⅛': [1, 8],
  '⅜': [3, 8],
  '⅝': [5, 8],
  '⅞': [7, 8],
}
// "in" needs its dot, otherwise it is the preposition.
const UNIT = String.raw`sq\.?\s(?:mi|ft)|in(?=\.)|°\s?[CF]|${Object.keys(UNITS)
  .filter((unit) => unit !== 'in' && !unit.startsWith('sq'))
  .join('|')}`

const AMOUNT = String.raw`(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?`
const START = String.raw`(?<![\p{L}\p{N}_$€£#.,:/\-\u2013])`
const END = String.raw`(?![\p{L}\p{N}_$€£°]|[.,:/\-\u2013]\d)`

const YEAR_RANGE = new RegExp(String.raw`${START}(\d{4})-(\d{4})(?!-)${END}`, 'gu')
const CURRENCY_RANGE = new RegExp(String.raw`([$€£])(${AMOUNT})\s?\u2013\s?\1?(?=\d)`, 'gu')
const RANGE = /(?<=\d%?)\s?\u2013\s?(?=[$€£]?\d)/gu
export const SENTENCE_END = String.raw`(?=["')\]\u201d\u2019]*(?:\s*$|\s+["'(\u201c\u2018]*\p{Lu}))`
const UNIT_END = String.raw`(?![\p{L}\p{N}]|[/.]\p{L})`
const STOP = String.raw`(?:(?<stop>\.${SENTENCE_END})|\.)?`
const SCALE = String.raw`(?:\s(?:thousand|million|billion|trillion))`
const MEASURE = new RegExp(
  String.raw`${START}(?<digits>${AMOUNT})(?<scale>${SCALE})?(?<gap>\s?|-)(?<unit>${UNIT})${UNIT_END}${STOP}`,
  'gu',
)
const MEASURE_RANGE = new RegExp(
  String.raw`${START}(${AMOUNT})\s?-\s?(?=${AMOUNT}${SCALE}?(?:\s?|-)(?:${UNIT})${UNIT_END})`,
  'gu',
)
const MINUS = new RegExp(
  String.raw`(?<![^\s(])[-\u2212](?=${AMOUNT}(?:\s?(?:to|and|[\u2013-])\s?[-\u2212]?${AMOUNT})?\s?°)`,
  'gu',
)
const FRACTION = new RegExp(
  String.raw`${START}(?:(?:(?<whole>\d{1,3})[\s-])?(?<top>\d{1,2})[/\u2044](?<bottom>\d{1,2})|(?<wholeBefore>\d{1,3})?\s?(?<glyph>[${Object.keys(FRACTION_GLYPHS).join('')}]))(?<gap>\s?|-)(?<unit>${UNIT})${UNIT_END}${STOP}`,
  'gu',
)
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

function unitNames(unit: string): [one: string, many: string] {
  return UNITS[unit.startsWith('°') ? unit.replace(/\s/, '') : unit.replace(/^sq\.?\s/, 'sq ')]
}

function fractionMeasure(
  whole: number,
  [top, bottom]: [number, number],
  isCompound: boolean,
  unit: string,
): string {
  const [one, many] = unitNames(unit)
  const name = bottom === 2 ? 'half' : bottom === 4 ? 'quarter' : ordinal(bottom)
  const hasArticle = top === 1 && (bottom === 2 || bottom === 4)
  const isPlural = top > 1 && (bottom !== 4 || (!whole && !isCompound))
  const part = `${hasArticle ? 'a' : cardinal(top)} ${isPlural ? plural(name) : name}`
  if (isCompound) {
    const words = whole ? `${cardinal(whole)} and ${part}` : hasArticle ? name : part
    return `${words} ${one}`.replaceAll(' ', '-')
  }
  if (whole) return `${cardinal(whole)} and ${part} ${many}`
  const single = `${/^[aeiou]/.test(one) ? 'an' : 'a'} ${one}`
  return bottom === 2 ? `half ${single}` : `${part} of ${single}`
}

function measure(digits: string, scale: string, isCompound: boolean, unit: string): string {
  const [one, many] = unitNames(unit)
  const isSingular = isCompound || (digits === '1' && !scale)
  return `${amount(digits)}${scale}${isCompound ? '-' : ' '}${isSingular ? one : many}`
}

const isYear = (digits: string) =>
  /^\d{4}$/.test(digits) && Number(digits) >= TTS_YEAR_MIN && Number(digits) <= TTS_YEAR_MAX

const isCode = (digits: string) =>
  /^0\d/.test(digits) || digits.split('.')[0].replaceAll(',', '').length > MAX_DIGITS

/** Spells out numbers and units in US English, because the speech model misreads digits. */
export function spellNumbers(text: string): string {
  return text
    .replace(YEAR_RANGE, (range: string, from: string, to: string) =>
      isYear(from) && isYear(to) ? `${from} to ${to}` : range,
    )
    .replace(MINUS, 'minus ')
    .replace(CURRENCY_RANGE, '$2 to $1')
    .replace(RANGE, ' to ')
    .replace(FRACTION, (match: string, ...args: unknown[]) => {
      const g = args[args.length - 1] as Record<string, string | undefined>
      const parts: [number, number] = g.glyph ? FRACTION_GLYPHS[g.glyph] : [Number(g.top), Number(g.bottom)]
      if (parts[0] < 1 || parts[0] >= parts[1]) return match
      const whole = Number(g.whole ?? g.wholeBefore ?? 0)
      return fractionMeasure(whole, parts, g.gap === '-', g.unit!) + (g.stop ?? '')
    })
    .replace(MEASURE_RANGE, '$1 to ')
    .replace(MEASURE, (match: string, ...args: unknown[]) => {
      const g = args[args.length - 1] as Record<string, string | undefined>
      if (isCode(g.digits!)) return match
      return measure(g.digits!, g.scale ?? '', g.gap === '-', g.unit!) + (g.stop ?? '')
    })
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
