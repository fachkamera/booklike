import { TTS_YEAR_MIN } from '../../config.ts'
import { MINUS, romanValue } from './shared.ts'

const ONES =
  'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn'.split(
    ' ',
  )
const TENS = '- - zwanzig dreißig vierzig fünfzig sechzig siebzig achtzig neunzig'.split(' ')
const MONTHS = 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(' ')
const LARGE: [number, string, string][] = [
  [1e12, 'eine Billion', 'Billionen'],
  [1e9, 'eine Milliarde', 'Milliarden'],
  [1e6, 'eine Million', 'Millionen'],
]
const ORDINAL_STEMS: Record<number, string> = { 1: 'erst', 3: 'dritt', 7: 'siebt', 8: 'acht' }
const MAX_DIGITS = 15

const ABBREVIATIONS: [RegExp, string][] = (
  [
    ['z\\.\\s?B\\.', 'zum Beispiel'],
    ['d\\.\\s?h\\.', 'das heißt'],
    ['u\\.\\s?a\\.', 'unter anderem'],
    ['v\\.\\s?a\\.', 'vor allem'],
    ['u\\.\\s?U\\.', 'unter Umständen'],
    ['i\\.\\s?d\\.\\s?R\\.', 'in der Regel'],
    ['bzw\\.', 'beziehungsweise'],
    ['bspw\\.', 'beispielsweise'],
    ['usw\\.', 'und so weiter'],
    ['etc\\.', 'et cetera'],
    ['ca\\.', 'circa'],
    ['ggf\\.', 'gegebenenfalls'],
    ['evtl\\.', 'eventuell'],
    ['inkl\\.', 'inklusive'],
    ['vgl\\.', 'vergleiche'],
    ['lt\\.', 'laut'],
    ['geb\\.(?=\\s?\\p{Lu})', 'geborene'],
    ['geb\\.', 'geboren'],
    ['Abs\\.\\s?(?=\\d)', 'Absatz '],
    ['§§\\s?(?=\\d)', 'Paragrafen '],
    ['§\\s?(?=\\d)', 'Paragraf '],
    ['Dr\\.', 'Doktor'],
    ['Prof\\.', 'Professor'],
    ['Nr\\.', 'Nummer'],
    ['St\\.', 'Sankt'],
    ['Mio\\.', 'Millionen'],
    ['Mrd\\.', 'Milliarden'],
  ] as const
).map(([pattern, spoken]) => [new RegExp(`(?<![\\p{L}\\p{N}.])${pattern}`, 'gu'), spoken])

const DURATIONS: Record<string, string> = { Min: 'Minute', Std: 'Stunde', Sek: 'Sekunde' }
/** Keeps the dot at the end of the text, where it also ends the sentence. */
const DURATION = /(?<![\p{L}\d.,])(\d+(?:[.,]\d+)*)\s?(Min|Std|Sek)(?![\p{L}\p{N}])(?:\.(?!\s*$))?/gu

