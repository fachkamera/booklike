import {
  TTS_PHONE_CUED_MIN_DIGITS,
  TTS_PHONE_INTERNATIONAL_MIN_DIGITS,
  TTS_PHONE_MAX_DIGITS,
  TTS_PHONE_MIN_DIGITS,
  type TtsLanguage,
} from '../../config.ts'

interface PhoneRules {
  digits: string
  plus: string
  /** Words after which any longer number is a phone number. */
  cues: string
  /** Notations that are recognized as phone numbers without a cue. */
  national: string[]
  /** Leaves pairs of digits to be read as one number: "06 12" is "zéro six, douze". */
  readsPairs?: boolean
}

const GROUPS = String.raw`(?:[/.\u2011\u2013-]\d+|\s\d{2,})`
const AFTER_AREA = String.raw`(?:\s?[/\u2011\u2013-]\s?|\s)`
const NOT_ROUND = String.raw`(?!\d{3}\s\d{3}\s000)`

/** Numbers with an area code that starts with zero, in parentheses or not. */
const withArea = (area: string) => String.raw`(?:\(${area}\)\s?|${area}${AFTER_AREA}?)\d+${GROUPS}*`

const PHONE_RULES: Record<TtsLanguage, PhoneRules> = {
  en: {
    digits: 'zero one two three four five six seven eight nine',
    plus: 'plus',
    cues: 'tel|(?:tele)?phone(?:\\snumber)?|fax',
    national: [
      String.raw`(?:1[\s.-])?(?:\([2-9]\d{2}\)\s?|[2-9]\d{2}[\s.\u2011-])\d{3}[\s.\u2011-]\d{4}`,
      withArea(String.raw`0[1-9]\d{1,3}`),
    ],
  },
  de: {
    digits: 'null eins zwei drei vier fünf sechs sieben acht neun',
    plus: 'plus',
    cues: 'tel|telefon(?:nummer)?|fax',
    national: [withArea(String.raw`0[1-9]\d{1,4}`)],
  },
  fr: {
    digits: 'zéro un deux trois quatre cinq six sept huit neuf',
    plus: 'plus',
    cues: 't[ée]l|t[ée]l[ée]phone|fax',
    national: [
      String.raw`0[1-9]\d{0,2}(?:[\s./\u2011-]?\d{2,3}){3,4}`,
      String.raw`0\s?8\d{2}(?:[\s.]?\d{3}){2}`,
    ],
    readsPairs: true,
  },
  es: {
    digits: 'cero uno dos tres cuatro cinco seis siete ocho nueve',
    plus: 'más',
    cues: 'tel|tel[ée]f|tfno|tel[ée]fono|fax',
    national: [
      String.raw`[89]\d\s\d{3}\s\d{2}\s\d{2}`,
      String.raw`[6-9]\d{2}(?:[\s.-]\d{2}){3}`,
      String.raw`${NOT_ROUND}[6-9]\d{2}[\s-]\d{3}[\s-]\d{3}`,
      String.raw`(?:\(\d{2,3}\)\s?|\d{2,3}[\s-])(?!(?:19|20)\d{2}[\s-](?:19|20)\d{2})\d{3,4}[\s-]\d{4}`,
    ],
  },
  it: {
    digits: 'zero uno due tre quattro cinque sei sette otto nove',
    plus: 'più',
    cues: 'tel|telefono|fax|cell',
    national: [
      withArea(String.raw`0\d{1,3}`),
      String.raw`3\d{2}[\s./-]\d{6,7}`,
      String.raw`3\d{2}[\s.-]\d{3}[\s.-]\d{4}`,
      String.raw`3\d{2}[\s.-]\d{2}[\s.-]\d{2}[\s.-]\d{2,3}`,
      String.raw`${NOT_ROUND}(?:3\d{2}|80[03])\s\d{3}\s?\d{3}`,
    ],
  },
  pt: {
    digits: 'zero um dois três quatro cinco seis sete oito nove',
    plus: 'mais',
    cues: 'tel|telefone|fax|celular|whatsapp',
    national: [
      String.raw`(?:\(0?\d{2}\)\s?|0?[1-9]\d\s)(?:9\s?)?(?!(?:19|20)\d{2}[\s-](?:19|20)\d{2})\d{4}[\s\u2011-]\d{4}`,
      String.raw`9\d{4}[\s\u2011-]\d{4}`,
      String.raw`0[3589]00[\s-]\d{2,4}(?:[\s-]?\d{2,4}){1,2}`,
      String.raw`${NOT_ROUND}[29]\d{2}\s\d{3}\s\d{3}`,
    ],
  },
  nl: {
    digits: 'nul één twee drie vier vijf zes zeven acht negen',
    plus: 'plus',
    cues: 'tel|telefoon(?:nummer)?|fax',
    national: [withArea(String.raw`0[1-9]\d{0,2}`)],
  },
}

