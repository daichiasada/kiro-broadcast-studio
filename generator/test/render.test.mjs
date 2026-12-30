import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mkdtemp, readdir, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRenderer, loudnormBase, loudnormPass2, normaliseLoudness, parseLoudnormReport, serveDir, TARGET, COMPOSITION_ID } from '../render.mjs'
import { planScenes } from '../src/scenes.mjs'

const report = (i, tp, lra, thresh, off) => `[Parsed_loudnorm_0 @ 0x1]\n{\n  "input_i" : "${i}",\n  "input_tp" : "${tp}",\n  "input_lra" : "${lra}",\n  "input_thresh" : "${thresh}",\n  "output_i" : "-24.0",\n  "target_offset" : "${off}"\n}\n`

function fakeFfmpeg() {
  const calls = []
  const run = async (args) => {
    calls.push(args)
    if (args[0] === '-version') return { stdout: 'ffmpeg version 7.1 Copyright\nbuilt with gcc', stderr: '' }
    if (args.includes('-f')) return { stdout: '', stderr: calls.filter((c) => c.includes('-f')).length === 1 ? report('-31.2', '-6.0', '5.1', '-41.2', '0.4') : report('-24.1', '-2.3', '4.0', '-34.1', '0.0') }
    return { stdout: '', stderr: '' }
  }
  run.calls = calls
  return run
}

test('loudness settings match media/scripts/loudnorm.mjs and broadcast-loudness.md', () => {
  const script = readFileSync(new URL('../../media/scripts/loudnorm.mjs', import.meta.url), 'utf8')
  assert.match(script, /const TP = -2/)
  assert.match(script, /const LRA = 7/)
  assert.match(script, /target = '-24'/)
  assert.deepEqual(TARGET, { I: -24, TP: -2, LRA: 7 })
  assert.equal(loudnormBase(), 'loudnorm=I=-24:TP=-2:LRA=7:print_format=json')
  assert.ok(script.includes('measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true'))
  assert.match(loudnormPass2('b', { input_i: '1', input_tp: '2', input_lra: '3', input_thresh: '4', target_offset: '5' }), /^b:measured_I=1:measured_TP=2:measured_LRA=3:measured_thresh=4:offset=5:linear=true$/)
})

test('normaliseLoudness runs measure, apply, measure and stores measured values with the tool version', async () => {
  const run = fakeFfmpeg()
  const l = await normaliseLoudness({ runFfmpeg: run, input: 'in.mp4', output: 'out.mp4', now: () => new Date('2026-12-30T00:00:00Z') })
  assert.deepEqual(l.before, { I: -31.2, TP: -6, LRA: 5.1 })
  assert.deepEqual(l.after, { I: -24.1, TP: -2.3, LRA: 4 })
  assert.equal(l.tool, 'ffmpeg loudnorm (ffmpeg version 7.1 Copyright)')
  assert.equal(l.standard, 'ITU-R BS.1770')
  assert.equal(l.measuredAt, '2026-12-30T00:00:00.000Z')
  assert.ok(!/compliant/i.test(l.note.replace('Not a compliance certificate', '')))
  const apply = run.calls.find((c) => c.includes('-y'))
  assert.ok(apply.some((a) => a.includes('measured_I=-31.2') && a.includes('linear=true')))
  assert.deepEqual(apply.slice(apply.indexOf('-c:v')), ['-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', 'out.mp4'])
})

test('parseLoudnormReport reads the last JSON block and rejects output without one', () => {
  assert.equal(parseLoudnormReport(report('-20', '-1', '3', '-30', '0.1')).input_i, '-20')
  assert.throws(() => parseLoudnormReport('nothing here'))
})

const characters = [{ slug: 'gon', name: 'Gon the Fox', svg: '<svg xmlns="http://www.w3.org/2000/svg"></svg>', description: 'x' }]
const part = () => ({ n: 1, title: 'Part 1', seconds: 20, plan: planScenes({ items: [{ ord: 0, en: 'Gon ran.', seconds: 20 }], characters }) })

