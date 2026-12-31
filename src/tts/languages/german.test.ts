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
    ['39.893,55', 'neununddreißigtausendachthundertdreiundneunzig Komma fünfundfünfzig'],
    ['1,08 und 3,141', 'eins Komma null acht und drei Komma eins vier eins'],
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
  'US dollars': [
    [
      'Zeitweise war der Bitcoin auf 41.000 US-Dollar gefallen',
      'Zeitweise war der Bitcoin auf einundvierzigtausend Uèss-Dollar gefallen',
    ],
    ['US$ 41.000 oder 41.000 US$', 'einundvierzigtausend Uèss-Dollar oder einundvierzigtausend Uèss-Dollar'],
    ['US$5 Mio. und 3 Mrd. US$', 'fünf Millionen Uèss-Dollar und drei Milliarden Uèss-Dollar'],
  ],
  'currency codes': [
    ['47.130,71 EUR', 'siebenundvierzigtausendeinhundertdreißig Euro einundsiebzig'],
    ['EUR 500, 5 Mio. EUR', 'fünfhundert Euro, fünf Millionen Euro'],
    ['5 EUR - 10 EUR', 'fünf Euro bis zehn Euro'],
    ['500 EUR 2024', 'fünfhundert Euro zweitausendvierundzwanzig'],
    ['300 USD, USD 2 Mrd.', 'dreihundert Uèss-Dollar, zwei Milliarden Uèss-Dollar'],
    ['20 CHF, GBP 30', 'zwanzig Schweizer Franken, dreißig Pfund'],
    [
      '19.90 CHF, CHF 19.90.',
      'neunzehn Komma neunzig Schweizer Franken, neunzehn Komma neunzig Schweizer Franken.',
    ],
    ['EUR 12.10.', 'zwölf Euro zehn.'],
    ['EUR 12,10, € 1.250,00', 'zwölf Euro zehn, eintausendzweihundertfünfzig Euro'],
    ['EUR 2,50 Mio.', 'zwei Komma fünfzig Millionen Euro'],
    ['19.90 Franken, 2.50 US-Dollar', 'neunzehn Komma neunzig Franken, zwei Komma fünfzig Uèss-Dollar'],
    ['1.25 Mio. $', 'eins Komma fünfundzwanzig Millionen Dollar'],
    ['500 EUR 12.10.', 'fünfhundert Euro zwölften Oktober'],
    ['der Kurs EUR/USD', 'der Kurs EUR/USD'],
  ],
  'mispronounced words': [
    ['Die US-Regierung und die NSA', 'Die Uèss-Regierung und die Enn Ess Ey'],
    ['OpenAI, OpenAIs Chef, OpenAI-Chef', 'Openn Ey Ai, Openn Ey Ais Chef, Openn Ey Ai-Chef'],
    ['Anthropic, Anthropics Chef, Anthropic-Chef', 'Änfroppik, Änfroppiks Chef, Änfroppik-Chef'],
    ['Comeback, Comebacks, Comeback-Versuch', 'Kambäck, Kambäcks, Kambäck-Versuch'],
    ['Computer, Computers, Computer-Chip', 'Kompjuter, Kompjuters, Kompjuter-Chip'],
    ['Quantencomputer, Computerspiele, Computern', 'Quantenkompjuter, Kompjuterspiele, Kompjutern'],
    ['Tech-Schwergewichte wie IBM, Technik', 'Täck-Schwergewichte wie Ai Bi Emm, Technik'],
    ['Fintechs, FinTech, Hightech-Firma, High-Tech', 'Fintäcks, FinTäck, Haitäck-Firma, Hai-Täck'],
    ['Techkonzern', 'Täckkonzern'],
    ['Biotech, Biotechnologie, Techno, Techtelmechtel', 'Biotäck, Biotechnologie, Techno, Techtelmechtel'],
    ['Upgrade, Upgrades, 2 BTC', 'Apgreyd, Apgreyds, zwei Bi Ti Ssi'],
    ['KI-Unternehmen, die KI, KIs', 'Ka Ih-Unternehmen, die Ka Ih, Ka Ihs'],
    ['Insider, Insiders, Insidern, Insider-Wissen', 'Inseider, Inseiders, Inseidern, Inseider-Wissen'],
    ['Insiderhandel, Insiderin, Börseninsider', 'Inseiderhandel, Inseiderin, Börseninseider'],
    ['BUS, uns, NSAID, EUR, Cousine', 'BUS, uns, NSAID, EUR, Cousine'],
    ['EU-Kommission und USA', 'Eh Uh-Kommission und Uèss Ah'],
    ['CDU, CSU, SPD, FDP, AfD', 'Zeh Deh Uh, Zeh Ess Uh, Ess Peh Deh, Eff Deh Peh, Ah Eff Deh'],
    ['BIP, Kfz-Steuer, BAföG', 'Be-I-Pe, Kah Eff Zett-Steuer, Bahfök'],
    ['DDR, DSGVO, PDFs, SMS', 'Deh Deh Err, Deh Ess Geh Vau Oh, Peh Deh Effs, Ess Emm Ess'],
    ['CEO, TV-Beitrag, LG Julia', 'Ssi Ih Oh, Teh Vau-Beitrag, Ell Geh Julia'],
    ['ChatGPT, online, Online-Shop', 'Chat Ge Pe Te, onnlein, Onnlein-Shop'],
    ['GmbH, GmbHs, Homeoffice-Tag', 'Ge Em Be Ha, Ge Em Be Has, Houm-Offis-Tag'],
    ['S-Bahn, S-Bahnen, S-Bahnhof, S-Bahn-Linie', 'Ess-Bahn, Ess-Bahnen, Ess-Bahnhof, Ess-Bahn-Linie'],
    ['Designer, Designerin, Hotlines', 'Diseiner, Diseinerin, Hottleins'],
    ['E-Bikes, E-Mail-Adresse', 'Ih-Beiks, Ih-Meyl-Adresse'],
    ['Cousin, Croissants, Ibuprofen', 'Kusäng, Kroassongs, Ibuprofehn'],
    ['Champions League, Champions-League', 'Tschämpiens Lieg, Tschämpiens-Lieg'],
  ],
  abbreviations: [
    ['Das gilt z. B. für Dr. Müller', 'Das gilt zum Beispiel für Doktor Müller'],
    ['in der "Zitrus" um 3', 'in der "Zitrus" um drei'],
    ['z.B., d.h. und bzw.', 'zum Beispiel, das heißt und beziehungsweise'],
  ],
  'weekdays, multiples and small units': [
    ['Mo.\u2013Fr. von 9\u201317 Uhr', 'Montag bis Freitag von neun bis siebzehn Uhr'],
    ['Mo-Fr, Sa. bis So.', 'Montag bis Freitag, Samstag bis Sonntag.'],
    ['Mo., 3. März, Sa. 10 Uhr', 'Montag, dritten März, Samstag zehn Uhr'],
    ['So. Das war es. Do it.', 'So. Das war es. Do it.'],
    ['2x täglich 400 mg', 'zweimal täglich vierhundert Milligramm'],
    ['1x, 3\u00d7 und 3 x 4', 'einmal, dreimal und drei x vier'],
    ['1 l, 250 ml, 1 t, 5 t', 'ein Liter, zweihundertfünfzig Milliliter, eine Tonne, fünf Tonnen'],
    ['-2 °C, 10-12 °C', 'minus zwei Grad Celsius, zehn bis zwölf Grad Celsius'],
  ],
  rulers: [
    ['unter Kaiser Wilhelm II.', 'unter Kaiser Wilhelm dem Zweiten.'],
    ['Kaiser Wilhelm II war', 'Kaiser Wilhelm der Zweite war'],
    ['Papst Johannes Paul II. kam', 'Papst Johannes Paul der Zweite kam'],
    ['für Ludwig XIV. und Karls V. Reich', 'für Ludwig den Vierzehnten und Karls V. Reich'],
    ['die Politik Wilhelms II. war', 'die Politik Wilhelms des Zweiten war'],
    ['Elisabeth II., mit Elisabeth I.', 'Elisabeth die Zweite, mit Elisabeth der Ersten.'],
    ['Peter V. Schmidt', 'Peter V. Schmidt'],
  ],
  'durations and legal references': [
    ['ca. 20 Min. Verspätung', 'circa zwanzig Minuten Verspätung'],
    ['1 Min., 2,5 Std. und 30 Sek', 'eine Minute, zwei Komma fünf Stunden und dreißig Sekunden'],
    ['2\u20133 Min. warten', 'zwei bis drei Minuten warten'],
    ['Es dauert 20 Min.', 'Es dauert zwanzig Minuten.'],
    ['lt. § 5 Abs. 2 DSGVO', 'laut Paragraf fünf Absatz zwei Deh Ess Geh Vau Oh'],
    ['geb. 1961, geb. Müller', 'geboren neunzehnhunderteinundsechzig, geborene Müller'],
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
