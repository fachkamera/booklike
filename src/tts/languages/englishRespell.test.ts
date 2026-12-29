import { test } from 'node:test'
import assert from 'node:assert/strict'
import { respell } from './englishRespell.ts'

void test('respells whole words only', () => {
  assert.equal(respell("OpenAI's app on iPhones"), "Open A I's app on I phones")
  assert.equal(respell('latex and MyiPhone'), 'latex and MyiPhone')
})