/** Spoken spelling of words the speech model mispronounces. */
const RESPELLINGS: Record<string, string> = {
  AfD: 'Ah Eff Deh',
  Anthropic: 'Änfroppik',
  BAföG: 'Bahfök',
  BIP: 'Be-I-Pe',
  BTC: 'Bi Ti Ssi',
  CDU: 'Zeh Deh Uh',
  CEO: 'Ssi Ih Oh',
  'Champions League': 'Tschämpiens Lieg',
  'Champions-League': 'Tschämpiens-Lieg',
  ChatGPT: 'Chat Ge Pe Te',
  Comeback: 'Kambäck',
  Cousin: 'Kusäng',
  Croissant: 'Kroassong',
  CSU: 'Zeh Ess Uh',
  DDR: 'Deh Deh Err',
  Designer: 'Diseiner',
  Designerin: 'Diseinerin',
  DSGVO: 'Deh Ess Geh Vau Oh',
  'E-Bike': 'Ih-Beik',
  'E-Mail': 'Ih-Meyl',
  EU: 'Eh Uh',
  FDP: 'Eff Deh Peh',
  GmbH: 'Ge Em Be Ha',
  Homeoffice: 'Houm-Offis',
  Hotline: 'Hottlein',
  IBM: 'Ai Bi Emm',
  Ibuprofen: 'Ibuprofehn',
  Kfz: 'Kah Eff Zett',
  KI: 'Ka Ih',
  LG: 'Ell Geh',
  NSA: 'Enn Ess Ey',
  Online: 'Onnlein',
  online: 'onnlein',
  OpenAI: 'Openn Ey Ai',
  PDF: 'Peh Deh Eff',
  'S-Bahn': 'Ess-Bahn',
  'S-Bahnen': 'Ess-Bahnen',
  'S-Bahnhof': 'Ess-Bahnhof',
  SMS: 'Ess Emm Ess',
  SPD: 'Ess Peh Deh',
  TV: 'Teh Vau',
  Upgrade: 'Apgreyd',
  US: 'Uèss',
  USA: 'Uèss Ah',
}
const RESPELLED = new RegExp(
  `(?<![\\p{L}\\p{N}])(${Object.keys(RESPELLINGS).join('|')})(?=s?(?![\\p{L}\\p{N}]))`,
  'gu',
)
/** "Tech" alone or in compounds like "Fintech", but not in "Technik" or "Biotechnologie". */
const TECH =
  /(?<![\p{L}\p{N}])((?:agrar|agri|bio|clean|climate|deep|ed|fin|green|high|insur|legal|low|med|prop|reg)?t)ech(?![neot])/giu

const UNITS: Record<string, string> = {
  '%': 'Prozent',
  '€': 'Euro',
  $: 'Dollar',
  US$: `${RESPELLINGS.US}-Dollar`,
  '£': 'Pfund',
  EUR: 'Euro',
  USD: `${RESPELLINGS.US}-Dollar`,
  CHF: 'Schweizer Franken',
  GBP: 'Pfund',
  '°C': 'Grad Celsius',
  '°': 'Grad',
  'km/h': 'Kilometer pro Stunde',
  'km²': 'Quadratkilometer',
  'm²': 'Quadratmeter',
  km: 'Kilometer',
  cm: 'Zentimeter',
  mm: 'Millimeter',
  m: 'Meter',
  kg: 'Kilogramm',
  mg: 'Milligramm',
  g: 'Gramm',
  ml: 'Milliliter',
  l: 'Liter',
  t: 'Tonnen',
}
const UNIT = String.raw`(?:%|€|(?:US)?\$|£|°C|°|(?:EUR|USD|CHF|GBP|km/h|km²|m²|km|cm|mm|m|kg|mg|g|ml|l|t)(?![\p{L}\p{N}]))`
const AMOUNT = String.raw`(?:\d{1,3}(?:\.\d{3})+(?!\d)|\d+)(?:,\d+)?`
const MAGNITUDE = String.raw`(?:Tausend|Million(?:en)?|Milliarden?|Billion(?:en)?)(?!\p{L})`
const CURRENCY_BEFORE = String.raw`(?:(?<![\p{L}\p{N}])US\$|[$€£]|(?<![\p{L}\p{N}]|(?:\d|${MAGNITUDE})\s)(?:EUR|USD|CHF|GBP))`
const CURRENCY_AFTER = String.raw`(?:(?:US)?\$|[€£]|(?:EUR|USD|CHF|GBP|Euro|Franken|(?:US-)?Dollar)(?!\p{L}))`

