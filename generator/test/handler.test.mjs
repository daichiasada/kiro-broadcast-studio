import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assertHandlerResult, parseEvent, ERROR_CODES, RESERVE_MS, RENDER_DEADLINE_MARGIN_MS, TRANSLATE_SLICE } from '../handler.mjs'
import { fakeModel, fakePolly, makeEnv, JOB_ID, WORK } from './harness.mjs'
import { isKeyOfWork, manifestKey, partKey, workFileKey, speechMetaKey, translationSliceKey, jobKey } from '../src/keys.mjs'
import { validateManifest } from '../src/manifest.mjs'

const ev = (extra = {}) => ({ workId: WORK, jobId: JOB_ID, ...extra })
const last = (rs) => rs.at(-1)

test('runs all stages through self-invokes and returns only status and S3 keys', async () => {
  const { s3, run } = makeEnv()
  const results = await run(ev())
  const final = last(results)
  assert.equal(final.status, 'succeeded')
  assert.equal(final.ok, true)
  assert.deepEqual(results.map((r) => r.stage).slice(0, 8), ['fetch', 'chunk', 'metadata', 'translate', 'speech', 'parts', 'render', 'done'])
  assert.ok(results.slice(0, -1).every((r) => r.status === 'running'))
  assert.equal(final.manifestKey, manifestKey(WORK))
  // Keys only: every string in every result is a status word, an id, or an S3 key of this work.
  for (const r of results) {
    assertHandlerResult(r)
    for (const [k, v] of Object.entries(r)) {
      if (k === 'keys') for (const key of v) assert.ok(isKeyOfWork(key, WORK) && !key.includes('/work/'))
      else assert.ok(['boolean', 'string'].includes(typeof v), `${k} is ${typeof v}`)
    }
  }
  const text = JSON.stringify(results)
  assert.ok(!text.includes('ごん'), 'no Japanese text in results')
  assert.ok(!/https?:|Bearer|Buffer|mp4-part/.test(text), 'no URL, token or bytes in results')
  // The manifest is in S3, valid, and the result lists its deliverables.
  const manifest = validateManifest(s3.json(final.manifestKey))
  assert.equal(manifest.id, 'f-628')
  assert.equal(manifest.title, 'Gon the Fox')
  assert.ok(final.keys.includes(partKey(WORK, 1, 'mp4')))
  assert.ok(final.keys.includes(partKey(WORK, 1, 'vtt')))
  assert.ok(final.keys.some((k) => k.includes('/art/gon-the-fox.svg')))
})

test('writes only under programs/folktales/<workId>/', async () => {
  const { s3, run } = makeEnv()
  await run(ev())
  assert.ok(s3.puts.length > 20)
  for (const k of [...s3.puts, ...s3.gets]) assert.ok(k.startsWith(`programs/folktales/${WORK}/`), k)
})

test('job state is recorded for every stage and ends done and succeeded', async () => {
  const { s3, run } = makeEnv()
  await run(ev())
  const job = s3.json(jobKey(WORK))
  assert.equal(job.state, 'succeeded')
  assert.equal(job.stage, 'done')
  assert.equal(job.jobId, JOB_ID)
  assert.equal(job.partDone, job.partTotal)
  assert.equal(job.error, null)
})

test('a stage that already has its files does no work again (idempotent resume)', async () => {
  const { s3, deps, run } = makeEnv()
  await run(ev())
  const modelCalls = deps.model.calls.length
  const pollyCalls = deps.polly.calls.length
  const renders = deps.renderPart.calls.length
  const fetches = deps.fetchImpl.seen.length
  const objectsBefore = new Map(s3.objects)
  // Run every stage again by name.
  for (const stage of ['fetch', 'chunk', 'metadata', 'translate', 'speech', 'parts', 'render']) {
    const r = await run(ev({ stage }), { max: 1 })
    assert.equal(r[0].status, 'running', stage)
  }
  assert.equal(deps.model.calls.length, modelCalls)
  assert.equal(deps.polly.calls.length, pollyCalls)
  assert.equal(deps.renderPart.calls.length, renders)
  assert.equal(deps.fetchImpl.seen.length, fetches)
  for (const [k, v] of objectsBefore) if (!k.endsWith('job.json')) assert.deepEqual(s3.objects.get(k), v, k)
})

test('a finished job returns the same keys without running anything', async () => {
  const { deps, run } = makeEnv()
  const first = last(await run(ev()))
  const before = deps.model.calls.length
  const again = await run(ev(), { max: 1 })
  assert.deepEqual(again[0], first)
  assert.equal(deps.model.calls.length, before)
})

