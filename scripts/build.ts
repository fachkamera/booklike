import { build, context, type BuildOptions } from 'esbuild'
import { cpSync, existsSync, rmSync, watch, readFileSync, writeFileSync } from 'fs'
import { spawn } from 'child_process'

const isProd = process.argv.includes('--prod')
const isFirefox = process.argv.includes('--firefox')

interface Manifest {
  background: { service_worker?: string; scripts?: string[] }
  key?: string
  permissions: string[]
  cross_origin_embedder_policy?: object
  cross_origin_opener_policy?: object
  content_security_policy: { extension_pages: string }
}

const readManifest = () => JSON.parse(readFileSync('src/manifest.json', 'utf8')) as Manifest

const writeManifest = (manifest: Manifest) => {
  if (isFirefox) {
    delete manifest.key
    delete manifest.background.service_worker
    delete manifest.cross_origin_embedder_policy
    delete manifest.cross_origin_opener_policy
    manifest.permissions = manifest.permissions.filter((p) => p !== 'offscreen')
    manifest.content_security_policy.extension_pages =
      manifest.content_security_policy.extension_pages.replace(" 'wasm-unsafe-eval'", '')
  } else {
    delete manifest.background.scripts
  }
  writeFileSync('dist/manifest.json', JSON.stringify(manifest, null, 2))
}

rmSync('dist', { recursive: true, force: true })
cpSync('src/assets', 'dist', { recursive: true })
writeManifest(readManifest())
cpSync('THIRD_PARTY_LICENSES.txt', 'dist/THIRD_PARTY_LICENSES.txt')
cpSync('src/reader.html', 'dist/reader.html')
cpSync('src/options.html', 'dist/options.html')
if (isFirefox) {
  rmSync('dist/tts', { recursive: true, force: true })
} else {
  cpSync('THIRD_PARTY_LICENSES_ONNXRUNTIME.txt', 'dist/THIRD_PARTY_LICENSES_ONNXRUNTIME.txt')
  cpSync('src/tts/offscreen.html', 'dist/tts/offscreen.html')
  if (!isProd && existsSync('tts-models')) cpSync('tts-models', 'dist/tts/models', { recursive: true })
  cpSync('node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm', 'dist/tts/ort.wasm')
  cpSync('node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs', 'dist/tts/ort.mjs')
}

const twArgs = ['-i', 'src/styles/main.css', '-o', 'dist/reader.css']
if (isProd) twArgs.push('--minify')
else twArgs.push('--watch')

const tw = spawn('./node_modules/.bin/tailwindcss', twArgs, {
  stdio: 'inherit',
})

const sharedOptions: BuildOptions = {
  outdir: 'dist',
  bundle: true,
  target: 'chrome114',
  conditions: ['onnxruntime-web-use-extern-wasm'],
  sourcemap: !isProd,
  minify: isProd,
  drop: isProd ? ['console'] : [],
  define: {
    'process.env.NODE_ENV': JSON.stringify(isProd ? 'production' : 'development'),
  },
}

const mainOptions: BuildOptions = {
  ...sharedOptions,
  entryPoints: [
    'src/background.ts',
    'src/content.ts',
    'src/options.ts',
    ...(isFirefox ? [] : ['src/tts/offscreen.ts', 'src/tts/worker.ts']),
  ],
  format: 'esm',
}

if (isProd) {
  const twDone = new Promise((resolve) => tw.on('close', resolve))
  await Promise.all([build(mainOptions), twDone])
} else {
  const [mainCtx] = await Promise.all([context(mainOptions)])
  await Promise.all([mainCtx.watch()])
  watch('src', { recursive: true }, (_, filename) => {
    if (filename === 'reader.html') cpSync('src/reader.html', 'dist/reader.html')
    if (filename === 'options.html') cpSync('src/options.html', 'dist/options.html')
    if (filename === 'manifest.json') writeManifest(readManifest())
  })
  console.log('Watching...')
}