const WEEKDAYS: Record<string, string> = {
  Mo: 'Montag',
  Di: 'Dienstag',
  Mi: 'Mittwoch',
  Do: 'Donnerstag',
  Fr: 'Freitag',
  Sa: 'Samstag',
  So: 'Sonntag',
}
const WEEKDAY = `(${Object.keys(WEEKDAYS).join('|')})`
const WEEKDAY_RANGE = new RegExp(
  String.raw`(?<![\p{L}\p{N}])${WEEKDAY}\.?(?:\s?[\u2013-]\s?|\s+bis\s+)${WEEKDAY}(?![\p{L}\p{N}])(?:\.(?!\s*$))?`,
  'gu',
)
const WEEKDAY_BEFORE_DATE = new RegExp(
  String.raw`(?<![\p{L}\p{N}])${WEEKDAY}\.(?=,?\s?\d{1,2}(?:\.|:\d|\s?Uhr|\s?[\u2013-]\s?\d))`,
  'gu',
)
const TIMES = new RegExp(String.raw`(?<![\p{L}\d.,])(${AMOUNT})(?:[x×]|\s[x×](?!\s?\d))(?![\p{L}\p{N}])`, 'gu')

const QUEENS = 'Elisabeth|Katharina|Margrethe'
const RULERS = `${QUEENS}|Albert|Alexander|Benedikt|Carlos|Charles|Christian|Eduard|Felipe|Ferdinand|Franz|Friedrich|Georg|Gregor|Gustaf|Heinrich|Innozenz|Jakob|Joseph|Karl|Konrad|Leo|Leopold|Ludwig|Maximilian|Napoleon|Nikolaus|Otto|Paul|Peter|Philipp|Pius|Ramses|Richard|Rudolf|Urban|Wilhelm`
const RULER = new RegExp(
  String.raw`(?:(?<!\p{L})(?:([Uu]nter|[Vv]on|[Mm]it|[Bb]ei|[Nn]ach|[Zz]u|[Ss]eit)|([Ff]ür|[Gg]egen|[Dd]urch|[Üü]ber|[Oo]hne))\s+(?:\p{Lu}\p{L}*\s+){0,3})?(?<!\p{L})(${RULERS})(s?)\s([IVX]+)(?![\p{L}\p{N}])(\.?)`,
  'gu',
)

const POINT_AFTER_CURRENCY = new RegExp(
  String.raw`(?<=${CURRENCY_BEFORE}\s?)(\d+)\.(\d{2})(?!\d|[.,]\d)`,
  'gu',
)
const POINT_BEFORE_CURRENCY = new RegExp(
  String.raw`(?<![\d.,])(\d+)\.(\d{2})(?=(?:\s?${MAGNITUDE})?\s?${CURRENCY_AFTER})`,
  'gu',
)
const DATE = /(?<![\d.])(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(\d{4}|\d{2})(?!\d))?(?![\d.])/g
const CLOCK = /(?<![\d:.,])([01]?\d|2[0-4])[:.]([0-5]\d)\s?Uhr(?!\p{L})/gu
const COLON = /(?<![\d:])(\d{1,2}):(\d{1,2})(?![\d:])/g
const RANGE = /(?<=\d(?:\s?(?:[%€]|EUR))?)\s?[\u2013-]\s?(?=\d)/g
const DECADE = /(?<![\p{L}\d.,])(\d+)er(?!\p{L})/gu
const ORDINAL = /(?<![\p{L}\d.,])(?:(\p{L}+)\s+)?(\d{1,3})\.(?=\s+\p{L}|\/)/gu
const COMPOUND = /(?<![\p{L}\d.,])(\d+)-((?:jähr|mal|fach|prozent|tägig|stünd|köpfig)\p{L}*)/giu
const PREFIXED = new RegExp(String.raw`(${CURRENCY_BEFORE})\s?(${AMOUNT})(\s?${MAGNITUDE})?`, 'gu')
const PRICE = /(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+),(\d{2})\s?(?:€|(?:Euro|EUR)(?!\p{L}))/gu
const MEASURE = new RegExp(String.raw`(${AMOUNT})(\s?${MAGNITUDE})?\s?(${UNIT})`, 'gu')
const SINGLE = /(?<![\p{L}\d.,])1(?=\s+(\p{Lu}\p{L}*))/gu
const VERSION = /\d+(?:\.\d+)+/g
const GROUPED = /^\d{1,3}(?:\.\d{3})+$/
const NUMBER = new RegExp(AMOUNT, 'g')

