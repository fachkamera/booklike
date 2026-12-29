import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spellDutch } from './dutch.ts'
import { spellFrench } from './french.ts'
import { spellItalian } from './italian.ts'
import { spellPortuguese } from './portuguese.ts'
import { spellSpanish } from './spanish.ts'

const LANGUAGES: Record<string, { spell: (text: string) => string; cases: [string, string][] }> = {
  French: {
    spell: spellFrench,
    cases: [
      ['3.5 % et 2.50 €', 'trois point cinq pour cent et deux euros cinquante'],
      [
        '71, 80, 81, 91 et 99',
        'soixante et onze, quatre-vingts, quatre-vingt-un, quatre-vingt-onze et quatre-vingt-dix-neuf',
      ],
      ['En 1998 et 2026.', 'En mille neuf cent quatre-vingt-dix-huit et deux mille vingt-six.'],
      ['200 000 habitants, 12\u202f500 voix', 'deux cent mille habitants, douze mille cinq cents voix'],
      ['1 personne, 21 pages, 1 jour', 'une personne, vingt et une pages, un jour'],
      ['4,5 % et 3,14', 'quatre virgule cinq pour cent et trois virgule quatorze'],
      ['le 1er mai, le 24/12/2026', 'le premier mai, le vingt-quatre décembre deux mille vingt-six'],
      ['le 2e et la 1re, 5ème, 9e', 'le deuxième et la première, cinquième, neuvième'],
      ['au XIXe siècle, le XX siècle', 'au dix-neuvième siècle, le vingtième siècle'],
      ['à 14h30, à 9 h et à 21:05', 'à quatorze heures trente, à neuf heures et à vingt et une heures cinq'],
      ['2,50 €, 1 €, 3,5 millions €', "deux euros cinquante, un euro, trois virgule cinq millions d'euros"],
      [
        '3,5 Md€, 120 km/h, -5 °C',
        "trois virgule cinq milliards d'euros, cent vingt kilomètres-heure, moins cinq degrés Celsius",
      ],
      ['M. Dupont et Mme Roy, etc.', 'Monsieur Dupont et Madame Roy, et cetera'],
      ['2019\u20132024', 'deux mille dix-neuf à deux mille vingt-quatre'],
      ['06 12 34', 'zéro six douze trente-quatre'],
    ],
  },
  Spanish: {
    spell: (text) => spellSpanish(text, { bs: 'boliviano', dollar: 'dólar', letter: null }),
    cases: [
      ['16, 21, 31, 100, 101', 'dieciséis, veintiuno, treinta y uno, cien, ciento uno'],
      ['En 1998 y en 2026.', 'En milnovecientos noventa y ocho y en dos mil veintiséis.'],
      ['200 personas, 500 libros, 21 páginas', 'doscientas personas, quinientos libros, veintiuna páginas'],
      ['1 día, 1 hora, 21 días', 'un día, una hora, veintiún días'],
      ['12.500 votos, 1.000.001', 'doce mil quinientos votos, un millón uno'],
      ['3.000 millones, 2.000.000.000', 'tres mil millones, dos mil millones'],
      ['4,5 % y 3.5', 'cuatro coma cinco por ciento y tres punto cinco'],
      ['el 1 de mayo, el 24/12/2026', 'el uno de mayo, el veinticuatro de diciembre de dos mil veintiséis'],
      ['el siglo XIX, el siglo V', 'el siglo diecinueve, el siglo quinto'],
      ['el 1.er piso, la 2.ª vez', 'el primer piso, la segunda vez'],
      ['a las 14:30, a la 1:00, 20:15 h', 'a las catorce treinta, a la una, veinte quince horas'],
      ['2,50 €, $5 millones', 'dos euros con cincuenta, cinco millones de dólares'],
      [
        'La Paz destina Bs 100 millones para atender emergencias',
        'La Paz destina cien millones de bolivianos para atender emergencias',
      ],
      [
        'Bs. 1.500, Bs.1, 20 Bs, Bs 2,50',
        'milquinientos bolivianos, un boliviano, veinte bolivianos, dos bolivianos con cincuenta',
      ],
      ['3 millones de Bs, Bs 20 mil', 'tres millones de bolivianos, veinte mil bolivianos'],
      [
        'S/ 3.500, 50 USD, USD 2 millones',
        'tres mil quinientos soles, cincuenta dólares, dos millones de dólares',
      ],
      ['120 km/h, 1 kg', 'ciento veinte kilómetros por hora, un kilogramo'],
      ['El Sr. López, p. ej., en EE. UU.', 'El señor López, por ejemplo, en Estados Unidos'],
      ['en 2001 fue', 'en dos mil uno fue'],
      ['EPM informó, el FMI y las ONGs', 'e-pe-eme informó, el efe-eme-i y las o-ene-ge'],
      ['La ONU, el PIB, las FARC y el PSOE', 'La ONU, el PIB, las FARC y el PSOE'],
      ['Juan Carlos III y Alfonso XII', 'Juan Carlos III y Alfonso XII'],
      ['EPM SUBE 20 TARIFAS', 'EPM SUBE veinte TARIFAS'],
      [
        'EEUU, EE UU, EE.UU, EE.UU. y E.E.U.U. son',
        'Estados Unidos, Estados Unidos, Estados Unidos, Estados Unidos y Estados Unidos son',
      ],
      ['El DNI cuesta USD 50', 'El de-ene-i cuesta cincuenta dólares'],
    ],
  },
  Italian: {
    spell: spellItalian,
    cases: [
      ['10.9%', 'dieci punto nove per cento'],
      ['21, 23, 28, 108, 180', 'ventuno, ventitré, ventotto, centotto, centottanta'],
      ['Nel 1998 e nel 2026.', 'Nel millenovecentonovantotto e nel duemilaventisei.'],
      ['12.500 voti, 21.000', 'dodicimilacinquecento voti, ventunmila'],
      ['1 ora, 1 giorno, 1 studente', "un'ora, un giorno, uno studente"],
      ['4,5% e 3,05', 'quattro virgola cinque per cento e tre virgola zero cinque'],
      ['il 1° maggio, il 24/12/2026', 'il primo maggio, il ventiquattro dicembre duemilaventisei'],
      ['nel XIX secolo, il XX sec.', 'nel diciannovesimo secolo, il ventesimo secolo'],
      ['la 3ª volta, il 23º posto', 'la terza volta, il ventitreesimo posto'],
      ['alle 14.30, alle 9:05', 'alle quattordici e trenta, alle nove e cinque'],
      ['Comincia alle 14.30.', 'Comincia alle quattordici e trenta.'],
      [
        '€ 2,50, 1 milione €, 3,5 mld €',
        'due euro e cinquanta, un milione di euro, tre virgola cinque miliardi di euro',
      ],
      ['gli anni \u201990, 30 °C', 'gli anni novanta, trenta gradi Celsius'],
      ['il dott. Rossi, ecc.', 'il dottor Rossi, eccetera'],
      ['I secoli passati', 'I secoli passati'],
    ],
  },
  Portuguese: {
    spell: spellPortuguese,
    cases: [
      ['10.9%', 'dez ponto nove por cento'],
      ['16, 17, 19, 100, 123', 'dezesseis, dezessete, dezenove, cem, cento e vinte e três'],
      ['Em 1998 e em 2026.', 'Em mil novecentos e noventa e oito e em dois mil e vinte e seis.'],
      ['1.500 votos, 1.234', 'mil e quinhentos votos, mil duzentos e trinta e quatro'],
      ['2 horas, 200 pessoas, 2 dias', 'duas horas, duzentas pessoas, dois dias'],
      ['4,5% e 3,14', 'quatro vírgula cinco por cento e três vírgula quatorze'],
      ['1 de maio, 24/12/2026', 'primeiro de maio, vinte e quatro de dezembro de dois mil e vinte e seis'],
      ['no século XIX, no século V', 'no século dezenove, no século quinto'],
      ['o 1º lugar, a 2ª vez, o 25º', 'o primeiro lugar, a segunda vez, o vigésimo quinto'],
      ['às 14h30, às 9h, às 21:15', 'às quatorze e trinta, às nove horas, às vinte e uma e quinze'],
      ['R$ 2,50, R$ 20 mil', 'dois reais e cinquenta centavos, vinte mil reais'],
      ['US$ 3,5 bilhões', 'três vírgula cinco bilhões de dólares'],
      ['o Sr. Silva, 120 km/h', 'o senhor Silva, cento e vinte quilômetros por hora'],
    ],
  },
  Dutch: {
    spell: spellDutch,
    cases: [
      ['10.9%', 'tien punt negen procent'],
      ['21, 22, 33, 101', 'eenentwintig, tweeëntwintig, drieëndertig, honderdeen'],
      ['In 1998 en 2026.', 'In negentienhonderdachtennegentig en tweeduizend zesentwintig.'],
      ['12.500 stemmen, 1 dag', 'twaalfduizend vijfhonderd stemmen, één dag'],
      ['4,5% en 3,14', 'vier komma vijf procent en drie komma veertien'],
      ['op 24-12-2026', 'op vierentwintig december tweeduizend zesentwintig'],
      ['de 1e, 2de, 3e, 8ste en 19e eeuw', 'de eerste, tweede, derde, achtste en negentiende eeuw'],
      ['de 103e', 'de honderdderde'],
      ['om 14.30 uur, 9:05', 'om veertien uur dertig, negen uur vijf'],
      ['€ 2,50, € 20,-, 3,5 mln euro', 'twee euro vijftig, twintig euro, drie komma vijf miljoen euro'],
      ['120 km/u, 1 °C', 'honderdtwintig kilometer per uur, één graad Celsius'],
      ['de jaren \u201990, een 20-jarige', 'de jaren negentig, een twintigjarige'],
      ['o.a. dhr. Jansen, 5 t/m 7', 'onder andere de heer Jansen, vijf tot en met zeven'],
    ],
  },
}

const LEFTOVERS = [
  'CO2',
  'B2B',
  '1.2.3',
  '0221-123456',
  'GPT-4',
  '1/2',
  '2026-03-21',
  '3.14',
  '99/99/2026',
  '0º',
  '12345678901234567890',
  '1.234,56',
  '10:99',
  '1,2,3',
]

for (const [name, { spell, cases }] of Object.entries(LANGUAGES)) {
  void test(`${name}: spells out text`, () => {
    for (const [input, expected] of cases) assert.equal(spell(input), expected)
  })
  void test(`${name}: leaves no digits behind`, () => {
    for (const text of LEFTOVERS) assert.doesNotMatch(spell(text), /\d|undefined|NaN/)
  })
}
