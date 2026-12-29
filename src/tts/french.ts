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
  'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf'.split(
    ' ',
  )
const TENS = '- - vingt trente quarante cinquante soixante soixante quatre-vingt quatre-vingt'.split(' ')
const MONTHS = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(
  ' ',
)
const LARGE: [number, string][] = [
  [1e12, 'billion'],
  [1e9, 'milliard'],
  [1e6, 'million'],
]
const MAGNITUDE = 'mille|millions?|milliards?|billions?'

const abbreviations = createAbbreviations([
  ['av\\.\\s?J\\.-C\\.', 'avant Jésus-Christ'],
  ['apr\\.\\s?J\\.-C\\.', 'après Jésus-Christ'],
  ['c\\.-à-d\\.', "c'est-à-dire"],
  ['p\\.\\s?ex\\.', 'par exemple'],
  ['etc\\.', 'et cetera'],
  ['env\\.', 'environ'],
  ['M\\.(?=\\s\\p{Lu})', 'Monsieur'],
  ['MM\\.(?=\\s\\p{Lu})', 'Messieurs'],
  ['Mme(?!\\p{L})', 'Madame'],
  ['Mlle(?!\\p{L})', 'Mademoiselle'],
  ['Dr(?!\\p{L})', 'Docteur'],
  ['[nN][°º]\\s?(?=\\d)', 'numéro '],
])

const UNITS: Record<string, [one: string, many: string]> = {
  '%': ['pour cent', 'pour cent'],
  '€': ['euro', 'euros'],
  $: ['dollar', 'dollars'],
  R$: ['real', 'reals'],
  '£': ['livre', 'livres'],
  '°C': ['degré Celsius', 'degrés Celsius'],
  '°': ['degré', 'degrés'],
  'km/h': ['kilomètre-heure', 'kilomètres-heure'],
  'km²': ['kilomètre carré', 'kilomètres carrés'],
  'm²': ['mètre carré', 'mètres carrés'],
  km: ['kilomètre', 'kilomètres'],
  cm: ['centimètre', 'centimètres'],
  mm: ['millimètre', 'millimètres'],
  m: ['mètre', 'mètres'],
  kg: ['kilogramme', 'kilogrammes'],
  g: ['gramme', 'grammes'],
}

const FEMININE =
  /^(?:heure|minute|seconde|année|semaine|journée|fois|personne|femme|fille|page|place|partie|voiture|ville|livre|tonne|étoile|chose|équipe|entreprise|\p{L}+(?:tion|sion|té|ée|ette|ence|ance|ure|euse|trice))s?$/u

const SHORT_BIG = /(?<=\d)\s?(k|M|Md|Mds)\s?€/g
const HOURS = /(?<![\d:.,])([01]?\d|2[0-4])\s?h(?:\s?([0-5]\d))?(?![\p{L}\d])/gu
const FIRST_OF_MONTH = new RegExp(`(?<![\\d.,])1(?:er)?(?=\\s+(?:${MONTHS.join('|')}))`, 'gu')
const CENTURY =
  /(?<![\p{L}\p{N}])([IVX]+)(?:(er|ère|e|ème)(?!\p{L})|(?=(?:\s+(?:et|ou|au)\s+[IVX]+)?\s+siècle))/gu
const ORDINAL = /(?<![\p{L}\d.,])(\d+)\s?(er|ère|re|nde?|ème|e)s?(?!\p{L})/gu

function belowHundred(n: number): string {
  if (n < 20) return ONES[n]
  const tens = Math.floor(n / 10)
  const rest = tens === 7 || tens === 9 ? (n % 10) + 10 : n % 10
  if (rest === 0) return tens === 8 ? 'quatre-vingts' : TENS[tens]
  if ((rest === 1 || rest === 11) && tens < 8) return `${TENS[tens]} et ${ONES[rest]}`
  return `${TENS[tens]}-${ONES[rest]}`
}

function belowThousand(n: number): string {
  if (n < 100) return belowHundred(n)
  const hundreds = Math.floor(n / 100)
  const rest = n % 100
  const head = hundreds === 1 ? 'cent' : `${ONES[hundreds]} cent`
  if (rest) return `${head} ${belowHundred(rest)}`
  return hundreds === 1 ? head : `${head}s`
}