function belowThousand(n: number): string {
  if (n >= 100) {
    const rest = n % 100
    return `${stem(Math.floor(n / 100))}hundert${rest ? belowThousand(rest) : ''}`
  }
  if (n < 20) return ONES[n]
  const one = n % 10
  return (one ? `${stem(one)}und` : '') + TENS[Math.floor(n / 10)]
}

/** Form used inside compounds: "ein" instead of "eins". */
function stem(n: number): string {
  return belowThousand(n).replace(/eins$/, 'ein')
}

function cardinal(n: number): string {
  for (const [size, one, many] of LARGE) {
    if (n < size) continue
    const count = Math.floor(n / size)
    const rest = n % size
    return (count === 1 ? one : `${cardinal(count)} ${many}`) + (rest ? ` ${cardinal(rest)}` : '')
  }
  if (n < 1000) return belowThousand(n)
  const rest = n % 1000
  return `${stem(Math.floor(n / 1000))}tausend${rest ? belowThousand(rest) : ''}`
}

/** Four-digit numbers from the second millennium are spoken in hundreds: "neunzehnhundert…". */
function year(n: number): string {
  if (n < TTS_YEAR_MIN || n >= 2000) return cardinal(n)
  const rest = n % 100
  return `${belowThousand(Math.floor(n / 100))}hundert${rest ? belowThousand(rest) : ''}`
}

const digitByDigit = (digits: string) => Array.from(digits, (d) => ONES[Number(d)]).join(' ')

function whole(digits: string): string {
  const plain = digits.replaceAll('.', '')
  if (/^0\d/.test(plain) || plain.length > MAX_DIGITS) return digitByDigit(plain)
  return /^\d{4}$/.test(digits) ? year(Number(digits)) : cardinal(Number(plain))
}

function amount(text: string): string {
  const [integer, fraction] = text.split(',')
  if (!fraction) return whole(integer)
  const decimals = /^[1-9]\d$/.test(fraction) ? cardinal(Number(fraction)) : digitByDigit(fraction)
  return `${whole(integer)} Komma ${decimals}`
}

const beforeNoun = (text: string) => (text === '1' ? 'ein' : amount(text))

function measured(text: string, magnitude: string | undefined, unit: string): string {
  if (!magnitude) return text === '1' && unit === UNITS.t ? 'eine Tonne' : `${beforeNoun(text)} ${unit}`
  const count = text === '1' && !magnitude.includes('Tausend') ? 'eine' : beforeNoun(text)
  return `${count} ${magnitude.trim()} ${unit}`
}

function ordinal(n: number, ending: 'te' | 'ten'): string {
  const last = n % 100
  if (last === 0 || last > 19) return `${cardinal(n)}s${ending}`
  const head = n > last ? cardinal(n - last) : ''
  return head + (ORDINAL_STEMS[last] ?? `${ONES[last]}t`) + ending.slice(1)
}

/** "Wilhelm II." becomes "Wilhelm der Zweite", in the case its preposition asks for. */
function ruler(match: string, ...args: (string | number | undefined)[]): string {
  const [dative, accusative, name, genitive, roman, dot, offset, text] = args as string[]
  const rest = text.slice(Number(offset) + match.length)
  const initial = roman.length === 1 && (!dot || /^\s\p{Lu}/u.test(rest))
  if (initial) return match
  const queen = QUEENS.split('|').includes(name)
  let article = queen ? 'die' : 'der'
  if (genitive) article = queen ? 'der' : 'des'
  else if (dative) article = queen ? 'der' : 'dem'
  else if (accusative && !queen) article = 'den'
  const nominative = !genitive && !dative && (queen || !accusative)
  const number = ordinal(romanValue(roman), nominative ? 'te' : 'ten')
  const before = match.slice(0, match.length - roman.length - dot.length)
  return `${before}${article} ${number[0].toUpperCase()}${number.slice(1)}${rest.trim() ? '' : dot}`
}

