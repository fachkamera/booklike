import { test } from 'node:test'
import assert from 'node:assert/strict'
import { splitToFit } from './split.ts'

const countWords = (text: string) => text.split(' ').length

void test('keeps text that fits', () => {
  assert.deepEqual(splitToFit('one, two three', countWords, 3), ['one, two three'])
})

void test('splits at commas where possible', () => {
  assert.deepEqual(splitToFit('a b c, d e f, g h i', countWords, 6), ['a b c, d e f,', 'g h i'])
})

void test('splits after a closing quote or bracket that follows a comma', () => {
  assert.deepEqual(splitToFit('a b c "d e," f g h', countWords, 6), ['a b c "d e,"', 'f g h'])
  assert.deepEqual(splitToFit('a b c (d e;) f g h', countWords, 6), ['a b c (d e;)', 'f g h'])
})

void test('keeps a slightly too long clause whole', () => {
  assert.deepEqual(splitToFit('a b, c d e f g, h i', countWords, 4, 5), ['a b,', 'c d e f g,', 'h i'])
  assert.deepEqual(splitToFit('a b c d e f', countWords, 4, 5), ['a b c', 'd e f'])
})

void test('leaves no stray word when there is no comma', () => {
  assert.deepEqual(splitToFit('a b c d e f g', countWords, 6), ['a b c d', 'e f g'])
})

void test('splits only the clause that is too long', () => {
  assert.deepEqual(splitToFit('a b, c d e f g h, i j', countWords, 5), ['a b,', 'c d e', 'f g h,', 'i j'])
})

void test('keeps a single word that is over the limit', () => {
  assert.deepEqual(splitToFit('abc de', (text) => text.length, 2), ['abc', 'de'])
})
