import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spellGerman } from './german.ts'

const CASES: Record<string, [string, string][]> = {
  'years and decades': [
    ['Seit 2026 und 1998.', 'Seit zweitausendsechsundzwanzig und neunzehnhundertachtundneunzig.'],
    ['um die 2000er-Jahre', 'um die zweitausender-Jahre'],
    ['die 1990er Jahre', 'die neunzehnhundertneunziger Jahre'],
    ['2019\u20132024', 'zweitausendneunzehn bis zweitausendvierundzwanzig'],
  ],
  numbers: [
    ['12.500 von 350', 'zwölftausendfünfhundert von dreihundertfünfzig'],
    ['4,5 Prozent', 'vier Komma fünf Prozent'],
    ['17, 21, 101', 'siebzehn, einundzwanzig, einhunderteins'],
    ['1.000.001', 'eine Million eins'],
    ['ab 14 Jahren', 'ab vierzehn Jahren'],
    ['eine 20-Jährige', 'eine zwanzigjährige'],
    ['1 Liter, Platz 1.', 'ein Liter, Platz eins.'],
  ],
  'dates, times and ordinals': [
    ['am 3. Oktober', 'am dritten Oktober'],
    ['Der 1. Mai', 'Der erste Mai'],
    ['im 19. Jahrhundert', 'im neunzehnten Jahrhundert'],
    ['das 21. Jahrhundert', 'das einundzwanzigste Jahrhundert'],
    ['am 24.12.2026', 'am vierundzwanzigsten Dezember zweitausendsechsundzwanzig'],
    ['Um 10:47 Uhr, 10.30 Uhr, 1:00 Uhr', 'Um zehn Uhr siebenundvierzig, zehn Uhr dreißig, ein Uhr'],
    ['gewann 3:2', 'gewann drei zu zwei'],
  ],
  'money and units': [
    ['20 \u20ac', 'zwanzig Euro'],
    ['2,50 Euro', 'zwei Euro fünfzig'],
    ['3,5 Mrd. \u20ac', 'drei Komma fünf Milliarden Euro'],
    ['$5 Millionen', 'fünf Millionen Dollar'],
    ['45% bei 30 °C', 'fünfundvierzig Prozent bei dreißig Grad Celsius'],
    ['120 km/h, 5 km, 3 m', 'einhundertzwanzig Kilometer pro Stunde, fünf Kilometer, drei Meter'],
    ['1 Million Euro', 'eine Million Euro'],
  ],
  abbreviations: [
    ['Das gilt z. B. für Dr. Müller', 'Das gilt zum Beispiel für Doktor Müller'],
    ['in der "Zitrus" um 3', 'in der "Zitrus" um drei'],
    ['z.B., d.h. und bzw.', 'zum Beispiel, das heißt und beziehungsweise'],
  ],
}

for (const [name, cases] of Object.entries(CASES))
  void test(`German: spells out ${name}`, () => {
    for (const [input, expected] of cases) assert.equal(spellGerman(input), expected)
  })

void test('German: leaves no digits behind', () => {
  for (const text of [
    'CO2',
    'B2B',
    '1.2.3',
    '0221-123456',
    'GPT-4',
    '1/2',
    '2026-03-21',
    '3.14',
    '12345678901234567890',
  ])
    assert.doesNotMatch(spellGerman(text), /\d/)
})
