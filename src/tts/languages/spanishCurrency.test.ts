import { test } from 'node:test'
import assert from 'node:assert/strict'
import { detectCurrencies, type SpanishCurrencies } from './spanishCurrency.ts'
import { spellSpanish } from './spanish.ts'

const UNCLEAR: SpanishCurrencies = { dollar: null, bs: null, letter: null }
const PESO: SpanishCurrencies = { ...UNCLEAR, dollar: 'peso' }
const DOLLAR: SpanishCurrencies = { ...UNCLEAR, dollar: 'dólar' }

void test('detects currencies by website, language and text', () => {
  const cases: [text: string, hostname: string, lang: string, expected: Partial<SpanishCurrencies>][] = [
    ['', 'eldeber.com.bo', 'es', { dollar: 'dólar', bs: 'boliviano' }],
    ['', 'ultimasnoticias.com.ve', 'en', { dollar: 'dólar', bs: 'bolívar' }],
    ['Bolivia y los bolivianos', 'example.com', 'es-VE', { dollar: 'dólar', bs: 'bolívar' }],
    ['El gobierno de Bolivia', 'example.com', 'es', { bs: 'boliviano' }],
    ['Caracas, Venezuela, cerca de Bolivia', 'example.com', 'es-ES', { bs: 'bolívar' }],
    ['Simón Bolívar', 'example.com', 'es-419', {}],
    ['', 'www.eluniversal.com.mx', 'es', { dollar: 'peso' }],
    ['', 'example.com', 'es_AR', { dollar: 'peso' }],
    ['', 'www.primicias.ec', 'es', { dollar: 'dólar' }],
    ['', 'www.prensalibre.com', 'es-GT', { dollar: 'dólar', letter: 'quetzal' }],
    ['Bogotá crece. El dólar sube en Colombia y los colombianos', 'x.com', 'es', { dollar: 'peso' }],
    ['Cuesta 300 pesos en México', 'elpais.com', 'es-ES', { dollar: 'peso' }],
    ['Quito y Guayaquil, en Ecuador', 'x.com', 'es', { dollar: 'dólar' }],
    ['Estados Unidos y Chile. Estados Unidos y los chilenos', 'x.com', 'es', {}],
    ['Una mención de Colombia', 'x.com', 'es', {}],
    ['', '', '', {}],
  ]
  for (const [text, hostname, lang, expected] of cases)
    assert.deepEqual(
      detectCurrencies(text, hostname, lang),
      { ...UNCLEAR, ...expected },
      `${hostname} ${lang} ${text}`,
    )
})

void test('speaks currencies', () => {
  const cases: [SpanishCurrencies, string, string][] = [
    [UNCLEAR, 'Se gastaron $5.000 en transporte', 'Se gastaron cinco mil en transporte'],
    [UNCLEAR, '$5 millones, $1', 'cinco millones, uno'],
    [PESO, '500 $, 20$ y ZZ$5', 'quinientos pesos, veinte pesos y ZZcinco'],
    [UNCLEAR, 'Bs 100 millones', 'cien millones de be ese'],
    [PESO, '$ 42,2 billones, $900 mil', 'cuarenta y dos coma dos billones de pesos, novecientos mil pesos'],
    [PESO, '$1.016,60, $1', 'mil dieciséis pesos con sesenta, un peso'],
    [PESO, '$1,500.50, $0,50', 'milquinientos pesos con cincuenta, cincuenta centavos'],
    [UNCLEAR, '$5.000 COP, 5.000 COP', 'cinco mil pesos, cinco mil pesos'],
    [UNCLEAR, 'COP 5.000, COP$ 500', 'cinco mil pesos, quinientos pesos'],
    [UNCLEAR, 'la COP 30 en Belém, la COP30', 'la COP treinta en Belém, la COP treinta'],
    [UNCLEAR, '$5.000 de pesos, $5.000 pesos', 'cinco mil de pesos, cinco mil pesos'],
    [PESO, '$5 millones de dólares', 'cinco millones de dólares'],
    [UNCLEAR, 'MXN 500, $1,500.50 MXN', 'quinientos pesos, milquinientos pesos con cincuenta'],
    [PESO, '500 mdp y $20 mdd', 'quinientos millones de pesos y veinte millones de dólares'],
    [
      UNCLEAR,
      'RD$ 1,500.00, RD$54.7 MM',
      'milquinientos pesos, cincuenta y cuatro punto siete millones de pesos',
    ],
    [DOLLAR, '$8,285.7 millones', 'ocho mil doscientos ochenta y cinco punto siete millones de dólares'],
    [
      DOLLAR,
      '$ 444\u2032068.999',
      'cuatrocientos cuarenta y cuatro millones sesenta y ocho mil novecientos noventa y nueve dólares',
    ],
    [
      PESO,
      'US$1.5 millones, U$S 5, $us 500',
      'uno punto cinco millones de dólares, cinco dólares, quinientos dólares',
    ],
    [UNCLEAR, 'B/. 25.50', 'veinticinco balboas con cincuenta'],
    [
      UNCLEAR,
      'S/ 3.500, S/3,500.50, S/. 20',
      'tres mil quinientos soles, tres mil quinientos soles con cincuenta, veinte soles',
    ],
    [UNCLEAR, '₡5.000, C$ 500, ₲ 50.000', 'cinco mil colones, quinientos córdobas, cincuenta mil guaraníes'],
    [
      { ...DOLLAR, letter: 'quetzal' },
      'Q1,500, Q57 mil',
      'milquinientos quetzales, cincuenta y siete mil quetzales',
    ],
    [{ ...DOLLAR, letter: 'lempira' }, 'L 500, L0.52', 'quinientos lempiras, cincuenta y dos centavos'],
    [{ ...DOLLAR, letter: 'guaraní' }, 'G. 50.000, Gs. 1.000', 'cincuenta mil guaraníes, mil guaraníes'],
    [
      UNCLEAR,
      'G. 889.322, u$s50.000',
      'ochocientos ochenta y nueve mil trescientos veintidós guaraníes, cincuenta mil dólares',
    ],
    [DOLLAR, '($0,066.0)', '(cero coma cero seis seis punto cero)'],
    [UNCLEAR, 'L 500, Q1', 'L quinientos, Q uno'],
    [{ ...UNCLEAR, bs: 'bolívar' }, 'Bs. 1 y 3 millones de Bs', 'un bolívar y tres millones de bolívares'],
    [
      { ...UNCLEAR, bs: 'boliviano' },
      'Bs 6,96, 20 Bs',
      'seis bolivianos con noventa y seis, veinte bolivianos',
    ],
    [
      PESO,
      '$8.200 - $10.900, -$5',
      'ocho mil doscientos pesos a diez mil novecientos pesos, menos cinco pesos',
    ],
    [UNCLEAR, '10.9%, 2,50 €, £1', 'diez punto nueve por ciento, dos euros con cincuenta, una libra'],
  ]
  for (const [currencies, input, expected] of cases) assert.equal(spellSpanish(input, currencies), expected)
})
