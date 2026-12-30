import { TTS_SHORT_YEAR_PIVOT } from '../../config.ts'
import { SENTENCE_END } from './english.ts'

/** How a numeric date like 3/4/2026 is meant: month first or day first. */
export type DateOrder = 'mdy' | 'dmy'

const MONTHS = 'January February March April May June July August September October November December'.split(
  ' ',
)
const DAYS = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ')
const MONTH_FIRST = new Set(['us', 'gov', 'mil'])
const DAY_FIRST = new Set(
  'uk gb ie au nz in za eu at be bg ch cy cz de dk ee es fi fr gr hr hu is it lt lu lv mt nl no pl pt ro rs se si sk ua'.split(
    ' ',
  ),
)

const MONTH = `(?:${MONTHS.join('|')})`
const SHORT_MONTH = '(?:Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)'
const DAY_END = String.raw`(?![\p{L}\p{N}%°/:]|\s%|[.,:]\d|-[\p{L}\d])`
const WORD_START = String.raw`(?<![\p{L}\p{N}.])`

const ISO = /(?<![\p{L}\p{N}/.-])(\d{4})-(\d{2})-(\d{2})(?![\p{L}\p{N}/-])/gu
const NUMERIC = /(?<![\p{L}\p{N}/.-])(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?![\p{L}\p{N}/]|[.-]\d)/gu
const WEEKDAY = new RegExp(
  String.raw`${WORD_START}(?:(Mon|Tue|Wed|Thu|Fri)(?:s|rs?)?(?:(\.${SENTENCE_END})|\.)|(Sat|Sun)\.(?=,|\s+(?:${MONTH}|${SHORT_MONTH})(?!\p{L})))`,
  'gu',
)
const DOTTED_MONTH = new RegExp(String.raw`${WORD_START}(${SHORT_MONTH})(?:(\.${SENTENCE_END})|\.)`, 'gu')
const BARE_MONTH = new RegExp(
  String.raw`${WORD_START}(${SHORT_MONTH})(?=\s(?:\d{4}(?!\d)|\d{1,2}(?:\s?[\u2013-]\s?\d{1,2})?${DAY_END}))|(?<=(?<![\p{L}\p{N}.,:/$€£-])\d{1,2}\s)(${SHORT_MONTH})(?![\p{L}\p{N}.])`,
  'gu',
)
const MONTH_RANGE = new RegExp(
  String.raw`(?<=${MONTH}\s\d{1,2}(?:,\s\d{4})?)\s?[\u2013-]\s?(?=${MONTH}\s\d)`,
  'gu',
)
const DAY_MONTH = new RegExp(
  String.raw`(?<![\p{L}\p{N}.,:/$€£\u2013-])(?:(the|a|this|last|next|its|his|her|their|our)\s)?(\d{1,2})(?:st|nd|rd|th)?(?:\s?(?:[\u2013-]|to|(and))\s?(\d{1,2})(?:st|nd|rd|th)?)?\s(${MONTH})(?!\p{L})`,
  'giu',
)
const MONTH_DAY = new RegExp(
  String.raw`(?<!\p{L})(${MONTH})\s(\d{1,2})(?:\s?[\u2013-]\s?(\d{1,2})${DAY_END}|\s(and|or|to)\s(\d{1,2})(?=[,;:)]|\.?$|\.\s)|${DAY_END})`,
  'gu',
)

const isDay = (day: number) => day >= 1 && day <= 31
const isDate = (month: number, day: number) => month >= 1 && month <= 12 && isDay(day)

function ordinal(day: number): string {
  const suffix = day > 10 && day < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][day % 10] ?? 'th')
  return `${day}${suffix}`
}

function fullName(names: string[], short: string): string {
  return names.find((name) => name.startsWith(short.slice(0, 3)))!
}

function fullYear(digits: string): string {
  if (digits.length === 4) return digits
  return `${Number(digits) < TTS_SHORT_YEAR_PIVOT ? 20 : 19}${digits}`
}

function orderInText(text: string): DateOrder | null {
  const orders = new Set<DateOrder>()
  for (const [, first, second] of text.matchAll(NUMERIC)) {
    const [a, b] = [Number(first), Number(second)]
    if (b > 12 && isDate(a, b)) orders.add('mdy')
    if (a > 12 && isDate(b, a)) orders.add('dmy')
  }
  return orders.size === 1 ? [...orders][0] : null
}

/** Judges by the unambiguous dates of the article, then by the country of the website, then by the declared language. */
export function detectDateOrder(text: string, hostname: string, declaredLang: string): DateOrder {
  const inText = orderInText(text)
  if (inText) return inText
  const country = [hostname.split('.').pop(), declaredLang.split(/[-_]/).pop()]
    .map((code) => code?.toLowerCase() ?? '')
    .find((code) => MONTH_FIRST.has(code) || DAY_FIRST.has(code))
  return country && DAY_FIRST.has(country) ? 'dmy' : 'mdy'
}

/** Rewrites dates with full names and ordinal days: "Jan. 10" becomes "January 10th". */
export function spellDates(text: string, order: DateOrder = 'mdy'): string {
  return text
    .replace(ISO, (match: string, year: string, month: string, day: string) =>
      isDate(Number(month), Number(day)) ? `${MONTHS[Number(month) - 1]} ${Number(day)}, ${year}` : match,
    )
    .replace(NUMERIC, (match: string, first: string, second: string, year: string) => {
      const [a, b] = [Number(first), Number(second)]
      const isDayFirst = a > 12 || (b <= 12 && order === 'dmy')
      const [month, day] = isDayFirst ? [b, a] : [a, b]
      if (!isDate(month, day)) return match
      const name = MONTHS[month - 1]
      return isDayFirst ? `${day} ${name} ${fullYear(year)}` : `${name} ${day}, ${fullYear(year)}`
    })
    .replace(WEEKDAY, (_, short?: string, end?: string, weekend?: string) => {
      const name = fullName(DAYS, short ?? weekend!)
      return name + (end ?? '')
    })
    .replace(DOTTED_MONTH, (_, short: string, end = '') => fullName(MONTHS, short) + end)
    .replace(BARE_MONTH, (_, before?: string, after?: string) => fullName(MONTHS, before ?? after!))
    .replace(MONTH_RANGE, ' to ')
    .replace(
      DAY_MONTH,
      (
        match: string,
        word: string | undefined,
        from: string,
        and: string | undefined,
        to: string | undefined,
        month: string,
      ) => {
        if (!MONTHS.includes(month) || !isDay(Number(from)) || (to && !isDay(Number(to)))) return match
        const until = to ? ` ${and ? 'and' : 'to'} ${ordinal(Number(to))}` : ''
        return `${word ?? 'the'} ${ordinal(Number(from))}${until} of ${month}`
      },
    )
    .replace(
      MONTH_DAY,
      (match: string, month: string, from: string, to?: string, word?: string, other?: string) => {
        const last = to ?? other
        if (!isDay(Number(from)) || (last && !isDay(Number(last)))) return match
        return `${month} ${ordinal(Number(from))}${last ? ` ${word ?? 'to'} ${ordinal(Number(last))}` : ''}`
      },
    )
}
