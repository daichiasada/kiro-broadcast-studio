import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { escapeSsml, buildSsml, splitForPolly, mp3Duration, concatMp3, synthesize, buildVtt, POLLY_MAX_CHARS } from '../src/speech.mjs'
import { fakeMp3 } from './helpers.mjs'

class Cmd { constructor(input) { this.input = input } }
const FRAME = 1152 / 44100

test('escapes SSML special characters', () => {
  assert.equal(escapeSsml(`<b>"Tom" & 'Jerry'</b>`), '&lt;b&gt;&quot;Tom&quot; &amp; &apos;Jerry&apos;&lt;/b&gt;')
  assert.equal(buildSsml('a & b'), '<speak>a &amp; b</speak>')
})

test('splits long text at sentence ends, within the limit, losing nothing', () => {
  const text = Array.from({ length: 400 }, (_, i) => `This is sentence number ${i}.`).join(' ')
  const pieces = splitForPolly(text)
  assert.ok(pieces.length > 1)
  assert.ok(pieces.every((p) => p.length <= 2800 && p.length < POLLY_MAX_CHARS))
  assert.equal(pieces.join(''), text)
  assert.ok(pieces.slice(0, -1).every((p) => /[.]\s*$/.test(p)))
  const longWord = 'x'.repeat(7000)
  assert.equal(splitForPolly(longWord).join(''), longWord)
  assert.equal(splitForPolly('One. Two.\n\nThree.').join(''), 'One. Two.\n\nThree.')
})

test('mp3 duration from frames, with an ID3 tag; concat drops later tags', () => {
  assert.ok(Math.abs(mp3Duration(fakeMp3(100)) - 100 * FRAME) < 1e-9)
  assert.ok(Math.abs(mp3Duration(fakeMp3(10, { id3: true })) - 10 * FRAME) < 1e-9)
  assert.equal(mp3Duration(Buffer.from('not audio at all')), 0)
  const joined = concatMp3([fakeMp3(10), fakeMp3(5, { id3: true })])
  assert.ok(Math.abs(mp3Duration(joined) - 15 * FRAME) < 1e-9)
  assert.equal(joined.length, 15 * 417)
})

test('synthesizes in pieces, concatenates audio, reports real duration (all stream types)', async () => {
  const sent = []
  const streams = [(b) => b, (b) => ({ transformToByteArray: async () => new Uint8Array(b) }), (b) => Readable.from([b])]
  let n = 0
  const client = { send: async (c) => { sent.push(c.input); return { AudioStream: streams[n++ % 3](fakeMp3(20)) } } }
  const text = Array.from({ length: 300 }, (_, i) => `Sentence ${i} is here.`).join(' ')
  const r = await synthesize({ client, Command: Cmd, text })
  assert.equal(r.pieces, sent.length)
  assert.ok(r.pieces >= 3)
  assert.ok(Math.abs(r.seconds - r.pieces * 20 * FRAME) < 1e-6)
  assert.ok(sent.every((s) => s.Engine === 'neural' && s.OutputFormat === 'mp3' && s.TextType === 'ssml' && s.Text.startsWith('<speak>')))
  assert.ok(sent.every((s) => s.Text.length < POLLY_MAX_CHARS + 20))
})

test('speech marks give captions offset by earlier pieces', async () => {
  const client = {
    send: async (c) => c.input.OutputFormat === 'mp3'
      ? { AudioStream: fakeMp3(100) }
      : { AudioStream: Buffer.from('{"time":0,"type":"sentence","value":"One."}\n{"time":900,"type":"sentence","value":"Two."}\n') },
  }
  const text = `${'a'.repeat(2000)}. ${'b'.repeat(2000)}.`
  const r = await synthesize({ client, Command: Cmd, text, withMarks: true })
  assert.equal(r.pieces, 2)
  assert.deepEqual(r.marks.map((m) => m.time), [0, 900, Math.round(100 * FRAME * 1000), Math.round(100 * FRAME * 1000) + 900])
  const vtt = buildVtt(r.marks, r.seconds)
  assert.ok(vtt.startsWith('WEBVTT\n\n1\n00:00:00.000 --> 00:00:00.900\nOne.'))
  assert.match(vtt, /00:00:03\.512 --> 00:00:05\.224/)
})

test('rejects bad input and empty audio', async () => {
  const ok = { send: async () => ({ AudioStream: fakeMp3(1) }) }
  await assert.rejects(synthesize({ client: ok, Command: Cmd, text: '  ' }))
  await assert.rejects(synthesize({ client: ok, Command: Cmd, text: 'Hi.', engine: 'turbo' }), /engine/)
  await assert.rejects(synthesize({ client: { send: async () => ({ AudioStream: Buffer.from('xx') }) }, Command: Cmd, text: 'Hi.' }), /empty/)
  await assert.rejects(synthesize({ client: { send: async () => ({}) }, Command: Cmd, text: 'Hi.' }), /no audio/)
  await assert.rejects(synthesize({ Command: Cmd, text: 'Hi.' }))
})
