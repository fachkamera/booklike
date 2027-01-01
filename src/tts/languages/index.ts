import type { TtsLanguage } from '../../config'
import type { SpanishCurrencies } from './spanishCurrency'
import type { DateOrder } from './englishDates'
import { spellDomains } from './domains'
import { spellDates } from './englishDates'
import { spellDutch } from './dutch'
import { spellFrench } from './french'
import { spellGerman } from './german'
import { spellItalian } from './italian'
import { spellNumbers } from './english'
import { spellPhones } from './phones'
import { spellPortuguese } from './portuguese'
import { respell } from './englishRespell'
import { spellSpanish } from './spanish'

/** What ambiguous notations stand for in the article that is read. */
export interface SpeechHints {
  currencies?: SpanishCurrencies
  dateOrder?: DateOrder
}

const spell: Record<TtsLanguage, (text: string, hints: SpeechHints) => string> = {
  en: (text, { dateOrder }) => spellNumbers(spellDates(respell(text), dateOrder)),
  de: spellGerman,
  fr: spellFrench,
  es: (text, { currencies }) => spellSpanish(text, currencies),
  it: spellItalian,
  pt: spellPortuguese,
  nl: spellDutch,
}

/** Rewrites text so that the speech model of the language pronounces it correctly. */
export const toSpoken = (lang: TtsLanguage, text: string, hints: SpeechHints): string =>
  spell[lang](spellPhones(spellDomains(text, lang), lang), hints)
