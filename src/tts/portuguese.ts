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
  'zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split(
    ' ',
  )
const TENS = '- - vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'.split(' ')
const HUNDREDS =
  '- cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos'.split(' ')
const MONTHS =
  'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ')
const ORDINALS = 'primeiro segundo terceiro quarto quinto sexto sétimo oitavo nono'.split(' ')
const ORDINAL_TENS =
  '- décimo vigésimo trigésimo quadragésimo quinquagésimo sexagésimo septuagésimo octogésimo nonagésimo'.split(
    ' ',
  )
const LARGE: [number, string, string][] = [
  [1e12, 'trilhão', 'trilhões'],
  [1e9, 'bilhão', 'bilhões'],
  [1e6, 'milhão', 'milhões'],
]
const MAGNITUDE = 'mil|milhão|milhões|bilhão|bilhões|trilhão|trilhões'

const abbreviations = createAbbreviations([
  ['a\\.\\s?C\\.', 'antes de Cristo'],
  ['d\\.\\s?C\\.', 'depois de Cristo'],
  ['p\\.\\s?ex\\.', 'por exemplo'],
  ['etc\\.', 'et cetera'],
  ['aprox\\.', 'aproximadamente'],
  ['Sr\\.', 'senhor'],
  ['Sra\\.', 'senhora'],
  ['Dr\\.', 'doutor'],
  ['Dra\\.', 'doutora'],
  ['Prof\\.', 'professor'],
  ['Profa\\.', 'professora'],
  ['[nN]\\.?[º°]\\s?(?=\\d)', 'número '],
])

const UNITS: Record<string, [one: string, many: string]> = {
  '%': ['por cento', 'por cento'],
  '€': ['euro', 'euros'],
  $: ['dólar', 'dólares'],
  R$: ['real', 'reais'],
  '£': ['libra', 'libras'],
  '°C': ['grau Celsius', 'graus Celsius'],
  '°': ['grau', 'graus'],
  'km/h': ['quilômetro por hora', 'quilômetros por hora'],
  'km²': ['quilômetro quadrado', 'quilômetros quadrados'],
  'm²': ['metro quadrado', 'metros quadrados'],
  km: ['quilômetro', 'quilômetros'],
  cm: ['centímetro', 'centímetros'],
  mm: ['milímetro', 'milímetros'],
  m: ['metro', 'metros'],
  kg: ['quilo', 'quilos'],
  g: ['grama', 'gramas'],
}

const NOT_A_NOUN = /^(?:de|d[ao]s?|[ao]s?|e|ou|em|n[ao]s?|é|por|que|mais|menos|com|sem|se|para|foi)$/
const MASCULINE_A = /^(?:dias?|mapas?|planetas?|gramas?|\p{L}+(?:ema|ama|oma|ista)s?)$/u
const FEMININE =
  /^(?:\p{L}+as?|vez(?:es)?|mulher(?:es)?|partes?|noites?|tardes?|classes?|leis?|imagens|viagens|\p{L}+(?:ção|são|ções|sões|dade|dades))$/u

const HOURS = /(?<![\d:.,])([01]?\d|2[0-4])\s?h(?:\s?([0-5]\d)(?:\s?min)?)?(?![\p{L}\d])/gu
const FIRST_OF_MONTH = new RegExp(`(?<![\\d.,])1(?=\\s+de\\s+(?:${MONTHS.join('|')}))`, 'giu')
const CENTURY = /(?<=(?<!\p{L})séculos?\s+(?:[IVX]+\s+(?:e|a|ao|ou)\s+)?)([IVX]+)(?!\p{L})/giu
const ORDINAL = /(?<![\p{L}\d.,])(\d{1,2})\.?([ºª°])(?=\s+\p{L}|[.,;:)]|$)(?!\s+C(?!\p{L}))/gu

function belowThousand(n: number): string {
  if (n === 100) return 'cem'
  if (n >= 100) return HUNDREDS[Math.floor(n / 100)] + (n % 100 ? ` e ${belowThousand(n % 100)}` : '')
  if (n < 20) return ONES[n]
  return TENS[Math.floor(n / 10)] + (n % 10 ? ` e ${ONES[n % 10]}` : '')
}

