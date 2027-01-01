import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { TtsLanguage } from '../../config.ts'
import { spellFrench } from './french.ts'
import { spellGerman } from './german.ts'
import { spellNumbers } from './english.ts'
import { spellPhones } from './phones.ts'

const SPOKEN: Record<TtsLanguage, [string, string][]> = {
  de: [
    ['unter 030 123456 erreichbar', 'unter null drei null, eins zwei drei vier fünf sechs erreichbar'],
    ['(030) 1234-0.', 'null drei null, eins zwei drei vier, null.'],
    ['(0221-123456)', '(null zwei zwei eins, eins zwei drei vier fünf sechs)'],
    ['0171 / 1234567', 'null eins sieben eins, eins zwei drei vier fünf sechs sieben'],
    ['+49 (0)30 123456', 'plus vier neun, drei null, eins zwei drei vier fünf sechs'],
    ['0049 30 123456', 'null null vier neun, drei null, eins zwei drei vier fünf sechs'],
    ['Tel. 123456', 'Tel. eins zwei drei vier fünf sechs'],
    ['Telefon: 12345', 'Telefon: eins zwei drei vier fünf'],
    ['030 123456 10 Uhr', 'null drei null, eins zwei drei vier fünf sechs 10 Uhr'],
  ],
  en: [
    ['(555) 123-4567', 'five five five, one two three, four five six seven'],
    ['1-800-555-0199', 'one, eight zero zero, five five five, zero one nine nine'],
    ['020 7946 0958', 'zero two zero, seven nine four six, zero nine five eight'],
    ['+44 20 7946 0958', 'plus four four, two zero, seven nine four six, zero nine five eight'],
    ['Phone: 555-1234', 'Phone: five five five, one two three four'],
  ],
  fr: [
    ['06 12 34 56 78', 'zéro six, douze, trente-quatre, cinquante-six, soixante-dix-huit'],
    ['01.02.34.56.78', 'zéro un, zéro deux, trente-quatre, cinquante-six, soixante-dix-huit'],
    ['0612345678', 'zéro six, douze, trente-quatre, cinquante-six, soixante-dix-huit'],
    ['+33 6 12 34 56 78', 'plus trente-trois, six, douze, trente-quatre, cinquante-six, soixante-dix-huit'],
    ['0800 123 456', 'zéro huit zéro zéro, un deux trois, quatre cinq six'],
  ],
  es: [
    ['al 912 345 678', 'al nueve uno dos, tres cuatro cinco, seis siete ocho'],
    ['91 123 45 67', 'nueve uno, uno dos tres, cuatro cinco, seis siete'],
    ['55 1234 5678', 'cinco cinco, uno dos tres cuatro, cinco seis siete ocho'],
    ['+34 612 345 678', 'más tres cuatro, seis uno dos, tres cuatro cinco, seis siete ocho'],
  ],
  it: [
    ['02 1234567', 'zero due, uno due tre quattro cinque sei sette'],
    ['333 123 4567', 'tre tre tre, uno due tre, quattro cinque sei sette'],
    ['800 123456', 'otto zero zero, uno due tre quattro cinque sei'],
  ],
  pt: [
    ['(11) 91234-5678', 'um um, nove um dois três quatro, cinco seis sete oito'],
    ['0800 123 4567', 'zero oito zero zero, um dois três, quatro cinco seis sete'],
    ['+55 11 91234-5678', 'mais cinco cinco, um um, nove um dois três quatro, cinco seis sete oito'],
  ],
  nl: [
    ['06-12345678', 'nul zes, één twee drie vier vijf zes zeven acht'],
    ['020 123 45 67', 'nul twee nul, één twee drie, vier vijf, zes zeven'],
    ['0800-1234', 'nul acht nul nul, één twee drie vier'],
  ],
}

const UNCHANGED = [
  '01067 Dresden',
  '2019\u20132024',
  '2019-2024',
  '12.500',
  '1.000.001',
  '1 000 000',
  '900 000 000',
  '+12 500 000',
  '05.10.2024',
  '05/10/2024',
  '2026-03-21',
  '05-10-2024',
  '09.00-17.00',
  '08:30-12:30',
  '09.00\u201317.00',
  '0,5',
  '007',
  '3.1415926535',
  '978-3-16-148410-0',
  '12345678901234567890',
  '€ 300 123 4567',
]

for (const [lang, cases] of Object.entries(SPOKEN) as [TtsLanguage, [string, string][]][]) {
  void test(`${lang}: reads phone numbers digit by digit`, () => {
    for (const [input, expected] of cases) {
      const spoken = spellPhones(input, lang)
      assert.equal(lang === 'fr' ? spellFrench(spoken) : spoken, expected)
    }
  })
  void test(`${lang}: leaves other numbers alone`, () => {
    for (const text of UNCHANGED) assert.equal(spellPhones(text, lang), text)
  })
}

void test('survives the rules of the language', () => {
  assert.equal(
    spellGerman(
      spellPhones('Die Hotline sei Mo.\u2013Fr. von 9\u201317 Uhr unter 030 123456 erreichbar', 'de'),
    ),
    'Die Hottlein sei Montag bis Freitag von neun bis siebzehn Uhr unter null drei null, eins zwei drei vier fünf sechs erreichbar',
  )
  assert.equal(
    spellNumbers(spellPhones('Call 555-123-4567 in 2026.', 'en')),
    'Call five five five, one two three, four five six seven in twenty twenty-six.',
  )
})
