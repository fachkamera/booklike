import type { TtsLanguage } from '../config'
import type { SpanishCurrencies } from './currency'
import { spellDutch } from './dutch'
import { spellFrench } from './french'
import { spellGerman } from './german'
import { spellItalian } from './italian'
import { spellNumbers } from './numbers'
import { spellPortuguese } from './portuguese'
import { respell } from './respell'
import { spellSpanish } from './spanish'

/** Rewrites text so that the speech model of the language pronounces it correctly. */
export const toSpoken: Record<TtsLanguage, (text: string, currencies?: SpanishCurrencies) => string> = {
  en: (text) => spellNumbers(respell(text)),
  de: spellGerman,
  fr: spellFrench,
  es: spellSpanish,
  it: spellItalian,
  pt: spellPortuguese,
  nl: spellDutch,
}
