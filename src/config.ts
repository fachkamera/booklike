/** Minimum natural resolution for an image to be kept. */
export const MIN_NATURAL_RESOLUTION = 10_000

/** Minimum rendered resolution for an image to be kept. */
export const MIN_RENDERED_RESOLUTION = 100_000

/** Maximum aspect ratio for an image to be kept. */
export const EXTREME_ASPECT_RATIO = 5

/** Preferred minimum width (px) when selecting a JPEG/PNG source for EPUB export. */
export const EPUB_IMAGE_MIN_WIDTH = 800

/** Maximum time (ms) to wait for JS-rendered content to appear before proceeding with extraction. */
export const JS_RENDER_WAIT_TIMEOUT = 2_000

/** Maximum time (ms) to wait for images to load before proceeding with extraction. */
export const IMAGE_LOAD_TIMEOUT = 5_000

/** Settle delay (ms) after images load — allows page JS handlers and CSS transitions to complete. */
export const IMAGE_LOAD_SETTLE_MS = 150

/** Minimum word count for extracted article content to be considered readable. */
export const MIN_ARTICLE_WORD_COUNT = 50

/** Maximum fraction of the article's text an element may hold before it's considered unsafe to remove. */
export const SAFE_REMOVE_MAX_TEXT_FRACTION = 0.25

/** Maximum character length of a single breadcrumb link's text. */
export const BREADCRUMB_MAX_LINK_TEXT = 60

/** Maximum total text length of a breadcrumb container per link. */
export const BREADCRUMB_MAX_CONTAINER_TEXT_PER_LINK = 80

/** Maximum text length of a timestamp ancestor element to be considered metadata. */
export const SHARE_BYLINE_MAX_ANCESTOR_TEXT = 300

/** Maximum text length for a rubric/kicker/eyebrow label element to be removed. */
export const RUBRIC_MAX_TEXT_CHARS = 50

/** Minimum length of loose text inside a figure (outside its caption) to be pulled into the caption rather than discarded. */
export const FIGURE_LOOSE_TEXT_MIN_CHARS = 12

/** Minimum letters in a sup/sub that fills its whole line to treat it as small text. */
export const PRESENTATIONAL_SUP_MIN_LETTERS = 3

/** Maximum text length for a non-heading element to count as the label of a section. */
export const SECTION_LABEL_MAX_CHARS = 36

/** Maximum total text length (label plus title) of a block around a video embed for the whole block to be removed. */
export const VIDEO_BLOCK_MAX_TEXT_CHARS = 200

/** Maximum non-link prose chars in a related-links paragraph or "See also" block. */
export const RELATED_SECTION_MAX_PROSE_CHARS = 50

/** Minimum word overlap fraction for a heading/paragraph to be considered a duplicate of the article (sub-)title. */
export const REDUNDANT_HEADING_OVERLAP_THRESHOLD = 0.6

/** Minimum word overlap fraction for a heading to be considered a variant of an already-removed heading. */
export const VARIANT_HEADING_OVERLAP_THRESHOLD = 0.75

/** Number of chars compared at the start/end of two strings to detect shared phrasing. */
export const EDGE_COMPARISON_CHARS = 20

/** Max number of leading paragraphs to check for title/subtitle repetition. */
export const LEADING_PARA_CHECK_LIMIT = 3

/** Max ratio of paragraph length to reference (title/subtitle) length for word-overlap redundancy checks. */
export const REDUNDANT_PARA_LENGTH_RATIO = 2

/** Words with length ≤ this value are excluded from word overlap calculations (stop words). */
export const OVERLAP_WORD_LENGTH_THRESHOLD = 2

/** Max char length of a text node for loose date detection to apply. */
export const META_TEXT_MAX_CHARS = 80

/** Max non-link chars in a single-link paragraph before it's kept as real content. */
export const SINGLE_LINK_PARA_MAX_NONLINK_CHARS = 3

/** Max char length of a paragraph for cross-article deduplication. */
export const DEDUP_ATTRIBUTION_MAX_CHARS = 60

/** Max number of author names to display before truncating with "et al." */
export const MAX_BYLINE_AUTHORS = 3

/** Minimum character length of a selected word to trigger dictionary lookup. */
export const DICT_MIN_CHARS = 2

/** Parts of speech shown per dictionary entry; the rest are dropped as long-tail senses. */
export const DICT_MAX_POS = 3

