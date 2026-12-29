export const LANGS = ['en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'pl', 'sv', 'da', 'no', 'cs', 'ru'] as const
export type Lang = (typeof LANGS)[number]
type Phrases = Record<Lang, string[]> & { other?: string[] }

const LANG_ALIASES: Record<string, Lang> = { nb: 'no', nn: 'no' }

export function toLang(tag: string): Lang | null {
  const code = tag.trim().split(/[-_]/)[0].toLowerCase()
  return LANG_ALIASES[code] ?? LANGS.find((l) => l === code) ?? null
}

export function phraseGroup(...lists: (Phrases | string[])[]): string {
  const terms = lists.flatMap((list) => (Array.isArray(list) ? list : Object.values(list).flat()))
  const escaped = [...new Set(terms)].map((t) =>
    t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'),
  )
  return `(?:${escaped.join('|')})`
}

export const READ_ALSO: Phrases = {
  en: ['read also', 'also read', 'read more', 'related', 'related articles', 'related stories'],
  de: [
    'lest auch',
    'lies auch',
    'lesen sie auch',
    'auch interessant',
    'mehr zum thema',
    'passend dazu',
    'ähnliche artikel',
    'verwandte artikel',
    'das könnte dich auch interessieren',
    'das könnte sie auch interessieren',
    'das könnte euch auch interessieren',
  ],
  fr: [
    'lire aussi',
    'à lire aussi',
    'a lire aussi',
    'lire également',
    'à lire également',
    'a lire également',
    'lisez aussi',
    'sur le même sujet',
    'articles liés',
  ],
  es: [
    'lea también',
    'lee también',
    'leer también',
    'te puede interesar',
    'también te puede interesar',
    'noticias relacionadas',
    'artículos relacionados',
  ],
  it: [
    'leggi anche',
    'potrebbe interessarti',
    'potrebbe interessarti anche',
    'ti potrebbe interessare',
    'ti potrebbe interessare anche',
    'articoli correlati',
  ],
  pt: ['leia também', 'leia mais', 'leia ainda', 'veja também', 'artigos relacionados'],
  nl: ['lees ook', 'lees meer', 'lees verder', 'gerelateerde artikelen'],
  pl: ['czytaj też', 'czytaj także', 'czytaj również', 'przeczytaj też', 'przeczytaj także', 'zobacz także'],
  sv: ['läs också', 'läs även', 'läs mer', 'relaterade artiklar'],
  da: ['læs også', 'læs mere', 'relaterede artikler'],
  no: ['les også', 'les mer', 'relaterte artikler'],
  cs: ['čtěte také', 'čtěte též', 'přečtěte si také', 'mohlo by vás zajímat'],
  ru: ['читайте также', 'читать также', 'материалы по теме', 'похожие статьи'],
}

// Encyclopedias use these as real section headings, so match them only on non-heading labels or empty sections.
export const SEE_ALSO: Phrases = {
  en: ['see also'],
  de: ['siehe auch'],
  fr: ['voir aussi', 'à voir aussi', 'a voir aussi'],
  es: ['ver también', 'véase también', 'vea también'],
  it: ['vedi anche'],
  pt: ['ver também'],
  nl: ['zie ook'],
  pl: ['zobacz też'],
  sv: ['se även', 'se också'],
  da: ['se også'],
  no: ['se også'],
  cs: ['viz též', 'viz také'],
  ru: ['смотрите также', 'см. также'],
}

export const COMMENTS: Phrases = {
  en: ['comments'],
  de: ['kommentare'],
  fr: ['commentaires'],
  es: ['comentarios'],
  it: ['commenti'],
  pt: ['comentários'],
  nl: ['reacties', 'commentaar'],
  pl: ['komentarze'],
  sv: ['kommentarer'],
  da: ['kommentarer'],
  no: ['kommentarer'],
  cs: ['komentáře', 'komentaře'],
  ru: ['комментарии'],
  other: ['kommentit', 'komentáre', 'komentare'],
}

export const STUBS: Record<Lang, string[]> = {
  en: [
    'updated',
    'and',
    'by',
    'on',
    'share',
    'written by',
    'pinned',
    'explore more topics',
    'explore more',
    'advertisement',
    'skip advertisement',
    'show more',
    'load more',
    'view more',
    'see more',
  ],
  de: ['teilen', 'geschrieben von', 'mehr anzeigen', 'mehr laden'],
  fr: ['partager', 'écrit par', 'par', 'afficher plus', 'voir plus', 'charger plus'],
  es: ['compartir', 'escrito por', 'mostrar más', 'ver más', 'cargar más'],
  it: ['condividi', 'scritto da', 'mostra altro', 'mostra di più', 'carica altri'],
  pt: ['compartilhar', 'partilhar', 'escrito por', 'mostrar mais', 'ver mais', 'carregar mais'],
  nl: ['delen', 'geschreven door', 'toon meer', 'meer tonen', 'meer laden'],
  pl: ['udostępnij', 'napisane przez', 'pokaż więcej', 'załaduj więcej'],
  sv: ['dela', 'skriven av', 'visa mer', 'visa fler', 'ladda fler'],
  da: ['del', 'skrevet af', 'vis mere', 'vis flere', 'indlæs flere'],
  no: ['del', 'skrevet av', 'vis mer', 'vis flere', 'last inn flere'],
  cs: ['sdílet', 'napsal', 'napsala', 'zobrazit více', 'načíst další'],
  ru: ['поделиться', 'показать ещё', 'показать еще', 'загрузить ещё', 'загрузить еще'],
}

export const BYLINE_PREFIXES: Phrases = {
  en: ['written by', 'by'],
  de: ['von'],
  fr: ['par'],
  es: ['por'],
  it: ['di'],
  pt: ['por'],
  nl: ['van', 'door'],
  pl: [],
  sv: ['av'],
  da: ['af'],
  no: ['av'],
  cs: [],
  ru: ['автор'],
  other: ['від'],
}

export const AUTHOR_LABELS: Phrases = {
  en: ['author', 'writer'],
  de: ['autor', 'autorin'],
  fr: ['auteur'],
  es: ['autor'],
  it: ['autore'],
  pt: ['autor'],
  nl: ['auteur'],
  pl: ['autor'],
  sv: ['författare'],
  da: ['forfatter'],
  no: ['forfatter'],
  cs: ['autor'],
  ru: ['автор'],
}
