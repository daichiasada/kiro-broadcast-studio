import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chunkText, checkCoverage, assertCoverage, searchChunks, splitSentences } from '../src/chunk.mjs'
import { cleanText } from './helpers.mjs'

test('splits sentences and keeps closing quotes with them', () => {
  assert.deepEqual(splitSentences('「兵十だな」と、ごんは思いました。ふと見ると、人がいます。'), ['「兵十だな」と、ごんは思いました。', 'ふと見ると、人がいます。'])
  assert.deepEqual(splitSentences('「わあ！」「うん。」終わり'), ['「わあ！」', '「うん。」', '終わり'])
})

test('chunks the real work, in order, without losing a character', () => {
  const text = cleanText()
  const chunks = chunkText(text, { maxChars: 200 })
  assert.ok(chunks.length > 20)
  assert.ok(chunks.every((c, i) => c.ord === i && c.text.length <= 200 && c.text.length > 0))
  assert.equal(assertCoverage(text, chunks).ok, true)
  // chunks never cross a paragraph
  const paras = text.split('\n')
  assert.ok(chunks.every((c) => paras[c.para].includes(c.text)))
})

test('cuts a sentence longer than maxChars and still covers it', () => {
  const text = 'あ'.repeat(95) + '。\nい。'
  const chunks = chunkText(text, { maxChars: 30 })
  assert.ok(chunks.every((c) => c.text.length <= 30))
  assert.equal(checkCoverage(text, chunks).ok, true)
})

test('coverage check detects dropped, changed and reordered chunks', () => {
  const text = cleanText()
  const chunks = chunkText(text, { maxChars: 150 })
  assert.equal(checkCoverage(text, chunks.slice(1)).ok, false)
  assert.equal(checkCoverage(text, chunks.filter((_, i) => i !== 5)).ok, false)
  const changed = chunks.map((c, i) => (i === 3 ? { ...c, text: c.text.slice(0, -2) } : c))
  const r = checkCoverage(text, changed)
  assert.equal(r.ok, false)
  assert.ok(r.firstDifference > 0)
  const swapped = [...chunks]; [swapped[2], swapped[3]] = [swapped[3], swapped[2]]
  assert.equal(checkCoverage(text, swapped).ok, false)
  assert.throws(() => assertCoverage(text, chunks.slice(1)), /coverage/)
})

test('rejects tiny maxChars', () => assert.throws(() => chunkText('あ', { maxChars: 3 })))

test('keyword search: all terms must match, story order, limit', () => {
  const chunks = chunkText(cleanText(), { maxChars: 200 })
  const hits = searchChunks(chunks, '兵十 うなぎ')
  assert.ok(hits.length > 0 && hits.every((c) => c.text.includes('兵十') && c.text.includes('うなぎ')))
  assert.deepEqual(hits.map((c) => c.ord), [...hits.map((c) => c.ord)].sort((a, b) => a - b))
  assert.deepEqual(searchChunks(chunks, 'zzzz'), [])
  assert.deepEqual(searchChunks(chunks, '  '), [])
  assert.equal(searchChunks(chunks, '兵十', { limit: 2 }).length, 2)
  assert.equal(searchChunks([{ ord: 0, en_text: 'The Fox ran' }], 'fox', { field: 'en_text' }).length, 1)
})