/** Gap (px) between the selected word and the dictionary popover. */
export const DICT_POPOVER_GAP_PX = 8

/** Minimum distance (px) the dictionary popover keeps from the viewport edges. */
export const DICT_POPOVER_VIEWPORT_MARGIN_PX = 8

/**
 * Height (px) the dictionary popover falls back to when neither side of the selection
 * has room for it, as in a very short window.
 */
export const DICT_POPOVER_MIN_HEIGHT_PX = 120

/**
 * Base URL of the self-hosted pronunciation recordings. Keys are `<word>.opus`
 */
export const DICT_AUDIO_BASE = 'https://audio.booklike.app/v1/en/'

/**
 * Credits page for a recording.
 */
export const DICT_CREDITS_BASE = 'https://booklike.app/credits#'

/** Speech rate for the speechSynthesis pronunciation fallback (1 = normal). */
export const DICT_SPEECH_RATE = 0.9

/**
 * Time (ms) the service worker gives a pronunciation download before aborting.
 */
export const DICT_AUDIO_FETCH_TIMEOUT_MS = 8000

/** Max time (ms) the pronunciation button stays locked before accepting clicks again. */
export const DICT_AUDIO_MAX_MS = 10000

/**
 * Time (ms) allowed to get pronunciation audio playing before falling back to speech
 * synthesis.
 */
export const DICT_AUDIO_DEADLINE_MS = 4000

/**
 * Time (ms) a pronunciation click may stay pending before the button shows its loading
 * state.
 */
export const DICT_AUDIO_LOADING_DELAY_MS = 150

/** Time (ms) allowed for speech synthesis to actually start before the button unlocks. */
export const DICT_SPEECH_START_MS = 1000

/** Time (ms) to wait for beforeprint event before assuming print was blocked by CSP sandbox. */
export const PRINT_SANDBOX_DETECT_MS = 300

/** Duration (ms) for the "use keyboard shortcut to print" toast. */
export const PRINT_TOAST_DURATION_MS = 3_000

/** Monthly limit for EPUB downloads that include images. */
export const EPUB_IMAGE_QUOTA_MONTHLY = 10

/** Show remaining-quota hint when usage reaches this count. */
export const EPUB_IMAGE_QUOTA_WARN_AT = 5

/** Articles with more images than this skip image embedding entirely (too heavy for EPUB). */
export const EPUB_MAX_ARTICLE_IMAGES = 10

/** Number of wheel delta samples to keep for momentum/gesture detection. */
export const WHEEL_DELTA_BUFFER_SIZE = 150

/** Minimum gap (ms) between wheel events to treat the next event as a fresh gesture. */
export const WHEEL_FRESH_GESTURE_GAP_MS = 200

/** Horizontal gap (px) between the menu bar and an open submenu panel. */
export const PANEL_GAP_PX = 8

/** Minimum distance (px) an open submenu panel keeps from the viewport edges. */
export const PANEL_VIEWPORT_PAD_PX = 16

/** Grace period (ms) after reader activation during which a tab reload won't deactivate the reader. */
export const READER_ACTIVATION_GRACE_MS = 3000

/** Base URL for per-version release notes; the manifest version tag is appended. */
export const RELEASE_NOTES_URL = 'https://github.com/fachkamera/booklike/releases/tag/'

export interface TtsModel {
  base: string
  /** Randomness of the speech, overrides the model's default. Lower repeats fewer words but sounds flatter. */
  temperature?: number
  /** Longest clause (tokens) spoken in one go rather than cut mid-phrase. Defaults to the model's chunk limit. */
  maxClauseTokens?: number
  files: Record<
    'manifest' | 'textEmbeddings' | 'flowLmMain' | 'flowLmFlow' | 'mimiDecoder' | 'voice',
    { name: string; bytes: number }
  >
}

/**
 * Text-to-speech model per language, with file sizes in bytes (for the progress display).
 * Uploaded with scripts/upload-tts.ts. Published files are cached forever: give a changed file a new name.
 */