test('resumes after a crash in the middle of speech and only synthesises what is missing', async () => {
  const polly = fakePolly()
  let n = 0
  const real = polly.client.send
  polly.client.send = async (cmd) => { if (cmd.input.OutputFormat === 'mp3' && ++n === 6) throw new Error('throttled'); return real(cmd) }
  const { s3, deps, run } = makeEnv({ polly })
  const rs = await run(ev())
  const failed = last(rs)
  assert.equal(failed.status, 'failed')
  assert.equal(failed.errorCode, 'speech_failed')
  assert.equal(failed.stage, 'speech')
  assert.equal(s3.json(jobKey(WORK)).state, 'failed')
  const done = [...s3.objects.keys()].filter((k) => /work\/audio-\d+\.json$/.test(k)).length
  assert.equal(done, 5)
  const before = polly.calls.filter((c) => c.OutputFormat === 'mp3').length
  const resumed = await run(ev())
  assert.equal(last(resumed).status, 'succeeded')
  const total = (await import('../src/chunk.mjs')).chunkText(s3.json(workFileKey(WORK, 'source')).text).length
  assert.equal(polly.calls.filter((c) => c.OutputFormat === 'mp3').length - before, total - 5)
  assert.equal(resumed[0].stage, 'speech')
  assert.ok(deps.renderPart.calls.length >= 1)
})

test('yields to a new invocation when the time reserve is not met, and never repeats finished work', async () => {
  const { s3, deps, run } = makeEnv()
  // Enough time for the short stages, not enough to start a second translate slice or a second part render.
  const ctx = { getRemainingTimeInMillis: () => RESERVE_MS.translate - 1 }
  const rs = await run(ev(), { context: ctx })
  assert.equal(last(rs).status, 'succeeded')
  const chunks = s3.json(workFileKey(WORK, 'chunks')).chunks
  assert.ok(chunks.length > TRANSLATE_SLICE, 'the fixture needs more than one translation slice')
  const yielded = (stage) => rs.filter((r) => r.stage === stage && r.nextStage === stage).length
  assert.ok(yielded('translate') >= 1, 'translate continued in a new invocation')
  assert.ok(yielded('render') >= 1, 'render continued in a new invocation')
  const translateCalls = deps.model.calls.filter((c) => !c.system.includes('analyse')).length
  assert.equal(translateCalls, Math.ceil(chunks.length / 8))
  const parts = s3.json(workFileKey(WORK, 'parts')).parts
  assert.equal(deps.renderPart.calls.length, parts.length)
  assert.deepEqual(deps.renderPart.calls.map((c) => c.part.n), parts.map((p) => p.n))
  assert.equal(s3.json(jobKey(WORK)).partDone, parts.length)
})

test('manifest is blocked when the translation does not cover every chunk', async () => {
  const { s3, run } = makeEnv()
  await run(ev())
  const manifest = s3.objects.get(manifestKey(WORK))
  s3.objects.delete(manifestKey(WORK))
  const tr = s3.json(workFileKey(WORK, 'translation'))
  tr.items.pop()
  s3.objects.set(workFileKey(WORK, 'translation'), Buffer.from(JSON.stringify(tr)))
  const putsBefore = s3.puts.length
  const r = await run(ev({ stage: 'manifest' }), { max: 1 })
  assert.equal(r[0].status, 'failed')
  assert.equal(r[0].errorCode, 'manifest_gate_failed')
  assert.equal(r[0].manifestKey, undefined)
  assert.ok(!s3.objects.has(manifestKey(WORK)), 'no manifest was written')
  assert.deepEqual(s3.puts.slice(putsBefore).filter((k) => k.endsWith('manifest.json')), [])
  assert.ok(manifest.length > 0)
})

test('manifest is blocked when the chunks no longer equal the source text', async () => {
  const { s3, run } = makeEnv()
  await run(ev())
  s3.objects.delete(manifestKey(WORK))
  const c = s3.json(workFileKey(WORK, 'chunks'))
  c.chunks[3].text = c.chunks[3].text.slice(0, -5)
  s3.objects.set(workFileKey(WORK, 'chunks'), Buffer.from(JSON.stringify(c)))
  const r = await run(ev({ stage: 'manifest' }), { max: 1 })
  assert.equal(r[0].errorCode, 'manifest_gate_failed')
  assert.ok(!s3.objects.has(manifestKey(WORK)))
})

test('manifest is blocked when a part video is missing', async () => {
  const { s3, run } = makeEnv()
  await run(ev())
  s3.objects.delete(manifestKey(WORK))
  s3.objects.delete(partKey(WORK, 1, 'mp4'))
  const r = await run(ev({ stage: 'manifest' }), { max: 1 })
  assert.equal(r[0].errorCode, 'manifest_gate_failed')
  assert.ok(!s3.objects.has(manifestKey(WORK)))
})

test('a translation the validator rejects fails the job and never reaches speech', async () => {
  const model = fakeModel()
  const real = model.complete
  model.complete = async (r) => {
    if (r.system.includes('analyse')) return real(r)
    const batch = JSON.parse(/<chunks>\n([\s\S]*)\n<\/chunks>/.exec(r.prompt)[1])
    return JSON.stringify(batch.slice(1).map((b) => ({ id: b.id, en: 'x'.repeat(b.ja.length) }))) // always misses the first id
  }
  const { s3, deps, run } = makeEnv({ model })
  const rs = await run(ev())
  assert.equal(last(rs).errorCode, 'translation_failed')
  assert.equal(last(rs).stage, 'translate')
  assert.equal(deps.polly.calls.length, 0)
  assert.ok(!s3.objects.has(manifestKey(WORK)))
})