const INTERNATIONAL = String.raw`(?:\+|00)[1-9]\d{0,2}(?:\s?\(\d{1,4}\))?(?:[\s/.\u2011\u2013-]?\d+)+`
const DATE = String.raw`\d{1,2}(?<separator>[./-])\d{1,2}\k<separator>\d{2,4}(?![./-]?\d)`
const YEARS = String.raw`(?:19|20)\d{2}[\s\u2013-](?:19|20)\d{2}(?!\d)`
const START = String.raw`(?<![\p{L}\p{N}_+#/\u2011\u2013-]|[\p{N}][.,:\s(]|[$€£]\s?)(?!${DATE}|${YEARS})`
const END = String.raw`(?![\p{L}\p{N}_]|[.,:/\u2011\u2013-]\d|\s?(?:[%€$£°]|(?:Uhr|uur|h)(?!\p{L})))`

const PATTERNS = new Map<TtsLanguage, RegExp>()

function phonePattern(lang: TtsLanguage): RegExp {
  let pattern = PATTERNS.get(lang)
  if (!pattern) {
    const { cues, national } = PHONE_RULES[lang]
    const cued = String.raw`(?<=(?<!\p{L})(?:${cues})\.?\s?:?\s?)(?:\(\d+\)\s?)?\d+(?:[/\u2011\u2013-]\d+|\s\d{2,})*`
    pattern = new RegExp(
      `${START}(?:(?<international>${INTERNATIONAL})|(?<cued>${cued})|${national.join('|')})${END}`,
      'giu',
    )
    PATTERNS.set(lang, pattern)
  }
  return pattern
}

/** Reads phone numbers digit by digit, with a short pause between their groups. */
export function spellPhones(text: string, lang: TtsLanguage): string {
  const { digits, plus, readsPairs } = PHONE_RULES[lang]
  const words = digits.split(' ')
  return text.replace(phonePattern(lang), (match: string, ...args: unknown[]) => {
    const { international, cued } = args[args.length - 1] as Record<string, string | undefined>
    const min = international
      ? TTS_PHONE_INTERNATIONAL_MIN_DIGITS
      : cued
        ? TTS_PHONE_CUED_MIN_DIGITS
        : TTS_PHONE_MIN_DIGITS[lang]
    const number = international ? match.replace('(0)', ' ') : match
    const count = number.replace(/\D/g, '').length
    if (count < min || count > TTS_PHONE_MAX_DIGITS) return match
    const isUngrouped = readsPairs && /^0\d{9}$/.test(number)
    const groups = number.match(isUngrouped ? /\d{2}/g : /\d+/g)!
    const spoken = groups.map((group) =>
      readsPairs && group.length === 2 ? group : Array.from(group, (d) => words[Number(d)]).join(' '),
    )
    return (number.startsWith('+') ? `${plus} ` : '') + spoken.join(', ')
  })
}
