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

void test('keeps English dates together', () => {
  for (const text of [
    'The residence by Jan. 10, 2027.',
    'In Sept. 2024 it rained.',
    'On Sat. Mar. 3 he left.',
  ])
    assert.deepEqual(split(text), [text])
  assert.deepEqual(split('It ended in Dec. The next began.'), ['It ended in Dec.', 'The next began.'])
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

void test('keeps German durations and legal references together', () => {
  assert.deepEqual(split('Die Bahn hatte ca. 20 Min. Verspätung. Es dauert 2 Std. Danach ist Schluss.', 'de'), [
    'Die Bahn hatte ca. 20 Min. Verspätung.',
    'Es dauert 2 Std.',
    'Danach ist Schluss.',
  ])
  assert.deepEqual(split('Das gilt lt. § 5 Abs. 2 DSGVO. Gut.', 'de'), ['Das gilt lt. § 5 Abs. 2 DSGVO.', 'Gut.'])
})

void test('keeps German weekdays and their times together', () => {
  assert.deepEqual(split('Offen Mo.\u2013Fr. 9 Uhr bis 17 Uhr. Sa. 10 Uhr.', 'de'), [
    'Offen Mo.\u2013Fr. 9 Uhr bis 17 Uhr.',
    'Sa. 10 Uhr.',
  ])
})

void test('keeps abbreviations of the other languages together', () => {
  const cases: Record<string, string[]> = {
    fr: ['M. Dupont est né en 50 av. J.-C. à Rome.', 'Il dort.'],
    es: ['El Sr. López vive en EE. UU. desde mayo.', 'Es feliz.'],
    it: ['Il dott. Rossi arriva, p. es. domani.', 'Poi parte.'],
    pt: ['O Sr. Silva mora aqui, p. ex. hoje.', 'Ele dorme.'],
    nl: ['Dhr. Jansen werkt o.a. bij prof. De Vries.', 'Hij slaapt.'],
  }
  for (const [lang, sentences] of Object.entries(cases))
    assert.deepEqual(split(sentences.join(' '), lang), sentences)
})
