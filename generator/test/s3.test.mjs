import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createFolktaleWriter, MAX_BYTES } from '../src/s3.mjs'

class Put { constructor(input) { this.input = input } }
const setup = () => {
  const sent = []
  const w = createFolktaleWriter({ client: { send: async (c) => { sent.push(c.input) } }, bucket: 'b', Command: Put })
  return { sent, w }
}

test('writes under programs/folktales/ with SSE and the right content type', async () => {
  const { sent, w } = setup()
  assert.equal(await w.put('programs/folktales/628/manifest.json', '{"a":1}'), 'programs/folktales/628/manifest.json')
  await w.put('programs/folktales/628/part-1.mp3', Buffer.alloc(10, 1))
  await w.put('programs/folktales/628/part-1.vtt', 'WEBVTT')
  await w.put('programs/folktales/628/art/gon.svg', '<svg/>')
  assert.deepEqual(sent.map((s) => s.ContentType), ['application/json', 'audio/mpeg', 'text/vtt', 'image/svg+xml'])
  assert.ok(sent.every((s) => s.ServerSideEncryption === 'AES256' && s.Bucket === 'b'))
})

test('refuses keys outside the prefix and sends nothing', async () => {
  const { sent, w } = setup()
  for (const k of ['scripts/cm/a.json', 'screenshots/pr-1/before-x.png', 'programs/folktales/../x.json', 'programs/folktales/628/other.txt', 'programs/other/628/manifest.json', 'https://x/programs/folktales/628/manifest.json', '']) {
    await assert.rejects(w.put(k, 'x'), /outside/, k)
  }
  assert.equal(sent.length, 0)
})

test('checks sizes', async () => {
  const { sent, w } = setup()
  await assert.rejects(w.put('programs/folktales/628/manifest.json', ''), /Empty/)
  await assert.rejects(w.put('programs/folktales/628/manifest.json', 'x'.repeat(MAX_BYTES.json + 1)), /too large/)
  await assert.rejects(w.put('programs/folktales/628/part-1.vtt', Buffer.alloc(MAX_BYTES.vtt + 1)), /too large/)
  await assert.rejects(w.put('programs/folktales/628/part-1.mp3', null), /invalid/)
  assert.equal(sent.length, 0)
})

test('requires its dependencies', () => {
  assert.throws(() => createFolktaleWriter({ bucket: 'b', Command: Put }))
  assert.throws(() => createFolktaleWriter({ client: {}, Command: Put }))
})
