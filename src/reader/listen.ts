import type { createLightbox } from './lightbox'
import type { createPagination } from './pagination'
import { splitSentences } from '../sentences'
import type { SpeechHints } from '../tts/languages'
import { detectDateOrder } from '../tts/languages/englishDates'
import { detectCurrencies } from '../tts/languages/spanishCurrency'
import { TTS_PORT, type PlayerToReader, type ReaderToPlayer, type SpokenSentence } from '../tts/protocol'
import { PANEL_GAP_PX, TTS_DETECT_CHARS, TTS_MODELS, type TtsLanguage } from '../config'

const BLOCKS = 'p, h1, h2, h3, h4, h5, h6, li, blockquote, dt, dd'
const SKIPPED = 'pre, table, figure, figcaption, sup, [data-booklike-byline], .booklike-table-placeholder'
const HIGHLIGHT = 'booklike-listen'
const MB = 1_000_000

type ListenState = 'idle' | 'loading' | 'playing' | 'paused'

interface Sentence extends SpokenSentence {
  range: Range
  charRange: (fraction: number) => Range
}

function collectSentences(doc: Document, container: HTMLElement, lang: string): Sentence[] {
  const texts = new Map<Element, Text[]>()
  const walker = doc.createTreeWalker(container, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const parent = node.parentElement
    const block = parent?.closest(BLOCKS)
    if (!parent || !block || !container.contains(block) || parent.closest(SKIPPED)) continue
    const nodes = texts.get(block)
    if (nodes) nodes.push(node)
    else texts.set(block, [node])
  }

  const sentences: Sentence[] = []
  for (const nodes of texts.values()) {
    const locate = (offset: number, isEnd: boolean): [Text, number] => {
      let rest = offset
      for (const node of nodes) {
        if (isEnd ? rest <= node.length : rest < node.length) return [node, rest]
        rest -= node.length
      }
      const last = nodes[nodes.length - 1]
      return [last, last.length]
    }
    const text = nodes.map((n) => n.data).join('')
    const spans = splitSentences(text, lang)
    spans.forEach(({ start, end }, i) => {
      const range = doc.createRange()
      range.setStart(...locate(start, false))
      range.setEnd(...locate(end, true))
      const charRange = (fraction: number) => {
        const [node, offset] = locate(Math.min(end - 1, start + Math.floor(fraction * (end - start))), false)
        const char = doc.createRange()
        char.setStart(node, offset)
        char.setEnd(node, Math.min(node.length, offset + 1))
        return char
      }
      sentences.push({ text: text.slice(start, end), endsBlock: i === spans.length - 1, range, charRange })
    })
  }
  return sentences
}

/** Pages often declare the wrong language, so the article's text takes precedence. */
async function detectLanguage(text: string, declared: string): Promise<TtsLanguage | null> {
  const { isReliable, languages } = await chrome.i18n.detectLanguage(text.slice(0, TTS_DETECT_CHARS))
  const lang = (isReliable && languages.length ? languages[0].language : declared).toLowerCase().split('-')[0]
  return lang in TTS_MODELS ? (lang as TtsLanguage) : null
}