function inflect(words: string, form: Form): string {
  if (form !== 'f') return words
  return words
    .replace(/(?<!\p{L})um$/u, 'uma')
    .replace(/(?<!\p{L})dois(?!\p{L})/gu, 'duas')
    .replace(/(zent|cent|nhent)os(?!\p{L})/gu, '$1as')
}

function cardinal(n: number, form: Form = 'alone'): string {
  const join = (rest: number) => (rest <= 100 || (rest < 1000 && rest % 100 === 0) ? ' e ' : ' ')
  for (const [size, one, many] of LARGE) {
    if (n < size) continue
    const count = Math.floor(n / size)
    const rest = n % size
    return `${cardinal(count)} ${count === 1 ? one : many}${rest ? join(rest) + cardinal(rest, form) : ''}`
  }
  if (n < 1000) return inflect(belowThousand(n), form)
  const count = Math.floor(n / 1000)
  const rest = n % 1000
  const head = count === 1 ? 'mil' : `${inflect(belowThousand(count), form)} mil`
  return head + (rest ? join(rest) + inflect(belowThousand(rest), form) : '')
}

const { whole, amount } = createReader(ONES, cardinal, 'vírgula', 'ponto')

function ordinal(n: number, isFeminine: boolean): string {
  const words = [ORDINAL_TENS[Math.floor(n / 10)], ORDINALS[(n % 10) - 1]].filter((w) => w && w !== '-')
  return words.map((w) => (isFeminine ? w.replace(/o$/, 'a') : w)).join(' ')
}

function formBefore(digits: string, next: string): Form {
  if (!next || NOT_A_NOUN.test(next) || (digits !== '1' && !next.endsWith('s'))) return 'alone'
  return FEMININE.test(next) && !MASCULINE_A.test(next) ? 'f' : 'm'
}

function time(hour: string, minute = '00'): string {
  const hours = cardinal(Number(hour), 'f')
  return Number(minute)
    ? `${hours} e ${cardinal(Number(minute))}`
    : `${hours} hora${Number(hour) > 1 ? 's' : ''}`
}

function measure(digits: string, magnitude: string | undefined, unit: string): string {
  const [one, many] = UNITS[unit]
  if (magnitude) return `${amount(digits)} ${magnitude}${magnitude === 'mil' ? '' : ' de'} ${many}`
  const [integer, fraction] = digits.split(/[.,]/)
  const name = Number(integer) < 2 ? one : many
  const form = unit === '£' ? 'f' : 'm'
  if (!/[€$£]/.test(unit) || fraction?.length !== 2) return `${amount(digits, form)} ${name}`
  const cents = Number(fraction)
  const spokenCents = `${cardinal(cents)} centavo${cents > 1 ? 's' : ''}`
  if (Number(integer) === 0) return spokenCents
  return `${whole(integer, form)} ${name}${cents ? ` e ${spokenCents}` : ''}`
}

/** Writes numbers and abbreviations in Brazilian Portuguese text the way they are spoken. */
export function spellPortuguese(text: string): string {
  let out = normalizeDigits(abbreviations(text), '.\u00a0\u202f')
    .replace(DATE, (match: string, day: string, _: string, month: string, year: string) => {
      const name = MONTHS[Number(month) - 1]
      if (!name || Number(day) < 1 || Number(day) > 31) return match
      return `${Number(day) === 1 ? 'primeiro' : cardinal(Number(day))} de ${name} de ${whole(year)}`
    })
    .replace(FIRST_OF_MONTH, 'primeiro')
    .replace(HOURS, (_, hour: string, minute?: string) => time(hour, minute))
    .replace(CLOCK, (_, hour: string, minute: string) => time(hour, minute))
    .replace(SCORE, '$1 a $2')
    .replace(MINUS, 'menos ')
    .replace(RANGE, ' a ')
    .replace(CENTURY, (_, roman: string) => {
      const n = romanValue(roman.toUpperCase())
      return n < 10 ? ordinal(n, false) : cardinal(n)
    })
    .replace(ORDINAL, (match: string, digits: string, sign: string) =>
      Number(digits) ? ordinal(Number(digits), sign === 'ª') : match,
    )
  out = replaceMeasures(out, MAGNITUDE, measure)
    .replace(DOTTED, ' ponto ')
    .replace(
      NUMBER,
      (_, digits: string, next?: string) => ` ${amount(digits, formBefore(digits, next ?? ''))} `,
    )
  return tidy(out)
}
