import { test } from 'node:test'
import assert from 'node:assert/strict'
import { splitSentences } from './sentences.ts'

const split = (text: string, lang?: string) =>
  splitSentences(text, lang).map(({ start, end }) => text.slice(start, end))

void test('splits sentences and drops surrounding whitespace', () => {
  assert.deepEqual(split('  One here.  Two there!\nThree? '), ['One here.', 'Two there!', 'Three?'])
})

void test('keeps abbreviations, initials and decimals together', () => {
  assert.deepEqual(split('Dr. Smith met J. K. Rowling. It cost $3.5 billion.'), [
    'Dr. Smith met J. K. Rowling.',
    'It cost $3.5 billion.',
  ])
  assert.deepEqual(split('He moved to the U.S. Army base.'), ['He moved to the U.S. Army base.'])
})

void test('keeps text that ends in an abbreviation', () => {
  assert.deepEqual(split('See Smith vs.'), ['See Smith vs.'])
})

void test('skips segments without words', () => {
  assert.deepEqual(split('* * *'), [])
})

void test('keeps German abbreviations and ordinals together', () => {
  assert.deepEqual(split('Das gilt z. B. für Dr. Müller. Am 3. Oktober kam er.', 'de'), [
    'Das gilt z. B. für Dr. Müller.',
    'Am 3. Oktober kam er.',
  ])
  assert.deepEqual(split('Im 19. Jahrhundert. Er ist 14. Das reicht.', 'de'), [
    'Im 19. Jahrhundert.',
    'Er ist 14.',
    'Das reicht.',
  ])
})
