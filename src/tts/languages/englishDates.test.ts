import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spellNumbers } from './english.ts'
import { detectDateOrder, spellDates, type DateOrder } from './englishDates.ts'

const speak = (text: string, order?: DateOrder) => spellNumbers(spellDates(text, order))

void test('speaks dates', () => {
  const cases: [string, string][] = [
    ['residence by Jan. 10, 2027.', 'residence by January tenth, twenty twenty-seven.'],
    ['Netanyahu on Dec. 10, has stayed', 'Netanyahu on December tenth, has stayed'],
    ['on January 10, 2027, he', 'on January tenth, twenty twenty-seven, he'],
    ['in Sept. 2024 or Mar 2025', 'in September twenty twenty-four or March twenty twenty-five'],
    ['It ended in Dec.', 'It ended in December.'],
    ['in Dec. he left', 'in December he left'],
    ['Dec. 10-12', 'December tenth to twelfth'],
    ['Dec. 10\u201312, 2026', 'December tenth to twelfth, twenty twenty-six'],
    ['Dec. 30-Jan. 2', 'December thirtieth to January second'],
    ['on Dec. 10 and 12.', 'on December tenth and twelfth.'],
    ['on 10 January 2027', 'on the tenth of January twenty twenty-seven'],
    ['the 3rd March', 'the third of March'],
    ['a 10 Jan deadline', 'a tenth of January deadline'],
    ['10-12 May', 'the tenth to twelfth of May'],
    ['Sat., Mar. 3', 'Saturday, March third'],
    ['on Thurs. he left. It was Fri.', 'on Thursday he left. It was Friday.'],
    ['on 2026-03-21', 'on March twenty-first, twenty twenty-six'],
    ['9/11/01', 'September eleventh, two thousand one'],
    ['March 21st', 'March twenty-first'],
  ]
  for (const [input, expected] of cases) assert.equal(speak(input), expected)
})

void test('speaks numeric dates in the given order', () => {
  assert.equal(speak('3/4/2026'), 'March fourth, twenty twenty-six')
  assert.equal(speak('3/4/2026', 'dmy'), 'the third of April twenty twenty-six')
  assert.equal(speak('3/21/2026', 'dmy'), 'March twenty-first, twenty twenty-six')
  assert.equal(speak('21/3/2026', 'mdy'), 'the twenty-first of March twenty twenty-six')
})

void test('leaves other text alone', () => {
  const texts = [
    'you may 5',
    'Jan and Mar left',
    'March 21-year-old',
    'May 45',
    '9/11',
    '24/7',
    '2026-13-40',
    '45/45/2026',
    'the Sun. Then',
    'March 10:30',
    'Marching 3',
  ]
  for (const text of texts) assert.equal(spellDates(text), text)
})

void test('detects the date order by text, website and language', () => {
  const cases: [text: string, hostname: string, lang: string, expected: DateOrder][] = [
    ['on 3/21/2026 and 3/4/2026', 'www.bbc.co.uk', 'en-GB', 'mdy'],
    ['on 21/3/2026 and 3/4/2026', 'example.com', 'en-US', 'dmy'],
    ['on 21/3/2026 and 3/21/2026', 'example.com', 'en-GB', 'dmy'],
    ['', 'www.bbc.co.uk', 'en-US', 'dmy'],
    ['', 'www.nasa.gov', 'en-GB', 'mdy'],
    ['', 'example.com', 'en-AU', 'dmy'],
    ['', 'example.com', 'en', 'mdy'],
    ['', 'www.cbc.ca', 'en-CA', 'mdy'],
    ['', '', '', 'mdy'],
  ]
  for (const [text, hostname, lang, expected] of cases)
    assert.equal(detectDateOrder(text, hostname, lang), expected, `${hostname} ${lang} ${text}`)
})