function cardinal(n: number, form: Form = 'alone'): string {
  if (form === 'f') return cardinal(n).replace(/(?<![\p{L}])un$/u, 'une')
  for (const [size, name] of LARGE) {
    if (n < size) continue
    const count = Math.floor(n / size)
    const rest = n % size
    return `${cardinal(count)} ${name}${count > 1 ? 's' : ''}${rest ? ` ${cardinal(rest)}` : ''}`
  }
  if (n < 1000) return belowThousand(n)
  const count = Math.floor(n / 1000)
  const rest = n % 1000
  const head = count === 1 ? 'mille' : `${belowThousand(count).replace(/(vingt|cent)s$/, '$1')} mille`
  return head + (rest ? ` ${belowThousand(rest)}` : '')
}

const { whole, amount } = createReader(ONES, cardinal, 'virgule', 'point')

function ordinal(n: number, isFeminine: boolean): string {
  if (n === 1) return isFeminine ? 'première' : 'premier'
  const words = cardinal(n).replace(/(vingt|cent|million|milliard)s$/, '$1')
  if (words.endsWith('cinq')) return `${words}uième`
  if (words.endsWith('neuf')) return `${words.slice(0, -1)}vième`
  return `${words.replace(/e$/, '')}ième`
}

function time(hour: string, minute = '00'): string {
  const hours = Number(hour)
  const minutes = Number(minute)
  return `${cardinal(hours, 'f')} heure${hours > 1 ? 's' : ''}${minutes ? ` ${cardinal(minutes, 'f')}` : ''}`
}

function measure(digits: string, magnitude: string | undefined, unit: string): string {
  const [one, many] = UNITS[unit]
  const [integer, fraction] = digits.split(/[.,]/)
  const name = Number(integer) < 2 ? one : many
  const form = unit === '£' ? 'f' : 'm'
  if (magnitude) {
    const link = magnitude === 'mille' ? ' ' : /^[aeiou]/.test(many) ? " d'" : ' de '
    return `${amount(digits)} ${magnitude}${link}${many}`
  }
  if (!/[€$£]/.test(unit) || fraction?.length !== 2) return `${amount(digits, form)} ${name}`
  const cents = Number(fraction)
  if (Number(integer) === 0) return `${cardinal(cents)} centime${cents > 1 ? 's' : ''}`
  return `${whole(integer, form)} ${name}${cents ? ` ${cardinal(cents)}` : ''}`
}

/** Writes numbers and abbreviations in French text the way they are spoken. */
export function spellFrench(text: string): string {
  let out = normalizeDigits(abbreviations(text), '.\u00a0\u202f ')
    .replace(SHORT_BIG, (_, size: string) => ` ${{ k: 'mille', M: 'millions' }[size] ?? 'milliards'} €`)
    .replace(DATE, (match: string, day: string, _: string, month: string, year: string) => {
      const name = MONTHS[Number(month) - 1]
      if (!name || Number(day) < 1 || Number(day) > 31) return match
      return `${Number(day) === 1 ? 'premier' : cardinal(Number(day))} ${name} ${whole(year)}`
    })
    .replace(FIRST_OF_MONTH, 'premier')
    .replace(HOURS, (_, hour: string, minute?: string) => time(hour, minute))
    .replace(CLOCK, (_, hour: string, minute: string) => time(hour, minute))
    .replace(SCORE, '$1 à $2')
    .replace(MINUS, 'moins ')
    .replace(RANGE, ' à ')
    .replace(CENTURY, (_, roman: string, ending?: string) => ordinal(romanValue(roman), ending === 'ère'))
    .replace(ORDINAL, (_, digits: string, ending: string) => {
      if (ending.startsWith('nd')) return ending === 'nd' ? 'second' : 'seconde'
      return ordinal(Number(digits), ending !== 'er')
    })
  out = replaceMeasures(out, MAGNITUDE, measure)
    .replace(DOTTED, ' point ')
    .replace(
      NUMBER,
      (_, digits: string, next?: string) => ` ${amount(digits, FEMININE.test(next ?? '') ? 'f' : 'm')} `,
    )
  return tidy(out)
}
