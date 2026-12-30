import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildCues, cuesToVtt, planScenes, assertPlan, wrapCue, mentioned, nameTokens, MAX_CUE_CHARS } from '../src/scenes.mjs'

const chars = [{ slug: 'gon', name: 'Gon the Fox' }, { slug: 'hyoju', name: 'Hyoju' }, { slug: 'villagers', name: 'The Villagers' }]
const item = (n, seconds, en = `Sentence one of item ${n}. Sentence two of item ${n}.`) => ({ ord: n, en, seconds })

test('wrapCue keeps every word and respects the width', () => {
  const t = 'word '.repeat(60).trim()
  const w = wrapCue(t, 40)
  assert.ok(w.every((l) => l.length <= 40))
  assert.equal(w.join(' '), t)
})

test('cues come from sentence marks when present and from the text when not', () => {
  const marked = buildCues([{ en: 'A. B.', seconds: 10, marks: [{ time: 0, value: 'First.' }, { time: 4000, value: 'Second.' }] }])
  assert.deepEqual(marked.map((c) => [c.start, c.end, c.text]), [[0, 4, 'First.'], [4, 10, 'Second.']])
  const plain = buildCues([{ en: 'Aaaa. Bbbb.', seconds: 8 }, { en: 'Cccc.', seconds: 2 }])
  assert.equal(plain.length, 3)
  assert.equal(plain[0].start, 0)
  assert.ok(Math.abs(plain[2].start - 8) < 1e-9 && Math.abs(plain[2].end - 10) < 1e-9)
})

test('cues are ordered, never overlap, never exceed two lines and keep all text', () => {
  const long = 'This is a very long sentence that keeps going and going so that it must be wrapped into more than one caption cue for the viewer to read comfortably.'
  const cues = buildCues([{ en: long, seconds: 12 }, item(1, 5)])
  for (let i = 0; i < cues.length; i++) {
    assert.ok(cues[i].text.length <= MAX_CUE_CHARS)
    assert.ok(cues[i].end > cues[i].start)
    if (i) assert.ok(cues[i].start >= cues[i - 1].end - 1e-9)
  }
  assert.equal(cues.slice(0, 2).map((c) => c.text).join(' '), long)
})

test('vtt has a header, numbered cues and millisecond stamps', () => {
  const vtt = cuesToVtt([{ start: 0, end: 1.5, text: 'Hello.' }, { start: 61.25, end: 3723.004, text: 'Bye.' }])
  assert.match(vtt, /^WEBVTT\n\n1\n00:00:00\.000 --> 00:00:01\.500\nHello\.\n\n2\n00:01:01\.250 --> 01:02:03\.004\nBye\.\n$/)
})

test('character mentions use names without articles, in order of first mention', () => {
  assert.deepEqual(nameTokens('The Little Traveller'), ['traveller'])
  assert.deepEqual(mentioned('Hyoju saw Gon near the fox hole.', chars), ['hyoju', 'gon'])
  assert.deepEqual(mentioned('Nobody here.', chars), [])
  assert.deepEqual(mentioned('The villagers gathered.', chars), ['villagers'])
})

test('scenes tile the part exactly, follow chunk boundaries and stay within the length limits', () => {
  const items = Array.from({ length: 40 }, (_, i) => item(i, 4 + (i % 5)))
  const plan = assertPlan(planScenes({ items, characters: chars }))
  const total = items.reduce((n, i) => n + i.seconds, 0)
  assert.equal(plan.totalFrames, Math.round(total * 30))
  assert.equal(plan.scenes.reduce((n, s) => n + s.durationFrames, 0), plan.totalFrames)
  for (const s of plan.scenes.slice(0, -1)) {
    assert.ok(s.durationFrames >= 12 * 30 && s.durationFrames <= 41 * 30, `scene ${s.index}: ${s.durationFrames}`)
    assert.ok(s.cast.length >= 1 && s.cast.length <= 2)
  }
  assert.ok(plan.scenes.length > 4)
})

test('cast follows the narration and carries over when nobody is named', () => {
  const items = [item(0, 14, 'Hyoju fished by the river. Gon watched him.'), item(1, 14, 'The sky turned dark.'), item(2, 14, 'Gon ran away.')]
  const plan = planScenes({ items, characters: chars })
  assert.deepEqual(plan.scenes[0].cast, ['hyoju', 'gon'])
  assert.deepEqual(plan.scenes[1].cast, ['hyoju', 'gon'])
  assert.deepEqual(plan.scenes[2].cast, ['gon'])
})

test('captions are scene-relative and inside the scene', () => {
  const plan = planScenes({ items: Array.from({ length: 12 }, (_, i) => item(i, 5)), characters: chars })
  for (const s of plan.scenes) for (const c of s.captions) {
    assert.ok(c.startFrame >= 0 && c.endFrame <= s.durationFrames && c.endFrame > c.startFrame)
  }
  assert.ok(plan.scenes.every((s) => s.captions.length > 0))
})

test('rejects empty input, bad durations and no characters', () => {
  assert.throws(() => planScenes({ items: [], characters: chars }))
  assert.throws(() => planScenes({ items: [item(0, 0)], characters: chars }))
  assert.throws(() => planScenes({ items: [item(0, 5)], characters: [] }))
  assert.throws(() => assertPlan({ totalFrames: 10, scenes: [{ index: 0, startFrame: 0, durationFrames: 9, captions: [] }] }))
})

test('a very short part still gives one valid scene', () => {
  const plan = assertPlan(planScenes({ items: [item(0, 2)], characters: chars }))
  assert.equal(plan.scenes.length, 1)
  assert.equal(plan.totalFrames, 60)
})