export const TTS_MODELS = {
  en: {
    base: 'https://tts.booklike.app/v1/en/',
    maxClauseTokens: 65,
    files: {
      manifest: { name: 'manifest.json', bytes: 5_157 },
      textEmbeddings: { name: 'text_embeddings.f16', bytes: 8_194_048 },
      flowLmMain: { name: 'flow_lm_main_int8.onnx', bytes: 76_063_483 },
      flowLmFlow: { name: 'flow_lm_flow_int8.onnx', bytes: 9_967_719 },
      mimiDecoder: { name: 'mimi_decoder_int8.onnx', bytes: 22_688_110 },
      voice: { name: 'voices/jane.f16', bytes: 3_661_824 },
    },
  },
  de: {
    base: 'https://tts.booklike.app/v1/de/',
    temperature: 0.2,
    files: {
      manifest: { name: 'manifest.json', bytes: 5_192 },
      textEmbeddings: { name: 'text_embeddings.f16', bytes: 8_194_048 },
      flowLmMain: { name: 'flow_lm_main_int8.onnx', bytes: 76_063_483 },
      flowLmFlow: { name: 'flow_lm_flow_int8.onnx', bytes: 9_967_719 },
      mimiDecoder: { name: 'mimi_decoder_int8.onnx', bytes: 22_688_110 },
      voice: { name: 'voices/cml-7002.f16', bytes: 3_416_064 },
    },
  },
  fr: {
    base: 'https://tts.booklike.app/v1/fr/',
    temperature: 0.2,
    files: {
      manifest: { name: 'manifest.json', bytes: 5_318 },
      textEmbeddings: { name: 'text_embeddings.f16', bytes: 8_194_048 },
      flowLmMain: { name: 'flow_lm_main_int8.onnx', bytes: 76_063_417 },
      flowLmFlow: { name: 'flow_lm_flow_int8.onnx', bytes: 9_966_003 },
      mimiDecoder: { name: 'mimi_decoder_int8.onnx', bytes: 22_688_110 },
      voice: { name: 'voices/estelle.f16', bytes: 3_784_704 },
    },
  },
  es: {
    base: 'https://tts.booklike.app/v1/es/',
    temperature: 0.2,
    files: {
      manifest: { name: 'manifest.json', bytes: 5_207 },
      textEmbeddings: { name: 'text_embeddings.f16', bytes: 8_194_048 },
      flowLmMain: { name: 'flow_lm_main_int8.onnx', bytes: 76_063_483 },
      flowLmFlow: { name: 'flow_lm_flow_int8.onnx', bytes: 9_967_719 },
      mimiDecoder: { name: 'mimi_decoder_int8.onnx', bytes: 22_688_110 },
      voice: { name: 'voices/cml-4747.f16', bytes: 4_153_344 },
    },
  },
  it: {
    base: 'https://tts.booklike.app/v1/it/',
    temperature: 0.2,
    files: {
      manifest: { name: 'manifest.json', bytes: 5_325 },
      textEmbeddings: { name: 'text_embeddings.f16', bytes: 8_194_048 },
      flowLmMain: { name: 'flow_lm_main_int8.onnx', bytes: 76_063_483 },
      flowLmFlow: { name: 'flow_lm_flow_int8.onnx', bytes: 9_967_719 },
      mimiDecoder: { name: 'mimi_decoder_int8.onnx', bytes: 22_688_110 },
      voice: { name: 'voices/giovanni.f16', bytes: 2_064_384 },
    },
  },
  pt: {
    base: 'https://tts.booklike.app/v1/pt/',
    temperature: 0.2,
    files: {
      manifest: { name: 'manifest.json', bytes: 5_195 },
      textEmbeddings: { name: 'text_embeddings.f16', bytes: 8_194_048 },
      flowLmMain: { name: 'flow_lm_main_int8.onnx', bytes: 76_063_483 },
      flowLmFlow: { name: 'flow_lm_flow_int8.onnx', bytes: 9_967_719 },
      mimiDecoder: { name: 'mimi_decoder_int8.onnx', bytes: 22_688_110 },
      voice: { name: 'voices/cml-4067.f16', bytes: 3_072_000 },
    },
  },
  nl: {
    base: 'https://tts.booklike.app/v1/nl/',
    temperature: 0.2,
    files: {
      manifest: { name: 'manifest.json', bytes: 5_299 },
      textEmbeddings: { name: 'text_embeddings.f16', bytes: 8_194_048 },
      flowLmMain: { name: 'flow_lm_main_int8.onnx', bytes: 76_063_483 },
      flowLmFlow: { name: 'flow_lm_flow_int8.onnx', bytes: 9_967_719 },
      mimiDecoder: { name: 'mimi_decoder_int8.onnx', bytes: 22_688_110 },
      voice: { name: 'voices/daan.f16', bytes: 1_941_504 },
    },
  },
} satisfies Record<string, TtsModel>

