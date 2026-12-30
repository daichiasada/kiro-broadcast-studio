import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildManifest, validateManifest, buildHandlerResult, assertKeysOnly, manifestKeys } from '../src/manifest.mjs'
import { isFolktaleKey, partKey, artKey, manifestKey, isKeyOfWork } from '../src/keys.mjs'
import { goodWork } from './helpers.mjs'

const metadata = {
  genre: 'Fable', summary: 'A fox and a lonely man.',
  characters: [{ name: 'Gon', description: 'A fox.' }, { name: 'Hyoju', description: 'A man.' }, { name: 'Mohei', description: 'An elder.' }],
}
const make = (parts = [{ title: 'Part 1', seconds: 600 }]) => buildManifest({ work: goodWork(), title: 'Gon the Fox', metadata, parts })

test('builds a valid folktale manifest with keys only', () => {
  const m = make([{ title: 'Part 1', seconds: 880 }, { title: 'Part 2', seconds: 500 }])
  assert.equal(m.id, 'f-628')
  assert.equal(m.kind, 'folktale')
  assert.equal(m.source.authorDeathYear, 1943)
  assert.equal(m.source.copyrightField, 'not-listed')
  assert.equal(m.parts[1].videoKey, 'programs/folktales/628/part-2.mp4')
  assert.ok(m.credits.includes('card628.html') && m.credits.includes('Kiro Broadcast Studio'))
  assert.ok(!('youtubeId' in m))
  assert.deepEqual(JSON.parse(JSON.stringify(m)), m)
})

test('key validation rejects URLs, traversal and other prefixes', () => {
  assert.equal(isFolktaleKey(manifestKey('628')), true)
  assert.equal(isFolktaleKey(partKey('628', 1, 'mp3')), true)
  assert.equal(isFolktaleKey(artKey('628', 'gon-the-fox')), true)
  for (const bad of [
    'https://bucket.s3.amazonaws.com/programs/folktales/628/manifest.json', 'programs/folktales/../scripts/cm/a.json',
    'programs/folktales/628/../../x.mp3', 'scripts/cm/a.json', 'programs/folktales/628/part-1.exe', 'programs/folktales/abc/manifest.json',
    '/programs/folktales/628/manifest.json', 'programs/folktales/628/part-1.mp3?x=1', 'programs/folktales/628/art/A.svg', '', null, 5,
  ]) assert.equal(isFolktaleKey(bad), false, String(bad))
  assert.equal(isKeyOfWork(partKey('629', 1, 'mp3'), '628'), false)
  assert.throws(() => partKey('628', 0, 'mp3'))
  assert.throws(() => partKey('628', 1, 'exe'))
  assert.throws(() => partKey('6/28', 1, 'mp3'))
})

test('validation lists every problem', () => {
  const ok = make()
  const clone = () => JSON.parse(JSON.stringify(ok))
  const fails = (mut, re) => { const m = clone(); mut(m); assert.throws(() => validateManifest(m), re) }
  fails((m) => { m.parts[0].videoKey = 'https://example.com/v.mp4' }, /videoKey/)
  fails((m) => { m.parts[0].audioKey = 'programs/folktales/629/part-1.mp3' }, /audioKey/)
  fails((m) => { m.parts[0].captionsKey = 'programs/folktales/628/../x.vtt' }, /captionsKey/)
  fails((m) => { m.parts[0].seconds = 1200 }, /seconds/)
  fails((m) => { m.parts = [] }, /parts/)
  fails((m) => { m.characters = m.characters.slice(0, 2) }, /characters/)
  fails((m) => { delete m.source.authorDeathYear }, /authorDeathYear/)
  fails((m) => { m.source.copyrightField = 'あり' }, /copyrightField/)
  fails((m) => { m.source.aozoraCardUrl = 'https://evil.example/cards/1/card1.html' }, /aozoraCardUrl/)
  fails((m) => { m.kind = 'video' }, /kind/)
  fails((m) => { m.youtubeId = 'abc' }, /youtubeId/)
  fails((m) => { m.id = 'f-x' }, /id/)
  fails((m) => { m.credits = '' }, /credits/)
  assert.throws(() => validateManifest(null))
})

test('handler result holds keys only', () => {
  const m = make([{ title: 'Part 1', seconds: 500 }])
  const r = buildHandlerResult({ manifest: m, characterKeys: [artKey('628', 'gon')] })
  assert.deepEqual(Object.keys(r).sort(), ['keys', 'manifestKey', 'ok', 'workId'])
  assert.equal(r.manifestKey, 'programs/folktales/628/manifest.json')
  assert.ok(r.keys.every((k) => k.startsWith('programs/folktales/628/')))
  assert.equal(r.keys.length, manifestKeys(m, [artKey('628', 'gon')]).length)
  assert.throws(() => buildHandlerResult({ manifest: m, characterKeys: ['https://x/y.svg'] }), /non-key/)
  assert.throws(() => assertKeysOnly({ ...r, url: 'https://x' }), /unexpected/)
  assert.throws(() => assertKeysOnly({ ...r, keys: [...r.keys, 'programs/folktales/629/manifest.json'] }), /non-key/)
})