function price(euros: string, cents: string): string {
  if (Number(cents) === 0) return `${beforeNoun(euros)} Euro`
  return Number(euros) === 0
    ? `${stem(Number(cents))} Cent`
    : `${beforeNoun(euros)} Euro ${cardinal(Number(cents))}`
}

/** Writes German text the way it is spoken, because the speech model skips or garbles digits. */
export function spellGerman(text: string): string {
  let out = text
  for (const [pattern, spoken] of ABBREVIATIONS) out = out.replace(pattern, spoken)
  out = out
    .replace(RULER, ruler)
    .replace(WEEKDAY_RANGE, (_, from: string, to: string) => `${WEEKDAYS[from]} bis ${WEEKDAYS[to]}`)
    .replace(WEEKDAY_BEFORE_DATE, (_, day: string) => WEEKDAYS[day])
    .replace(TIMES, (_, digits: string) => `${amount(digits).replace(/eins$/, 'ein')}mal`)
    .replace(DURATION, (_, digits: string, unit: string) =>
      digits === '1' ? `eine ${DURATIONS[unit]}` : `${digits} ${DURATIONS[unit]}n`,
    )
    .replace(POINT_AFTER_CURRENCY, '$1,$2')
    .replace(POINT_BEFORE_CURRENCY, '$1,$2')
    .replace(DATE, (match: string, day: string, month: string, y?: string) => {
      const name = MONTHS[Number(month) - 1]
      if (!name || Number(day) < 1 || Number(day) > 31) return match
      return `${ordinal(Number(day), 'ten')} ${name}${y ? ` ${whole(y)}` : ''}`
    })
    .replace(CLOCK, (_, hour: string, minute: string) => {
      const minutes = Number(minute)
      return `${stem(Number(hour))} Uhr${minutes ? ` ${cardinal(minutes)}` : ''}`
    })
    .replace(COLON, '$1 zu $2')
    .replace(RANGE, ' bis ')
    .replace(MINUS, 'minus ')
    .replace(DECADE, (_, digits: string) => `${whole(digits)}er`)
    .replace(ORDINAL, (_, before: string | undefined, digits: string) => {
      const ending = /^(?:der|die|das)$/i.test(before ?? '') ? 'te' : 'ten'
      return `${before ? `${before} ` : ''}${ordinal(Number(digits), ending)}`
    })
    .replace(
      COMPOUND,
      (_, digits: string, word: string) => whole(digits).replace(/eins$/, 'ein') + word.toLowerCase(),
    )
    .replace(PREFIXED, (_, symbol: string, digits: string, magnitude?: string) => {
      const [euros, cents] = digits.split(',')
      return UNITS[symbol] === 'Euro' && !magnitude && cents?.length === 2
        ? price(euros, cents)
        : measured(digits, magnitude, UNITS[symbol])
    })
    .replace(PRICE, (_, euros: string, cents: string) => price(euros, cents))
    .replace(MEASURE, (_, digits: string, magnitude: string | undefined, unit: string) =>
      measured(digits, magnitude, UNITS[unit]),
    )
    .replace(SINGLE, (_, noun: string) => (/^(?:Million|Milliarde|Billion)$/.test(noun) ? 'eine' : 'ein'))
    .replace(VERSION, (match) => (GROUPED.test(match) ? match : match.replaceAll('.', ' Punkt ')))
    .replace(NUMBER, (match) => ` ${amount(match)} `)
    .replace(RESPELLED, (word) => RESPELLINGS[word])
    .replace(TECH, '$1äck')
    .replace(/(?<!\p{L})(h)igh(?=-?täck)/giu, '$1ai')
    .replace(/(c)omputer/gi, (_, c: string) => (c === 'C' ? 'Kompjuter' : 'kompjuter'))
    .replace(/(i)nsider/gi, '$1nseider')
  return out
    .replace(/ {2,}/g, ' ')
    .replace(/ (?=[.,;:!?)\u201c-])/g, '')
    .trim()
}
