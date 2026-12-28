import type { TtsLanguage } from '../config'
import { spellGerman } from './german'
import { spellNumbers } from './numbers'
import { respell } from './respell'

/** Rewrites text so that the speech model of the language pronounces it correctly. */
export const toSpoken: Record<TtsLanguage, (text: string) => string> = {
  en: (text) => spellNumbers(respell(text)),
  de: spellGerman,
}
