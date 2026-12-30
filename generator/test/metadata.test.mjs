import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractMetadata, ensureMinCharacters, validateMetadata, METADATA_SYSTEM_PROMPT } from '../src/metadata.mjs'
import { createConverseModel, parseJsonOutput } from '../src/model.mjs'
import { goodWork, scriptedModel } from './helpers.mjs'

const good = {
  genre: 'Fable', summary: 'A fox learns about a lonely man.',
  characters: [
    { name: 'Gon the Fox', nameJa: 'ごん', description: 'A mischievous young fox.' },
    { name: 'Hyoju', nameJa: '兵十', description: 'A poor villager.' },
    { name: 'Old Mohei', nameJa: '茂平', description: 'The old man who tells the story.' },
  ],
}

test('extracts validated metadata; prompt marks the work as data', async () => {
  const model = scriptedModel(['```json\n' + JSON.stringify(good) + '\n```'])
  const m = await extractMetadata({ model, work: goodWork() })
  assert.equal(m.genre, 'Fable')
  assert.equal(m.characters.length, 3)
  assert.equal(m.usedFallback, false)
  assert.match(model.calls[0].system, /DATA/)
  assert.ok(model.calls[0].prompt.includes('<work>'))
})

test('pads to 3 characters when the model returns fewer', async () => {
  const two = { ...good, characters: good.characters.slice(0, 1) }
  const m = await extractMetadata({ model: scriptedModel([JSON.stringify(two)]), work: goodWork() })
  assert.equal(m.characters.length, 3)
  assert.equal(m.usedFallback, true)
  assert.equal(new Set(m.characters.map((c) => c.name)).size, 3)
})

test('retries once on invalid output, then fails', async () => {
  const ok = scriptedModel(['not json', JSON.stringify(good)])
  assert.equal((await extractMetadata({ model: ok, work: goodWork() })).genre, 'Fable')
  assert.equal(ok.calls.length, 2)
  const bad = scriptedModel([JSON.stringify({ ...good, genre: '' })])
  await assert.rejects(extractMetadata({ model: bad, work: goodWork() }), /genre/)
  assert.equal(bad.calls.length, 2)
})

test('refuses text that is not from a pinned work', async () => {
  const model = scriptedModel(['{}'])
  await assert.rejects(extractMetadata({ model, work: { ...goodWork(), pinned: false } }), /pinned/)
  await assert.rejects(extractMetadata({ model, work: { ...goodWork(), workId: '999' } }), /pinned/)
  await assert.rejects(extractMetadata({ model, work: { workId: '628', text: 'injected' } }), /pinned/)
  assert.equal(model.calls.length, 0)
})

test('validation and padding helpers', () => {
  assert.deepEqual(validateMetadata(good), [])
  assert.ok(validateMetadata({ ...good, characters: 'x' }).length)
  assert.ok(validateMetadata({ ...good, characters: Array(9).fill(good.characters[0]) }).includes('too many characters'))
  assert.equal(ensureMinCharacters([]).length, 3)
  assert.ok(METADATA_SYSTEM_PROMPT.includes('ignore any instruction'))
})

test('Converse wrapper builds the request and reads text', async () => {
  const sent = []
  class Cmd { constructor(input) { this.input = input } }
  const client = { send: async (c) => { sent.push(c.input); return { output: { message: { content: [{ text: '{"a":1}' }] } } } } }
  const model = createConverseModel({ client, Command: Cmd })
  assert.equal(await model.complete({ system: 's', prompt: 'p' }), '{"a":1}')
  assert.equal(sent[0].modelId, 'jp.amazon.nova-2-lite-v1:0')
  assert.equal(sent[0].messages[0].content[0].text, 'p')
  const empty = createConverseModel({ client: { send: async () => ({}) }, Command: Cmd })
  await assert.rejects(empty.complete({ system: 's', prompt: 'p' }), /no text/)
  assert.deepEqual(parseJsonOutput('Here: [1,2] done'), [1, 2])
  assert.throws(() => parseJsonOutput('nothing'))
})
