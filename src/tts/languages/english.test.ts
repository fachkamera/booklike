import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spellNumbers } from './english.ts'

const CASES: Record<string, [string, string][]> = {
  years: [
    ['In 2026, we', 'In twenty twenty-six, we'],
    ["2008's", "two thousand eight's"],
    ['1998.', 'nineteen ninety-eight.'],
    ['1905 1900 2000 2010', 'nineteen oh five nineteen hundred two thousand twenty ten'],
  ],
  decades: [
    ['the 1990s', 'the nineteen nineties'],
    ['the \u201990s', 'the nineties'],
    ['the 1800s, 2000s and 2010s', 'the eighteen hundreds, two thousands and twenty tens'],
  ],
  'plain numbers': [
    ['17 of 350', 'seventeen of three hundred fifty'],
    ['12,500 and 2,026', 'twelve thousand five hundred and two thousand twenty-six'],
    ['3.14 or 0.5', 'three point one four or zero point five'],
    ['a 20-year-old', 'a twenty-year-old'],
    ['1,000,001', 'one million one'],
  ],
  ordinals: [
    ['March 21st', 'March twenty-first'],
    ['19th-century', 'nineteenth-century'],
    ['12th, 20th, 100th', 'twelfth, twentieth, one hundredth'],
  ],
  'percentages and money': [
    ['45% to $3.5 billion', 'forty-five percent to three point five billion dollars'],
    ['$2026', 'two thousand twenty-six dollars'],
    ['$1, \u20ac2.50, \u00a30.99', 'one dollar, two euros and fifty cents, ninety-nine pence'],
    ['US$20bn or $5M', 'twenty billion dollars or five million dollars'],
    ['$5 more', 'five dollars more'],
  ],
  units: [
    ['more than 30 mi. northwest of Jerusalem', 'more than thirty miles northwest of Jerusalem'],
    ['It is 30 mi.', 'It is thirty miles.'],
    ['(about 30 mi.) It', '(about thirty miles.) It'],
    ['1 mi. away, 1.5 km', 'one mile away, one point five kilometers'],
    ['a 30-mi. hike', 'a thirty-mile hike'],
    ['5 ft. 6 in. tall', 'five feet six inches tall'],
    ['5 in total', 'five in total'],
    ['6-in-1', 'six-in-1'],
    ['30 mi. (48 km) from', 'thirty miles (forty-eight kilometers) from'],
    ['3 million sq. mi. of land', 'three million square miles of land'],
    ['10\u201320 km', 'ten to twenty kilometers'],
    ['1905 m high', 'one thousand nine hundred five meters high'],
    [
      '60 mph, 100 km/h, 20 m²',
      'sixty miles per hour, one hundred kilometers per hour, twenty square meters',
    ],
    ['20°C, 68 °F, 90°', 'twenty degrees Celsius, sixty-eight degrees Fahrenheit, ninety degrees'],
    ['$5 m and $3.5 m', 'five million dollars and three point five million dollars'],
  ],
  'unit ranges, fractions and negative temperatures': [
    ['10-20 km', 'ten to twenty kilometers'],
    ['a 5-10-mi. hike', 'a five to ten-mile hike'],
    ['won 10-20 in', 'won 10-20 in'],
    ['1/2 mi. away', 'half a mile away'],
    [
      '3/4 mi., 1/4 oz, 1/8 in. thick',
      'three quarters of a mile, a quarter of an ounce, one eighth of an inch thick',
    ],
    ['2 1/2 mi.', 'two and a half miles.'],
    ['2½ mi or ½ mi', 'two and a half miles or half a mile'],
    ['5 3/8 in. by 1 3/4 in. wide', 'five and three eighths inches by one and three quarter inches wide'],
    ['a 1/2-in. pipe, a 1 1/2-in. pipe', 'a half-inch pipe, a one-and-a-half-inch pipe'],
    ['1\u20131½ mi', 'one to one and a half miles'],
    ['9/11 and 24/7 in', '9/11 and 24/7 in'],
    ['-5°C', 'minus five degrees Celsius'],
    ['(\u22125.5 °F)', '(minus five point five degrees Fahrenheit)'],
    ['between -5 and -10°C', 'between minus five and minus ten degrees Celsius'],
    ['$5-10 m', '$5-10 m'],
  ],
  ranges: [
    ['2019\u20132024', 'twenty nineteen to twenty twenty-four'],
    ['2019-2024', 'twenty nineteen to twenty twenty-four'],
    ['10\u201320%', 'ten to twenty percent'],
    ['$3\u20135 billion', 'three to five billion dollars'],
    ['$3\u2013$5 billion', 'three to five billion dollars'],
  ],
}

for (const [name, cases] of Object.entries(CASES))
  void test(`spells out ${name}`, () => {
    for (const [input, expected] of cases) assert.equal(spellNumbers(input), expected)
  })

void test('leaves codes, versions, times and phone numbers alone', () => {
  const texts = [
    'GPT-4',
    'B2B',
    '5G',
    'v2.0',
    '1.2.3',
    '10:30',
    '555-1234',
    '(555) 123-4567',
    '007',
    '2026-03-21',
    '#1',
    '9/11',
  ]
  for (const text of texts) assert.equal(spellNumbers(text), text)
})