test('a work that is not pinned is refused before any read or write', async () => {
  const { s3, deps, run } = makeEnv()
  const r = await run({ workId: '999', jobId: JOB_ID }, { max: 1 })
  assert.equal(r[0].errorCode, 'not_pinned')
  assert.equal(s3.puts.length + s3.gets.length, 0)
  assert.equal(deps.fetchImpl.seen.length, 0)
})

test('a work id or event that could point outside the prefix is refused before any read or write', async () => {
  const { s3, deps, run } = makeEnv()
  for (const bad of [
    { workId: '../../etc/passwd', jobId: JOB_ID }, { workId: '628/../999', jobId: JOB_ID }, { workId: '628', jobId: 'not-a-uuid' },
    { workId: 628, jobId: JOB_ID }, { workId: '628', jobId: JOB_ID, stage: 'delete' }, { workId: '628', jobId: JOB_ID, key: 'other/x' },
    { workId: '628', jobId: JOB_ID, hop: -1 }, null, 'x',
  ]) {
    const r = await run(bad, { max: 1 })
    assert.equal(r[0].status, 'failed', JSON.stringify(bad))
    assert.equal(r[0].errorCode, 'invalid_event', JSON.stringify(bad))
  }
  assert.equal(s3.puts.length + s3.gets.length, 0)
  assert.equal(deps.lambda.invokes.length, 0)
  assert.throws(() => parseEvent({ workId: '1', jobId: JOB_ID, stage: 'x' }))
})

test('a tampered work file with a hostile unit number cannot produce a key outside the prefix', async () => {
  const { s3, run, deps } = makeEnv()
  await run(ev({ stage: 'fetch' }), { max: 1 })
  // The key builders refuse the number; the writer would refuse the key too (s3.test.mjs). The job fails and nothing is written.
  s3.objects.set(workFileKey(WORK, 'translation'), Buffer.from(JSON.stringify({ items: [{ ord: -1, ja: 'x', en: 'y' }] })))
  const r = await run(ev({ stage: 'speech' }), { max: 1 })
  assert.equal(r[0].status, 'failed')
  assert.ok(ERROR_CODES.includes(r[0].errorCode))
  assert.equal(r[0].errorCode, 'internal')
  for (const k of s3.puts) assert.ok(k.startsWith(`programs/folktales/${WORK}/`))
  assert.equal(deps.polly.calls.length, 0)
})

test('hop limit stops a runaway chain', async () => {
  const { run } = makeEnv()
  const r = await run(ev({ hop: 401 }), { max: 1 })
  assert.equal(r[0].errorCode, 'hop_limit')
})

test('a failed self-invoke marks the job failed and keeps the files', async () => {
  const { s3, deps, run } = makeEnv()
  deps.lambda.client.send = async () => { throw new Error('AccessDenied') }
  const r = await run(ev(), { max: 1 })
  assert.equal(r[0].errorCode, 'invoke_failed')
  assert.ok(s3.objects.has(workFileKey(WORK, 'source')))
  assert.equal(s3.json(jobKey(WORK)).state, 'failed')
})

test('the license gate stops a work whose card fails the check', async () => {
  const { s3, run } = makeEnv({ currentYear: 2000 })
  const r = await run(ev(), { max: 1 })
  assert.equal(r[0].errorCode, 'license')
  assert.ok(!s3.objects.has(workFileKey(WORK, 'source')))
})

test('translation slices and speech files use only valid keys', () => {
  assert.ok(isKeyOfWork(translationSliceKey(WORK, 3), WORK))
  assert.ok(isKeyOfWork(speechMetaKey(WORK, 12), WORK))
  assert.throws(() => speechMetaKey(WORK, -1))
  assert.throws(() => translationSliceKey('../1', 0))
})

test('a render that outlasts the time left is failed and recorded before the platform timeout', async () => {
  const { s3, run } = makeEnv({ renderPart: () => new Promise(() => {}) }) // never settles, like a render that would hit the Lambda timeout
  const inRender = () => { try { return s3.json(jobKey(WORK)).stage === 'render' } catch { return false } }
  const ctx = { getRemainingTimeInMillis: () => (inRender() ? RENDER_DEADLINE_MARGIN_MS + 20 : 1_800_000) }
  const rs = await run(ev(), { context: ctx })
  assert.equal(last(rs).errorCode, 'render_failed')
  const job = s3.json(jobKey(WORK))
  assert.equal(job.state, 'failed')
  assert.match(job.error, /^render_failed: /)
  assert.ok(!s3.objects.has(manifestKey(WORK)))
})

test('a failed database index write is logged and shown as a job warning', async () => {
  const logs = []
  const { s3, deps, run } = makeEnv({ log: (l) => logs.push(l) })
  deps.store.index = async () => false
  const rs = await run(ev())
  assert.equal(last(rs).status, 'succeeded')
  assert.ok(s3.json(jobKey(WORK)).warnings.includes('db_index_failed:publishWork'))
  assert.ok(logs.some((l) => l.errorCode === 'db_index_failed' && l.method === 'publishWork'))
})
