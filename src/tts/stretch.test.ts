import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createStretcher } from './stretch.ts'

const RATE = 24_000
const tone = Float32Array.from({ length: RATE }, (_, i) => Math.sin((2 * Math.PI * 200 * i) / RATE))

function stretch(input: Float32Array, speed: number, chunk: number): number[] {
  const stretcher = createStretcher(speed, RATE)
  const out: number[] = []
  for (let i = 0; i < input.length; i += chunk) out.push(...stretcher.push(input.subarray(i, i + chunk)))
  out.push(...stretcher.flush())
  return out
}

const crossings = (audio: ArrayLike<number>) =>
  Array.from(audio).filter((v, i, all) => i > 0 && all[i - 1] < 0 && v >= 0).length

for (const chunk of [100, 7_680, RATE]) {
  void test(`changes duration but not pitch (chunks of ${chunk})`, () => {
    const out = stretch(tone, 0.88, chunk)
    assert.equal(out.length, Math.round(RATE / 0.88))
    const pitch = crossings(out) / (out.length / RATE)
    assert.ok(Math.abs(pitch - 200) < 4, `pitch ${pitch}`)
    let jump = 0
    for (let i = 1; i < out.length - 1_000; i++) jump = Math.max(jump, Math.abs(out[i] - out[i - 1]))
    assert.ok(jump < 0.1, `jump ${jump}`)
  })
}

void test('keeps very short and empty input', () => {
  assert.equal(stretch(tone.slice(0, 50), 0.88, 50).length, 57)
  assert.equal(stretch(new Float32Array(0), 0.88, 1).length, 0)
})
