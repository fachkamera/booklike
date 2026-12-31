import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { TtsLanguage } from '../../config.ts'
import { spellDomains } from './domains.ts'
import { spellGerman } from './german.ts'
import { spellSpanish } from './spanish.ts'

const check = (lang: TtsLanguage, cases: [string, string][]) => {
  for (const [input, expected] of cases) assert.equal(spellDomains(input, lang), expected)
}

void test('spells out domains', () => {
  check('de', [
    [
      'auf seiner Website drugcom.de vor den Liquids.',
      'auf seiner Website drugcom Punkt Deh Eh vor den Liquids.',
    ],
    ['Mehr auf Spiegel.de. Dann', 'Mehr auf Spiegel Punkt Deh Eh. Dann'],
    ['Lies orf.at und heise.de', 'Lies orf Punkt A T und heise Punkt Deh Eh'],
    ['die t-online.de-Redaktion', 'die t-online Punkt Deh Eh-Redaktion'],
  ])
  check('en', [
    [
      'See https://www.bbc.co.uk, x.com and docs.sentry.io!',
      'See bbc dot co dot U K, x dot com and docs dot sentry dot I O!',
    ],
  ])
  check('es', [['en elpais.es', 'en elpais punto es']])
  check('fr', [['sur heise.de', 'sur heise point D E']])
})

void test('speaks simple paths', () => {
  check('en', [
    ['go to sentry.com/syntax', 'go to sentry dot com slash syntax'],
    ['(see sentry.com/docs/getting-started/).', '(see sentry dot com slash docs slash getting started).'],
  ])
  check('de', [['heise.de/tests', 'heise Punkt Deh Eh Slash tests']])
})

void test('drops complicated paths', () => {
  check('en', [
    ['at a.com/x?id=1&b=2, then', 'at a dot com, then'],
    ['a.com/x#top', 'a dot com'],
    ['a.com/a/b/c/d/e', 'a dot com'],
    [`a.com/${'long-'.repeat(20)}slug.`, 'a dot com.'],
  ])
})

void test('leaves other dots alone', () => {
  for (const text of ['z.B. hier', 'u.a.de', 'Ende.Der Rest', 'Node.js', '3.14', '@user@mastodon.social'])
    assert.equal(spellDomains(text, 'de'), text)
})

void test('survives the rules of the language', () => {
  assert.equal(
    spellGerman(spellDomains('Auf drugcom.de/tests steht es.', 'de')),
    'Auf drugcom Punkt Deh Eh Slash tests steht es.',
  )
  assert.equal(
    spellSpanish(spellDomains('Visite sentry.io/docs hoy.', 'es')),
    'Visite sentry punto I O barra docs hoy.',
  )
})

void test('spells out email addresses', () => {
  check('de', [['Mail an jo.doe@web.de.', 'Mail an jo Punkt doe ät web Punkt Deh Eh.']])
  check('en', [
    ['(info@mail.example.com)', '(info at mail dot example dot com)'],
    ['mailto:press-team@acme.museum, or', 'press-team at acme dot museum, or'],
    ['a+b@acme.com', 'a+b@acme.com'],
  ])
  check('es', [['hola@elpais.es', 'hola arroba elpais punto es']])
})
