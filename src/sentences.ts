const ABBREVIATIONS: Record<string, string> = {
  en: String.raw`Mr|Mrs|Ms|Dr|Prof|St|Sr|Jr|vs|No|Gen|Sen|Rep|Gov|Lt|Col|Sgt|Capt|Rev|Fig|approx|e\.g|i\.e|cf|[A-Z]|(?:[A-Z]\.)+[A-Z]`,
  de: String.raw`Dr|Prof|Hr|Fr|St|Nr|Str|Abs|Art|Bd|Mio|Mrd|Tel|bzw|bspw|ca|ggf|evtl|inkl|zzgl|sog|vgl|lt|geb|gest|max|min|\p{L}|(?:\p{L}\.)+\p{L}`,
  fr: String.raw`M|MM|Dr|Pr|St|Ste|env|p\.\s?ex|c\.-à-d|av|apr|J\.-C|art|vol|chap|fig|cf|\p{Lu}|(?:\p{Lu}\.)+\p{Lu}`,
  es: String.raw`Bs|Gs|Lps|S/|B/|Sr|Sra|Sres|Dr|Dra|Ud|Uds|Prof|Lic|Ing|núm|aprox|art|pág|vol|fig|p\.\s?ej|EE|[aApd]|\p{Lu}|(?:\p{L}\.\s?)+\p{L}`,
  it: String.raw`[sS]ig|[dD]ott|[pP]rof|[iI]ng|[aA]vv|ca|art|pag|vol|fig|cfr|p\.\s?es|per es|[apd]|\p{Lu}|(?:\p{L}\.\s?)+\p{L}`,
  pt: String.raw`Sr|Sra|Dr|Dra|Prof|Profa|Eng|aprox|art|pág|vol|fig|p\.\s?ex|[apd]|\p{Lu}|(?:\p{L}\.\s?)+\p{L}`,
  nl: String.raw`[dD]hr|[mM]evr|[mM]w|[dD]r|[dD]rs|[pP]rof|[iI]r|[mM]r|[nN]r|St|ca|bijv|bv|resp|incl|excl|blz|art|vgl|geb|\p{L}|(?:\p{L}\.)+\p{L}`,
}

const GERMAN_ORDINAL = /(?:^|[^\d.,])\d{1,2}\.\s*$/
const GERMAN_DURATION = /\d\s?(?:Min|Std|Sek)\.\s*$/
const GERMAN_WEEKDAY = /(?:^|[^\p{L}\p{N}])(?:Mo|Di|Mi|Do|Fr|Sa|So)\.\s*$/u
const GERMAN_SENTENCE_START =
  /^(?:Das|Der|Die|Den|Dem|Ein|Eine|Er|Sie|Es|Ich|Wir|Ihr|In|Im|Am|An|Auf|Bei|Mit|Nach|Und|Aber|Doch|Dann|Da|Dabei|Damit|Dazu|Danach|Dort|So|Auch|Als|Wenn|Weil|Was|Wer|Wie|Für|Zu|Zum|Zur|Seit|Heute|Nun|Jetzt)(?!\p{L})/u

const ENGLISH_MONTH = /(?:^|[^\p{L}\p{N}])(?:Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\.\s*$/u
const ENGLISH_WEEKDAY = /(?:^|[^\p{L}\p{N}])(?:Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\.\s*$/u
const ENGLISH_DATE =
  /^(?:Jan|Feb|Mar|Apr|May|June?|July?|Aug|Sept?|Oct|Nov|Dec|January|February|March|April|August|September|October|November|December)(?!\p{L})/u

export interface TextSpan {
  start: number
  end: number
}

/** Splits text into sentences, as offsets into `text` without surrounding whitespace. */
export function splitSentences(text: string, lang = 'en'): TextSpan[] {
  const abbreviation = new RegExp(
    `(?:^|[\\s("'\u201c\u2018\u201e])(?:${ABBREVIATIONS[lang] ?? ABBREVIATIONS.en})\\.\\s*$`,
    'u',
  )
  const continues = (raw: string, rest: string) =>
    abbreviation.test(raw) ||
    (lang === 'en' &&
      ((ENGLISH_MONTH.test(raw) && /^\d/.test(rest)) ||
        (ENGLISH_WEEKDAY.test(raw) && ENGLISH_DATE.test(rest)))) ||
    (lang === 'de' &&
      (((GERMAN_ORDINAL.test(raw) || GERMAN_DURATION.test(raw)) && !GERMAN_SENTENCE_START.test(rest)) ||
        (GERMAN_WEEKDAY.test(raw) && /^\d/.test(rest))))
  const spans: TextSpan[] = []
  let open = -1
  for (const { segment, index } of new Intl.Segmenter(lang, { granularity: 'sentence' }).segment(text)) {
    if (open < 0) open = index
    const end = index + segment.length
    const raw = text.slice(open, end)
    if (end < text.length && continues(raw, text.slice(end))) continue
    const start = open
    open = -1
    if (!/[\p{L}\p{N}]/u.test(raw)) continue
    spans.push({ start: start + raw.length - raw.trimStart().length, end: start + raw.trimEnd().length })
  }
  return spans
}