export type TtsLanguage = keyof typeof TTS_MODELS

/** Characters of the article used to detect its language. */
export const TTS_DETECT_CHARS = 2000

/** Cache Storage key of the downloaded models. Files no longer listed in TTS_MODELS are evicted one by one. */
export const TTS_MODEL_CACHE = 'booklike-tts'

/** CPU threads for speech synthesis. More than 2 adds little speed. */
export const TTS_THREADS = 2

/** Reading speed relative to the model's natural pace. */
export const TTS_SPEED = 1

/** Segment length (seconds) of the time stretcher that applies the reading speed. */
export const TTS_STRETCH_SEGMENT_SECONDS = 0.02

/** How far (seconds) the time stretcher may shift a segment to line up the waveforms. */
export const TTS_STRETCH_SEARCH_SECONDS = 0.01

/** Seconds of speech to synthesize ahead of playback. Caps memory use on long articles. */
export const TTS_BUFFER_SECONDS = 30

/** Seconds of speech to collect before playback starts, so that slow devices don't stutter. */
export const TTS_PREBUFFER_SECONDS = 1

/** Pause (seconds) after a sentence. */
export const TTS_SENTENCE_PAUSE_SECONDS = 0.35

/** Pause (seconds) after the last sentence of a block. */
export const TTS_BLOCK_PAUSE_SECONDS = 0.75

/** Lead time (seconds) before the first scheduled audio, also after the buffer ran dry. */
export const TTS_START_DELAY_SECONDS = 0.05

/** Interval (ms) for checking playback position and refilling the buffer. */
export const TTS_TICK_MS = 100

/** Time (ms) without any connected reader after which the speech engine is unloaded. */
export const TTS_IDLE_UNLOAD_MS = 60_000

/** Frames (80 ms each) decoded to audio at once. */
export const TTS_DECODE_FRAMES = 12

/** Frames (80 ms each) decoded for the first piece of a chunk; small so that speech starts quickly. */
export const TTS_FIRST_DECODE_FRAMES = 4

/** Absolute sample level below which synthesized audio counts as silence. */
export const TTS_SILENCE_LEVEL = 0.01

/** Silence (seconds) kept around trimmed speech. */
export const TTS_KEEP_SILENCE_SECONDS = 0.05

/** Fade (seconds) applied to the edges of each chunk to avoid clicks. */
export const TTS_FADE_SECONDS = 0.005

/** Mentions of a country or its currency that an article needs before they decide what "$" stands for. */
export const TTS_CURRENCY_MIN_MENTIONS = 2

/** How many times more often than dollar countries peso countries must be mentioned to decide, and vice versa. */
export const TTS_CURRENCY_DOMINANCE = 2

/** Range in which a bare 4-digit number is spoken as a year. */
export const TTS_YEAR_MIN = 1100
export const TTS_YEAR_MAX = 2099

/** Two-digit years in dates below this belong to the 2000s, the others to the 1900s. */
export const TTS_SHORT_YEAR_PIVOT = 50

/** Longest all-caps word that is treated as an acronym when reading aloud. */
export const TTS_ACRONYM_MAX_LETTERS = 5

/** Fewest digits of a phone number in national notation, so that dates, opening hours and postcodes are left alone. */
export const TTS_PHONE_MIN_DIGITS: Record<TtsLanguage, number> = {
  en: 10,
  de: 7,
  fr: 9,
  es: 9,
  it: 9,
  pt: 9,
  nl: 8,
}

/** Fewest digits of a phone number that starts with a country code. */
export const TTS_PHONE_INTERNATIONAL_MIN_DIGITS = 9

/** Fewest digits of a phone number that follows a word like "Tel.". */
export const TTS_PHONE_CUED_MIN_DIGITS = 5

/** Most digits of a phone number, as defined by E.164. */
export const TTS_PHONE_MAX_DIGITS = 15

/** URL paths with more segments or characters than this are left out when reading aloud. */
export const TTS_URL_PATH_MAX_SEGMENTS = 3
export const TTS_URL_PATH_MAX_CHARS = 40
