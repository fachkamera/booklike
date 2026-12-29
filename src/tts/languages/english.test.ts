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
