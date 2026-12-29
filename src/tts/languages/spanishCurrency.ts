import { TTS_CURRENCY_DOMINANCE, TTS_CURRENCY_MIN_MENTIONS } from '../../config.ts'

/** What ambiguous currency symbols stand for in a Spanish article. Null if unclear. */
export interface SpanishCurrencies {
  dollar: 'peso' | 'dólar' | null
  bs: 'boliviano' | 'bolívar' | null
  /** Currency written as a plain letter: "Q 50", "L 50", "G. 50". */
  letter: 'quetzal' | 'lempira' | 'guaraní' | null
}

/** Marks a currency name that `normalizeCurrencies` put in place of a symbol. */
export const CURRENCY_MARK = '¤'
const NO_CURRENCY = 'nada'

export const CURRENCIES: Record<string, [one: string, many: string, cent: string] | undefined> = {
  peso: ['peso', 'pesos', 'centavo'],
  dólar: ['dólar', 'dólares', 'centavo'],
  euro: ['euro', 'euros', 'céntimo'],
  libra: ['libra', 'libras', 'penique'],
  real: ['real', 'reales', 'centavo'],
  boliviano: ['boliviano', 'bolivianos', 'centavo'],
  bolívar: ['bolívar', 'bolívares', 'céntimo'],
  sol: ['sol', 'soles', 'céntimo'],
  quetzal: ['quetzal', 'quetzales', 'centavo'],
  lempira: ['lempira', 'lempiras', 'centavo'],
  colón: ['colón', 'colones', 'céntimo'],
  córdoba: ['córdoba', 'córdobas', 'centavo'],
  guaraní: ['guaraní', 'guaraníes', 'céntimo'],
  balboa: ['balboa', 'balboas', 'centésimo'],
  bs: ['be ese', 'be ese', 'centavo'],
}

const PESO_COUNTRIES: Record<string, string> = {
  ar: 'argentina|argentin[oa]s?|buenos aires',
  cl: 'chile|chilen[oa]s?',
  co: 'colombia|colombian[oa]s?|bogotá|medellín',
  cu: 'cuba|cuban[oa]s?',
  do: 'república dominicana|dominican[oa]s?',
  mx: 'méxico|mexican[oa]s?',
  uy: 'uruguay|uruguay[oa]s?|montevideo',
}
const DOLLAR_COUNTRIES: Record<string, string> = {
  ec: 'ecuador|ecuatorian[oa]s?|quito|guayaquil',
  pa: 'panamá|panameñ[oa]s?',
  pr: 'puerto rico|puertorriqueñ[oa]s?',
  sv: 'el salvador|salvadoreñ[oa]s?',
  us: 'estados unidos|ee\\.\\s?uu\\.|estadounidenses?',
}
/** Countries with a symbol of their own, where "$" means US dollars. */
const OTHER_COUNTRIES = ['bo', 'cr', 'gt', 'hn', 'ni', 'pe', 'py', 've']
const LETTERS: Record<string, SpanishCurrencies['letter']> = { gt: 'quetzal', hn: 'lempira', py: 'guaraní' }
const LETTER_SYMBOLS = { quetzal: 'Q\\.?', lempira: 'L\\.?', guaraní: 'Gs?\\.?' }

const PREFIXES: [symbol: string, name: string][] = [
  ['US\\s?\\$|[Uu]\\$[Ss]|\\$us\\.?|USD\\s?\\$?|(?:CA|AU|A|NZ|HK)\\$', 'dólar'],
  ['(?:RD|MX|COP?|AR|CL|UY)\\s?\\$|(?:MXN|ARS|CLP|UYU|DOP)\\s?\\$?|COP\\s?(?=\\d{1,3}[.,]\\d{3})', 'peso'],
  ['R\\$', 'real'],
  ['C\\$', 'córdoba'],
  ['EUR|€', 'euro'],
  ['£', 'libra'],
  ['S/\\.?', 'sol'],
  ['B/\\.?', 'balboa'],
  ['Lps\\.?', 'lempira'],
  ['₡', 'colón'],
  ['₲|Gs?\\.\\s?(?=\\d{1,3}(?:\\.\\d{3})+)', 'guaraní'],
]
const SUFFIXES: [symbol: string, name: string][] = [
  ['USD|US\\$', 'dólar'],
  ['COP|MXN|ARS|CLP|UYU|DOP', 'peso'],
  ['EUR|€', 'euro'],
  ['£', 'libra'],
]

const SCALES = String.raw`(?:\s?(?:mil|mill[oó]n|millones|bill[oó]n|billones)(?!\p{L}))*`
const NAMES = Object.values(CURRENCIES)
  .flatMap((names) => names?.slice(0, 2) ?? [])
  .join('|')
