import { TTS_URL_PATH_MAX_CHARS, TTS_URL_PATH_MAX_SEGMENTS, type TtsLanguage } from '../../config.ts'

interface UrlWords {
  at: string
  dot: string
  slash: string
  /** Two-letter endings that are read as a word instead of letter by letter. */
  words: string[]
  /** Spoken spelling of endings whose letters the speech model runs together. */
  spoken?: Record<string, string>
}

const URL_WORDS: Record<TtsLanguage, UrlWords> = {
  en: { at: 'at', dot: 'dot', slash: 'slash', words: ['co', 'me'] },
  de: { at: 'ät', dot: 'Punkt', slash: 'Slash', words: ['co'], spoken: { de: 'Deh Eh' } },
  fr: { at: 'arobase', dot: 'point', slash: 'slash', words: ['co'] },
  es: { at: 'arroba', dot: 'punto', slash: 'barra', words: ['co', 'es', 'ar'] },
  it: { at: 'chiocciola', dot: 'punto', slash: 'barra', words: ['co', 'it'] },
  pt: { at: 'arroba', dot: 'ponto', slash: 'barra', words: ['co'] },
  nl: { at: 'apenstaartje', dot: 'punt', slash: 'slash', words: ['co'] },
}

const LONG_ENDINGS =
  'com|org|net|edu|gov|info|biz|app|dev|blog|shop|store|online|site|tech|cloud|news|wiki|page|berlin|hamburg|wien'
const SHORT_ENDINGS =
  'de|at|ch|li|lu|eu|uk|us|ca|au|nz|ie|fr|be|es|mx|ar|cl|pe|uy|bo|ve|ec|py|it|pt|br|nl|dk|se|no|fi|pl|cz|ru|ua|jp|cn|in|io|ai|co|me|tv|fm|gg|ly|sh|so|to|im'

const LABEL = String.raw`[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?`
const LONG_LABEL = String.raw`[\p{L}\p{N}][\p{L}\p{N}-]*[\p{L}\p{N}]`
const URL = new RegExp(
  String.raw`(?<![\p{L}\p{N}@._/-])(?:https?:\/\/)?(?:www\.)?` +
    String.raw`((?:${LABEL}\.)*(?:${LABEL}\.(?:${LONG_ENDINGS})|${LONG_LABEL}\.(?:${SHORT_ENDINGS})))` +
    String.raw`(?![\p{L}\p{N}@_]|\.[\p{L}\p{N}])(?::\d+(?=\/))?([/?#][^\s<>"\u201c\u201d\u00ab\u00bb]*)?`,
  'gu',
)
const EMAIL = new RegExp(
  String.raw`(?<![\p{L}\p{N}@._/+-])(?:mailto:)?([\p{L}\p{N}]+(?:[._-]+[\p{L}\p{N}]+)*)@((?:${LABEL}\.)+\p{L}{2,})` +
    String.raw`(?![\p{L}\p{N}@_]|\.[\p{L}\p{N}])`,
  'gu',
)
const TRAILING_PUNCTUATION = /[.,;:!?)\]'\u2018\u2019\u2026]+$/
const SIMPLE_PATH = new RegExp(
  String.raw`^(?:\/[\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*){1,${TTS_URL_PATH_MAX_SEGMENTS}}\/?$`,
  'u',
)

/** Writes web and email addresses the way they are spoken, because the speech model takes their dots for sentence ends. */
export function spellDomains(text: string, lang: TtsLanguage): string {
  const { at, dot, slash, words, spoken } = URL_WORDS[lang]
  const speakDomain = (domain: string) => {
    const labels = domain.split('.')
    const ending = labels.pop()!
    const isWord = ending.length > 2 || words.includes(ending.toLowerCase())
    const letters = spoken?.[ending.toLowerCase()] ?? Array.from(ending.toUpperCase()).join(' ')
    return [...labels, isWord ? ending : letters].join(` ${dot} `)
  }
  const withoutEmails = text.replace(EMAIL, (_, name: string, domain: string) => {
    const spokenName = name.replaceAll('.', ` ${dot} `).replaceAll('_', ' ')
    return `${spokenName} ${at} ${speakDomain(domain)}`
  })
  return withoutEmails.replace(URL, (_, domain: string, tail: string = '') => {
    const stop = TRAILING_PUNCTUATION.exec(tail)?.[0] ?? ''
    const path = tail.slice(0, tail.length - stop.length)
    const isSpoken = path.length <= TTS_URL_PATH_MAX_CHARS && SIMPLE_PATH.test(path)
    const segments = isSpoken ? path.split('/').filter(Boolean) : []
    return (
      speakDomain(domain) +
      segments.map((segment) => ` ${slash} ${segment.replace(/[-_]/g, ' ')}`).join('') +
      stop
    )
  })
}
