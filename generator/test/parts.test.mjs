import { test } from 'node:test'
import assert from 'node:assert/strict'
import { estimateSeconds, splitIntoParts, assertPartsCover, partTitleJa, MAX_PART_SECONDS } from '../src/parts.mjs'

const item = (ord, words, extra = {}) => ({ ord, en: `${'word '.repeat(words - 1)}end.`, ...extra })

test('estimates narration time from words and pauses', () => {
  const s = estimateSeconds(`${'word '.repeat(149)}end.`) // 150 words = 60 s plus pauses
  assert.ok(s > 60.5 && s < 62)
  assert.ok(estimateSeconds('Yes, but no, and so; on.') > estimateSeconds('Yes but no and so on'))
})

test('a short tale is one part', () => {
  const items = Array.from({ length: 20 }, (_, i) => item(i, 100))
  const parts = splitIntoParts(items)
  assert.equal(parts.length, 1)
  assert.equal(parts[0].title, 'Part 1')
  assert.equal(parts[0].titleJa, '全編')
  assertPartsCover(items, parts)
})

test('a long tale is split into balanced parts of at most 900 s without dropping anything', () => {
  const items = Array.from({ length: 100 }, (_, i) => item(i, 220)) // ~ 100 * 88 s = 8800 s
  const parts = splitIntoParts(items)
  assert.equal(parts.length, Math.ceil(items.reduce((a, i) => a + estimateSeconds(i.en), 0) / MAX_PART_SECONDS))
  assert.ok(parts.every((p) => p.seconds <= MAX_PART_SECONDS))
  assert.deepEqual(parts.map((p) => p.title), parts.map((_, i) => `Part ${i + 1}`))
  assertPartsCover(items, parts)
  const secs = parts.map((p) => p.seconds)
  assert.ok(Math.max(...secs) - Math.min(...secs) < 200, `balanced: ${secs}`)
})

test('two parts get 前編 and 後編; real Polly durations win over estimates', () => {
  const items = Array.from({ length: 10 }, (_, i) => item(i, 10, { seconds: 150 })) // 1500 s real
  const parts = splitIntoParts(items)
  assert.equal(parts.length, 2)
  assert.deepEqual(parts.map((p) => p.titleJa), ['前編', '後編'])
  assert.deepEqual(parts.map((p) => p.seconds), [750, 750])
  assert.equal(partTitleJa(3, 3), '第3部')
})

test('does not make a tiny last part when the total is just over the limit', () => {
  const items = Array.from({ length: 10 }, (_, i) => item(i, 10, { seconds: 91 })) // 910 s
  const parts = splitIntoParts(items)
  assert.equal(parts.length, 2)
  assert.ok(parts[1].seconds > 300)
})

test('errors: empty input, a single chunk longer than the limit, missing coverage', () => {
  assert.throws(() => splitIntoParts([]))
  assert.throws(() => splitIntoParts([item(0, 10, { seconds: 1000 })]), /alone exceeds/)
  const items = [item(0, 10), item(1, 10)]
  const parts = splitIntoParts(items)
  assert.throws(() => assertPartsCover(items, [{ items: [items[0]] }]), /cover/)
  assert.throws(() => assertPartsCover(items, [{ items: [items[1], items[0]] }]), /cover/)
  assert.equal(parts.length, 1)
})