const before = (symbol: string) => new RegExp(String.raw`(?<![\p{L}\p{N}$])(?:${symbol})\s?(?=\d)`, 'gu')
const after = (symbol: string) =>
  new RegExp(String.raw`(?<=\d${SCALES})\s?(?:${symbol})(?![\p{L}\p{N}])`, 'gu')

const PREFIX_RULES = PREFIXES.map(([symbol, name]) => [before(symbol), name] as const)
const SUFFIX_RULES = SUFFIXES.map(([symbol, name]) => [after(symbol), name] as const)
const DOLLAR = before('\\$')
const DOLLAR_AFTER = after('\\$(?!\\s?\\d)')
const BS = before('Bs\\.?')
const BS_AFTER = after('Bs\\.?')
const LONE_BS = /(?<!\p{L})Bs(?!\p{L})\.?/gu
/** A symbol whose currency is also named after the amount: "$5.000 COP", "$5.000 de pesos". */
const NAMED_TWICE = new RegExp(
  String.raw`¤\p{L}+\s(?=\d+(?:[.,]\d+)*${SCALES}\s?(?:¤\p{L}+(?!\s\d)|(?:de\s)?(?:${NAMES})(?!\p{L})))`,
  'gu',
)

const count = (text: string, words: string) =>
  text.match(new RegExp(`(?<!\\p{L})(?:${words})(?!\\p{L})`, 'giu'))?.length ?? 0

const most = (text: string, countries: Record<string, string>) =>
  Math.max(...Object.values(countries).map((words) => count(text, words)))

const dominates = (a: number, b: number) => a >= TTS_CURRENCY_MIN_MENTIONS && a >= b * TTS_CURRENCY_DOMINANCE

function dollarInText(text: string): SpanishCurrencies['dollar'] {
  const pesos = most(text, PESO_COUNTRIES) + count(text, 'pesos')
  const dollars = most(text, DOLLAR_COUNTRIES)
  return dominates(pesos, dollars) ? 'peso' : dominates(dollars, pesos) ? 'dólar' : null
}

function bsInText(text: string): SpanishCurrencies['bs'] {
  const bolivia = count(text, 'bolivia|bolivian[oa]s?')
  const venezuela = count(text, 'venezuela|venezolan[oa]s?|bolívares|caracas')
  return bolivia === venezuela ? null : bolivia > venezuela ? 'boliviano' : 'bolívar'
}

/** Judges by the country of the website, then by the declared language, then by the words of the article. */
export function detectCurrencies(text: string, hostname: string, declaredLang: string): SpanishCurrencies {
  const country = [hostname.split('.').pop(), declaredLang.split(/[-_]/).pop()]
    .map((code) => code?.toLowerCase() ?? '')
    .find((code) => code in PESO_COUNTRIES || code in DOLLAR_COUNTRIES || OTHER_COUNTRIES.includes(code))
  return {
    dollar: !country ? dollarInText(text) : country in PESO_COUNTRIES ? 'peso' : 'dólar',
    bs: country === 'bo' ? 'boliviano' : country === 've' ? 'bolívar' : bsInText(text),
    letter: LETTERS[country ?? ''] ?? null,
  }
}

/** Replaces currency symbols next to amounts with marked currency names: "RD$ 50" becomes "¤peso 50". */
export function normalizeCurrencies(text: string, { dollar, bs, letter }: SpanishCurrencies): string {
  const bolivar = bs ?? 'bs'
  let out = text
    .replace(/(?<=\d)\s?MM(?!\p{L})/gu, ' millones')
    .replace(/(?<=\d)\s?mdp(?!\p{L})/gu, ' millones ¤peso')
    .replace(/(?<=\d)\s?mdd(?!\p{L})/gu, ' millones ¤dólar')
  for (const [pattern, name] of SUFFIX_RULES) out = out.replace(pattern, ` ¤${name}`)
  for (const [pattern, name] of PREFIX_RULES) out = out.replace(pattern, `¤${name} `)
  if (letter) out = out.replace(before(LETTER_SYMBOLS[letter]), `¤${letter} `)
  return out
    .replace(DOLLAR, `¤${dollar ?? NO_CURRENCY} `)
    .replace(DOLLAR_AFTER, ` ¤${dollar ?? NO_CURRENCY}`)
    .replace(BS, `¤${bolivar} `)
    .replace(BS_AFTER, ` ¤${bolivar}`)
    .replace(LONE_BS, CURRENCIES[bolivar]?.[1] ?? '')
    .replace(NAMED_TWICE, '')
    .replace(/(?<![^\s(])[-\u2212](?=¤)/g, 'menos ')
    .replace(/(?<=\d)\s?[-\u2013]\s?(?=¤)/g, ' a ')
}