test('renderPart serves the narration, renders the Folktale composition, normalises, returns bytes and cleans up', async () => {
  const dirs = []
  const seen = {}
  const run = fakeFfmpeg()
  const renderPart = createRenderer({
    serveUrl: '/bundle',
    selectComposition: async (o) => { seen.select = o; return { id: o.id, durationInFrames: 600 } },
    renderMedia: async (o) => { seen.render = o; await writeFile(o.outputLocation, 'RAWVIDEO') },
    runFfmpeg: async (args) => { if (args.includes('-y')) await writeFile(args.at(-1), 'FINALVIDEO'); return run(args) },
    makeTmp: async () => { const d = await mkdtemp(join(tmpdir(), 'ft-test-')); dirs.push(d); return d },
    serve: async (dir) => { seen.served = await readdir(dir); return { url: 'http://127.0.0.1:1', close: async () => { seen.closed = true } } },
  })
  const res = await renderPart({ part: part(), characters, audio: Buffer.from('mp3bytes'), title: 'Gon the Fox', credits: 'Credits' })
  assert.equal(res.video.toString(), 'FINALVIDEO')
  assert.equal(res.loudness.target.I, -24)
  assert.equal(seen.select.id, COMPOSITION_ID)
  assert.equal(seen.select.inputProps.audioSrc, 'http://127.0.0.1:1/narration.mp3')
  assert.equal(seen.select.inputProps.partTitle, 'Part 1')
  assert.deepEqual(seen.select.inputProps.characters, [{ slug: 'gon', name: 'Gon the Fox', svg: characters[0].svg }])
  assert.equal(seen.render.codec, 'h264')
  assert.ok(seen.served.includes('narration.mp3'))
  assert.equal(seen.closed, true)
  assert.ok(res.measure.renderMs >= 0)
  await assert.rejects(readdir(dirs[0]), /ENOENT/, 'tmp dir removed')
})

test('renderPart cleans up when rendering fails and rejects empty input', async () => {
  const dirs = []
  let closed = false
  const renderPart = createRenderer({
    serveUrl: '/bundle', selectComposition: async () => ({}), renderMedia: async () => { throw new Error('chrome crashed') }, runFfmpeg: fakeFfmpeg(),
    makeTmp: async () => { const d = await mkdtemp(join(tmpdir(), 'ft-test-')); dirs.push(d); return d }, serve: async () => ({ url: 'x', close: async () => { closed = true } }),
  })
  await assert.rejects(renderPart({ part: part(), characters, audio: Buffer.from('a'), title: 't', credits: 'c' }), /chrome crashed/)
  assert.ok(closed)
  await assert.rejects(readdir(dirs[0]), /ENOENT/)
  await assert.rejects(renderPart({ part: part(), characters, audio: Buffer.alloc(0), title: 't', credits: 'c' }), /audio/)
  await assert.rejects(renderPart({ part: { plan: { scenes: [] } }, characters, audio: Buffer.from('a'), title: 't', credits: 'c' }), /scene plan/)
  assert.throws(() => createRenderer({}))
})

test('serveDir serves one directory on loopback and nothing outside it', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ft-serve-'))
  await writeFile(join(dir, 'narration.mp3'), 'AUDIO')
  const s = await serveDir(dir)
  try {
    assert.match(s.url, /^http:\/\/127\.0\.0\.1:\d+$/)
    const ok = await fetch(`${s.url}/narration.mp3`)
    assert.equal(await ok.text(), 'AUDIO')
    assert.equal(ok.headers.get('access-control-allow-origin'), '*')
    assert.equal((await fetch(`${s.url}/missing.mp3`)).status, 404)
    assert.equal((await fetch(`${s.url}/..%2F..%2Fetc%2Fpasswd`)).status, 404)
    assert.equal((await readFile(join(dir, 'narration.mp3'), 'utf8')), 'AUDIO')
  } finally {
    await s.close()
  }
})