export async function setupListen(deps: {
  doc: Document
  iframe: HTMLIFrameElement
  container: HTMLElement
  menu: HTMLElement
  lang: string
  sourceUrl: string
  pagination: ReturnType<typeof createPagination>
  lightbox: ReturnType<typeof createLightbox>
}): Promise<void> {
  const { doc, iframe, container, menu, pagination, lightbox } = deps
  const isSupported = (chrome.runtime.getManifest() as { permissions?: string[] }).permissions?.includes(
    'offscreen',
  )
  if (!isSupported) return
  const detected = await detectLanguage(container.textContent, deps.lang)
  if (!detected) return
  const lang: TtsLanguage = detected
  const context = [container.textContent, new URL(deps.sourceUrl).hostname, deps.lang] as const
  const hints: SpeechHints = {
    currencies: lang === 'es' ? detectCurrencies(...context) : undefined,
    dateOrder: lang === 'en' ? detectDateOrder(...context) : undefined,
  }

  const button = doc.getElementById('btnListen')!
  const progress = doc.getElementById('listenProgress')!
  const progressBar = doc.getElementById('listenProgressBar')!
  const progressText = doc.getElementById('listenProgressText')!
  button.classList.replace('hidden', 'flex')
  doc.getElementById('listenShortcut')?.classList.remove('hidden')
  menu.style.setProperty('--menu-items', '8')

  let state: ListenState = 'idle'
  let port: chrome.runtime.Port | null = null
  let sentences: Sentence[] = []
  let current = 0
  let spokenFraction = 0
  let isFollowing = true
  let hasFinished = false
  let isRaw = false

  function setState(next: ListenState, label?: string): void {
    state = next
    button.dataset.state = next
    const text =
      label ?? { idle: 'Listen', loading: 'Loading voice…', playing: 'Pause', paused: 'Resume' }[next]
    button.dataset.tooltip = text
    button.setAttribute('aria-label', text)
    if (next !== 'loading') progress.classList.replace('flex', 'hidden')
  }

  function highlight(range: Range | null): void {
    const view = iframe.contentWindow as (Window & typeof globalThis) | null
    if (!view?.CSS.highlights) return
    if (range) view.CSS.highlights.set(HIGHLIGHT, new view.Highlight(range))
    else view.CSS.highlights.delete(HIGHLIGHT)
  }

  function showProgress(loaded: number, total: number): void {
    const menuRect = menu.getBoundingClientRect()
    const onLeft = menuRect.left < iframe.clientWidth / 2
    progress.style.top = button.getBoundingClientRect().top + 'px'
    progress.style.left = onLeft ? menuRect.right + PANEL_GAP_PX + 'px' : ''
    progress.style.right = onLeft ? '' : iframe.clientWidth - menuRect.left + PANEL_GAP_PX + 'px'
    progress.classList.replace('hidden', 'flex')
    progressBar.style.width = (loaded / total) * 100 + '%'
    progressText.textContent = `${Math.round(loaded / MB)} / ${Math.round(total / MB)} MB`
  }

  function pageOf(range: Range, edge: 'start' | 'end' = 'start'): number | null {
    const rects = range.getClientRects()
    const rect = rects[edge === 'start' ? 0 : rects.length - 1]
    return rect ? pagination.getPageAt(rect) : null
  }

  function spokenPage(): number | null {
    const sentence = sentences[current]
    if (!sentence) return null
    return pageOf(sentence.charRange(spokenFraction)) ?? pageOf(sentence.range)
  }

  function followSpeech(): void {
    if (state !== 'playing') return
    const page = spokenPage()
    if (page === null) return
    if (page === pagination.getCurrent()) isFollowing = true
    else if (isFollowing && page > pagination.getCurrent()) pagination.autoFlipTo(page)
  }

  function finish(label?: string): void {
    highlight(null)
    current = 0
    setState('idle', label)
  }

  function onMessage(msg: PlayerToReader): void {
    if (msg.type === 'progress') {
      if (state === 'loading') showProgress(msg.loaded, msg.total)
    } else if (msg.type === 'sentence') {
      current = msg.index
      spokenFraction = 0
      highlight(sentences[current].range)
      if (state === 'loading') setState('playing')
      followSpeech()
    } else if (msg.type === 'position') {
      current = msg.index
      spokenFraction = msg.fraction
      followSpeech()
    } else if (msg.type === 'error') {
      console.error('[BookLike] Speech error:', msg.message) // eslint-disable-line no-console
      finish('Something went wrong. Try again')
    } else {
      hasFinished = msg.type === 'ended' && isFollowing
      finish()
    }
  }

  async function connect(): Promise<chrome.runtime.Port> {
    if (port) return port
    if (!(await chrome.runtime.sendMessage({ type: 'booklike-tts-open' })))
      throw new Error('Speech player unavailable')
    const opened = chrome.runtime.connect(chrome.runtime.id, { name: TTS_PORT })
    opened.onMessage.addListener(onMessage)
    opened.onDisconnect.addListener(() => {
      port = null
      if (state === 'loading' || state === 'playing') finish('Something went wrong. Try again')
    })
    port = opened
    return opened
  }

  function firstSentenceOnPage(): number {
    const visible = pagination.getCurrent()
    const index = sentences.findIndex(({ range }) => (pageOf(range) ?? -1) >= visible)
    return index >= 0 ? index : sentences.findIndex(({ range }) => pageOf(range, 'end') === visible)
  }

  async function startAt(index: number): Promise<void> {
    current = index
    spokenFraction = 0
    hasFinished = false
    setState('loading')
    try {
      const player = await connect()
      const spoken = sentences.map(({ text, endsBlock }) => ({ text, endsBlock }))
      player.postMessage({
        type: 'start',
        lang,
        sentences: spoken,
        index,
        isRaw,
        hints,
      } satisfies ReaderToPlayer)
    } catch (err) {
      console.error('[BookLike] Speech error:', err) // eslint-disable-line no-console
      finish('Something went wrong. Try again')
    }
  }

  button.addEventListener('click', () => {
    if (state === 'loading') return
    if (state === 'playing') {
      port?.postMessage({ type: 'pause' } satisfies ReaderToPlayer)
      setState('paused')
    } else if (state === 'paused' && spokenPage() === pagination.getCurrent()) {
      if (port) {
        port.postMessage({ type: 'resume' } satisfies ReaderToPlayer)
        setState('playing')
      } else void startAt(current)
    } else {
      if (hasFinished) pagination.autoFlipTo(0)
      sentences = collectSentences(doc, container, lang)
      const index = firstSentenceOnPage()
      if (index < 0) {
        port?.postMessage({ type: 'stop' } satisfies ReaderToPlayer)
        finish()
        return
      }
      isFollowing = true
      void startAt(index)
    }
  })
  if (process.env.NODE_ENV !== 'production') {
    const toggle = doc.createElement('button')
    toggle.className =
      'fixed bottom-4 left-4 z-50 rounded-full bg-stone-900 px-4 py-2 font-sans text-xs text-white dark:bg-stone-800'
    toggle.textContent = 'Text rules: on'
    toggle.addEventListener('click', () => {
      isRaw = !isRaw
      toggle.textContent = `Text rules: ${isRaw ? 'off' : 'on'}`
      if (state !== 'idle') void startAt(current)
    })
    doc.body.append(toggle)

    const skip = (delta: 1 | -1) => {
      if (state === 'idle' || (state === 'loading' && !port)) return
      const index = Math.max(0, Math.min(current + delta, sentences.length - 1))
      const { range } = sentences[index]
      const page = pageOf(range)
      isFollowing = true
      highlight(range)
      if (page !== null && page !== pagination.getCurrent()) pagination.autoFlipTo(page)
      void startAt(index)
    }
    doc.addEventListener('keydown', (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || lightbox.isVisible()) return
      const key = e.key.toLowerCase()
      if (key === 'i') skip(-1)
      else if (key === 'o') skip(1)
    })
  }
  pagination.onUserFlip(() => {
    hasFinished = false
    if (state === 'idle') return
    isFollowing = spokenPage() === pagination.getCurrent()
  })
  window.addEventListener('pagehide', () => port?.disconnect())
}
