// Lambda handler for the folktale generator (Refs #197).
// Event: { workId, jobId, stage?, hop? }. Stages run in order: fetch, chunk, metadata, translate, speech, parts, render, manifest.
// Each invocation runs ONE stage (a long stage stops early when time runs low and continues in a new invocation), then starts the
// next invocation through the injected Lambda client (InvocationType Event). Every stage leaves files under
// programs/folktales/<workId>/ and skips work that is already there, so a repeated or resumed event does no work twice.
// The result holds status and S3 keys only: never bytes, text or URLs.
import {
  ALLOWED_WORKS, LicenseError, STAGES, UUID_RE, TranslationError,
  artKey, assertCoverage, assertTranslationCoverage, assertWorkId, buildCharacterSet, buildCredits, buildCues, buildHandlerResult, buildManifest,
  chunkText, concatMp3, createFolktaleReader, createFolktaleWriter, cuesToVtt, extractMetadata, fetchWork, isKeyOfWork,
  isPinnedWork, makeJob, manifestKey, mp3Duration, partKey, planScenes, assertPlan, renderMetaKey, speechAudioKey, speechMetaKey,
  splitIntoParts, assertPartsCover, synthesize, translateChunks, translationSliceKey, workFileKey, validateManifest,
} from './src/index.mjs'

export const ERROR_CODES = [
  'invalid_event', 'not_pinned', 'license', 'fetch_failed', 'coverage_failed', 'metadata_failed', 'translation_failed', 'speech_failed',
  'render_failed', 'manifest_gate_failed', 'key_refused', 'invoke_failed', 'hop_limit', 'internal',
]
export const STATUSES = ['running', 'succeeded', 'failed']
export const MAX_HOPS = 400
export const TRANSLATE_SLICE = 40 // chunks per slice (5 batches of 8)
/** Lambda's function timeout is 1,800 s (infra/folktale-generator.yml), so render keeps 1,500 s and still leaves 300 s of room. */
export const RENDER_DEADLINE_MARGIN_MS = 30_000 // a render still running this close to the platform timeout is failed and recorded
/** Milliseconds that must remain before a unit of work starts, per stage. A new invocation continues when less is left. */
export const RESERVE_MS = { fetch: 60_000, chunk: 30_000, metadata: 120_000, translate: 240_000, speech: 120_000, parts: 180_000, render: 1_500_000, manifest: 60_000 }

class StageError extends Error {
  constructor(code, message) { super(message); this.code = code }
}

/** Validates the event. Throws StageError('invalid_event'). */
export function parseEvent(event) {
  const e = event && typeof event === 'object' ? event : {}
  const extra = Object.keys(e).filter((k) => !['workId', 'jobId', 'stage', 'hop'].includes(k))
  if (extra.length) throw new StageError('invalid_event', `Unexpected fields: ${extra.join(', ')}`)
  try { assertWorkId(e.workId) } catch { throw new StageError('invalid_event', 'workId must be 1 to 8 digits') }
  if (typeof e.jobId !== 'string' || !UUID_RE.test(e.jobId)) throw new StageError('invalid_event', 'jobId must be a UUID')
  if (e.stage !== undefined && !STAGES.includes(e.stage)) throw new StageError('invalid_event', 'Unknown stage')
  const hop = e.hop ?? 0
  if (!Number.isInteger(hop) || hop < 0) throw new StageError('invalid_event', 'hop must be a non-negative integer')
  return { workId: e.workId, jobId: e.jobId, stage: e.stage, hop }
}

/** Throws unless the result carries only status words, ids and valid S3 keys of this work. */
export function assertHandlerResult(r) {
  const allowed = ['ok', 'status', 'workId', 'jobId', 'stage', 'nextStage', 'manifestKey', 'keys', 'errorCode']
  const extra = Object.keys(r).filter((k) => !allowed.includes(k))
  if (extra.length) throw new Error(`Handler result has unexpected fields: ${extra.join(', ')}`)
  if (typeof r.ok !== 'boolean' || !STATUSES.includes(r.status)) throw new Error('Handler result status is invalid')
  if (!/^[0-9]{1,8}$/.test(r.workId) || !UUID_RE.test(r.jobId)) throw new Error('Handler result ids are invalid')
  for (const k of ['stage', 'nextStage']) if (r[k] !== undefined && r[k] !== 'done' && !STAGES.includes(r[k])) throw new Error(`Handler result ${k} is invalid`)
  if (r.errorCode !== undefined && !ERROR_CODES.includes(r.errorCode)) throw new Error('Handler result errorCode is invalid')
  if (r.manifestKey !== undefined && !isKeyOfWork(r.manifestKey, r.workId)) throw new Error('Handler result manifestKey is invalid')
  for (const k of r.keys ?? []) if (!isKeyOfWork(k, r.workId) || k.includes('/work/') || k.endsWith('/job.json')) throw new Error('Handler result has a non-deliverable key')
  return r
}

const json = (v) => JSON.stringify(v)

/**
 * deps (every AWS client and its command class is injected; tests pass mocks):
 *  s3: { client, bucket, PutCommand, GetCommand, HeadCommand? }
 *  model: { complete({ system, prompt, maxTokens }) }            Bedrock Converse wrapper (createConverseModel)
 *  polly: { client, Command, voiceId?, engine? }
 *  lambda: { client, Command, functionName }                      self-invoke for the next stage
 *  store: job store (createJobStore)                              state and text index
 *  renderPart: async ({ workId, part, characters, audio, title, credits }) => { video: Buffer, loudness }   (render.mjs createRenderer)
 *  fetchImpl, currentYear, maxPartSeconds, remainingMs, sleep, log   optional
 */
export function createHandler(deps) {
  const { model, polly, lambda, store, renderPart } = deps
  if (!deps.s3 || !model || !polly || !lambda || !store || !renderPart) throw new Error('s3, model, polly, lambda, store and renderPart are required')
  const reader = createFolktaleReader({ client: deps.s3.client, bucket: deps.s3.bucket, Command: deps.s3.GetCommand, HeadCommand: deps.s3.HeadCommand })
  const writer = createFolktaleWriter({ client: deps.s3.client, bucket: deps.s3.bucket, Command: deps.s3.PutCommand })
  const log = deps.log ?? (() => {})

  async function selfInvoke(payload) {
    try {
      await lambda.client.send(new lambda.Command({ FunctionName: lambda.functionName, InvocationType: 'Event', Payload: Buffer.from(json(payload)) }))
    } catch {
      throw new StageError('invoke_failed', 'Could not start the next invocation')
    }
  }

  // ---- stages -----------------------------------------------------------------------------------------------------------
  /** Rejects when work does not settle within ms (ignored when ms is not a finite number). The work itself cannot be cancelled. */
  const withDeadline = (work, ms, message) => {
    if (!Number.isFinite(ms)) return work
    let timer
    const limit = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), Math.max(ms, 0)) })
    return Promise.race([work, limit]).finally(() => clearTimeout(timer))
  }
  const must = async (key, code = 'manifest_gate_failed') => {
    const v = await reader.getJson(key)
    if (v === null) throw new StageError(code, `Missing ${key.split('/').slice(3).join('/')}`)
    return v
  }
  const loadWork = async (workId) => ({ ...(await must(workFileKey(workId, 'source'))), pinned: isPinnedWork(workId) })

  const stages = {
    async fetch({ workId, index }) {
      if (await reader.exists(workFileKey(workId, 'source'))) return { done: true }
      let work
      try {
        work = await fetchWork({ workId, fetchImpl: deps.fetchImpl, currentYear: deps.currentYear })
      } catch (e) {
        throw new StageError(e instanceof LicenseError ? 'license' : 'fetch_failed', e.message)
      }
      await writer.put(workFileKey(workId, 'source'), json(work))
      await index('saveWork', work)
      return { done: true }
    },

    async chunk({ workId }) {
      if (await reader.exists(workFileKey(workId, 'chunks'))) return { done: true }
      const work = await loadWork(workId)
      const chunks = chunkText(work.text)
      try { assertCoverage(work.text, chunks) } catch (e) { throw new StageError('coverage_failed', e.message) }
      await writer.put(workFileKey(workId, 'chunks'), json({ chunks }))
      return { done: true }
    },

    async metadata({ workId, index }) {
      if (await reader.exists(workFileKey(workId, 'metadata'))) return { done: true }
      const work = await loadWork(workId)
      let metadata
      try { metadata = await extractMetadata({ model, work }) } catch (e) { throw new StageError('metadata_failed', e.message) }
      const characters = buildCharacterSet(metadata.characters)
      const art = []
      for (const c of characters) art.push(await writer.put(artKey(workId, c.slug, 'svg'), c.svg))
      await writer.put(workFileKey(workId, 'metadata'), json({ genre: metadata.genre, summary: metadata.summary, characters, artKeys: art }))
      await index('saveWork', { ...work, titleEn: ALLOWED_WORKS[workId].titleEn, genre: metadata.genre, summary: metadata.summary })
      return { done: true }
    },

    async translate({ workId, shouldYield, index }) {
      if (await reader.exists(workFileKey(workId, 'translation'))) return { done: true }
      const work = await loadWork(workId)
      const { chunks } = await must(workFileKey(workId, 'chunks'), 'internal')
      const { characters } = await must(workFileKey(workId, 'metadata'), 'internal')
      const glossary = characters.filter((c) => c.nameJa).map((c) => ({ nameJa: c.nameJa, name: c.name }))
      const slices = Math.ceil(chunks.length / TRANSLATE_SLICE)
      let worked = false
      for (let n = 0; n < slices; n++) {
        if (await reader.exists(translationSliceKey(workId, n))) continue
        if (worked && shouldYield()) return { done: false }
        try {
          const items = await translateChunks({ model, work, chunks: chunks.slice(n * TRANSLATE_SLICE, (n + 1) * TRANSLATE_SLICE), glossary, sleep: deps.sleep })
          await writer.put(translationSliceKey(workId, n), json({ items }))
        } catch (e) {
          throw new StageError(e instanceof TranslationError ? 'translation_failed' : 'internal', e.message)
        }
        worked = true
      }
      const items = []
      for (let n = 0; n < slices; n++) items.push(...(await must(translationSliceKey(workId, n), 'internal')).items)
      try { assertTranslationCoverage(chunks, items) } catch (e) { throw new StageError('coverage_failed', e.message) }
      await writer.put(workFileKey(workId, 'translation'), json({ items }))
      await index('saveChunks', workId, items)
      return { done: true }
    },

    async speech({ workId, shouldYield }) {
      const { items } = await must(workFileKey(workId, 'translation'), 'internal')
      let worked = false
      for (const it of items) {
        if (await reader.exists(speechMetaKey(workId, it.ord))) continue
        if (worked && shouldYield()) return { done: false }
        let res
        try {
          res = await synthesize({ client: polly.client, Command: polly.Command, text: it.en, voiceId: polly.voiceId, engine: polly.engine, withMarks: true })
        } catch (e) {
          throw new StageError('speech_failed', e.message)
        }
        await writer.put(speechAudioKey(workId, it.ord), res.audio)
        // The meta file is written last: its presence means this chunk is complete.
        await writer.put(speechMetaKey(workId, it.ord), json({ ord: it.ord, seconds: res.seconds, marks: res.marks ?? [] }))
        worked = true
      }
      return { done: true }
    },

    async parts({ workId }) {
      if (await reader.exists(workFileKey(workId, 'parts'))) return { done: true }
      const { items: translated } = await must(workFileKey(workId, 'translation'), 'internal')
      const { characters } = await must(workFileKey(workId, 'metadata'), 'internal')
      const items = []
      for (const t of translated) {
        const meta = await must(speechMetaKey(workId, t.ord), 'internal')
        items.push({ ord: t.ord, en: t.en, seconds: meta.seconds, marks: meta.marks })
      }
      let parts
      try {
        parts = splitIntoParts(items, { maxSeconds: deps.maxPartSeconds })
        assertPartsCover(items, parts)
      } catch (e) { throw new StageError('coverage_failed', e.message) }
      const out = []
      for (const [i, p] of parts.entries()) {
        const n = i + 1
        const buffers = []
        for (const it of p.items) {
          const b = await reader.get(speechAudioKey(workId, it.ord))
          if (!b) throw new StageError('internal', `Missing narration for chunk ${it.ord}`)
          buffers.push(b)
        }
        const audio = concatMp3(buffers)
        const seconds = Math.round(mp3Duration(audio))
        const cues = buildCues(p.items)
        const plan = assertPlan(planScenes({ items: p.items, characters: characters.map((c) => ({ slug: c.slug, name: c.name })) }))
        await writer.put(partKey(workId, n, 'mp3'), audio)
        await writer.put(partKey(workId, n, 'vtt'), cuesToVtt(cues))
        out.push({ n, title: p.title, titleJa: p.titleJa, seconds, ords: p.items.map((x) => x.ord), plan })
      }
      await writer.put(workFileKey(workId, 'parts'), json({ parts: out }))
      return { done: true }
    },

    async render({ workId, saveProgress, shouldYield, remaining }) {
      const { parts } = await must(workFileKey(workId, 'parts'), 'internal')
      const { characters } = await must(workFileKey(workId, 'metadata'), 'internal')
      const work = await loadWork(workId)
      const credits = buildCredits({ title: work.title, author: work.author, cardUrl: work.cardUrl, partCount: parts.length })
      let done = 0
      let worked = false
      for (const p of parts) {
        if (await reader.exists(partKey(workId, p.n, 'mp4'))) { done++; continue }
        if (worked && shouldYield()) { await saveProgress(done, parts.length); return { done: false } }
        const audio = await reader.get(partKey(workId, p.n, 'mp3'))
        if (!audio) throw new StageError('internal', `Missing audio for part ${p.n}`)
        let res
        try {
          const render = renderPart({ workId, part: p, characters, audio, title: ALLOWED_WORKS[workId].titleEn, credits })
          res = await withDeadline(render, remaining() - RENDER_DEADLINE_MARGIN_MS, `Render of part ${p.n} ran past the time left in this invocation`)
          if (!res?.video?.length) throw new Error('Renderer returned no video')
        } catch (e) {
          throw new StageError('render_failed', e.message)
        }
        await writer.put(partKey(workId, p.n, 'mp4'), res.video)
        await writer.put(renderMetaKey(workId, p.n), json({ n: p.n, loudness: res.loudness ?? null, seconds: p.seconds }))
        done++
        worked = true
        await saveProgress(done, parts.length)
      }
      await saveProgress(done, parts.length)
      return { done: true }
    },

    /** The full-coverage gate. Nothing is written until every check passes. */
    async manifest({ workId, index }) {
      const gate = (fn) => { try { return fn() } catch (e) { throw new StageError('manifest_gate_failed', e.message) } }
      const work = await loadWork(workId)
      const { chunks } = await must(workFileKey(workId, 'chunks'))
      const { items } = await must(workFileKey(workId, 'translation'))
      const metadata = await must(workFileKey(workId, 'metadata'))
      const { parts } = await must(workFileKey(workId, 'parts'))
      gate(() => assertCoverage(work.text, chunks))
      gate(() => assertTranslationCoverage(chunks, items))
      gate(() => assertPartsCover(items, parts.map((p) => ({ items: p.ords.map((ord) => ({ ord })) }))))
      for (const p of parts) for (const ext of ['mp4', 'mp3', 'vtt']) {
        if (!(await reader.exists(partKey(workId, p.n, ext)))) throw new StageError('manifest_gate_failed', `Missing part ${p.n} ${ext}`)
      }
      for (const k of metadata.artKeys) if (!(await reader.exists(k))) throw new StageError('manifest_gate_failed', 'Missing character art')
      const manifest = gate(() => buildManifest({
        work, title: ALLOWED_WORKS[workId].titleEn, metadata, parts: parts.map((p) => ({ title: p.title, seconds: p.seconds })),
      }))
      const result = gate(() => buildHandlerResult({ manifest, characterKeys: metadata.artKeys }))
      await writer.put(manifestKey(workId), json(manifest))
      await index('publishWork', workId)
      return { done: true, result }
    },
  }

  // ---- orchestration ----------------------------------------------------------------------------------------------------
  async function deliverables(workId) {
    const manifest = validateManifest(await must(manifestKey(workId)))
    const { artKeys } = await must(workFileKey(workId, 'metadata'))
    return buildHandlerResult({ manifest, characterKeys: artKeys })
  }

  return async function handler(event, context) {
    const startedAt = Date.now()
    const remaining = () => context?.getRemainingTimeInMillis?.() ?? deps.remainingMs?.() ?? Infinity
    let ev
    try { ev = parseEvent(event) } catch (e) {
      return { ok: false, status: 'failed', workId: '0', jobId: '00000000-0000-0000-0000-000000000000', errorCode: e.code ?? 'invalid_event' }
    }
    const { workId, jobId } = ev
    const fail = async (job, code, message) => {
      log({ jobId, workId, stage: job.stage, errorCode: code })
      const failed = makeJob({ ...job, state: 'failed', error: `${code}: ${message ?? ''}`.slice(0, 300) })
      try { await store.saveJob(failed) } catch { /* the result below still reports the failure */ }
      return assertHandlerResult({ ok: false, status: 'failed', workId, jobId, stage: job.stage, errorCode: code })
    }

    let job = makeJob({ jobId, workId })
    try {
      // Refused before any read or write, so nothing is created for an unknown work.
      if (!isPinnedWork(workId)) return assertHandlerResult({ ok: false, status: 'failed', workId, jobId, errorCode: 'not_pinned' })
      if (ev.hop > MAX_HOPS) return await fail(job, 'hop_limit', 'Too many chained invocations')
      const saved = await store.loadJob(workId, jobId)
      if (saved) job = makeJob({ ...saved })
      if (!ev.stage && job.stage === 'done' && job.state === 'succeeded') {
        const r = await deliverables(workId)
        return assertHandlerResult({ ok: true, status: 'succeeded', workId, jobId, stage: 'done', manifestKey: r.manifestKey, keys: r.keys })
      }
      const stage = ev.stage ?? job.stage
      job = makeJob({ ...job, stage, state: 'running', error: null })
      job = (await store.saveJob(job)) ?? job

      const saveProgress = async (done, total) => { job = makeJob({ ...job, partDone: done, partTotal: total }); job = (await store.saveJob(job)) ?? job }
      const shouldYield = () => remaining() < RESERVE_MS[stage]
      // Index writes are best effort, but a failed one is logged and shown as a job warning (the S3 files stay the source of truth).
      const index = async (method, ...args) => {
        if (await store.index(method, ...args)) return true
        log({ jobId, workId, stage, errorCode: 'db_index_failed', method })
        job = makeJob({ ...job, warnings: [...(job.warnings ?? []), `db_index_failed:${method}`] })
        return false
      }
      const outcome = await stages[stage]({ workId, jobId, job, saveProgress, shouldYield, remaining, index })

      if (!outcome.done) {
        await selfInvoke({ workId, jobId, stage, hop: ev.hop + 1 })
        job = makeJob({ ...job, state: 'queued' })
        await store.saveJob(job)
        return assertHandlerResult({ ok: true, status: 'running', workId, jobId, stage, nextStage: stage })
      }
      if (stage === 'manifest') {
        job = makeJob({ ...job, stage: 'done', state: 'succeeded' })
        await store.saveJob(job)
        log({ jobId, workId, stage: 'done', ms: Date.now() - startedAt })
        return assertHandlerResult({ ok: true, status: 'succeeded', workId, jobId, stage: 'done', manifestKey: outcome.result.manifestKey, keys: outcome.result.keys })
      }
      const nextStage = STAGES[STAGES.indexOf(stage) + 1]
      job = makeJob({ ...job, stage: nextStage, state: 'queued' })
      await store.saveJob(job)
      await selfInvoke({ workId, jobId, stage: nextStage, hop: ev.hop + 1 })
      log({ jobId, workId, stage, nextStage, ms: Date.now() - startedAt })
      return assertHandlerResult({ ok: true, status: 'running', workId, jobId, stage, nextStage })
    } catch (e) {
      const key = typeof e?.message === 'string' && /Refusing to (?:write|read) outside/.test(e.message)
      const code = e instanceof StageError ? e.code : key ? 'key_refused' : 'internal'
      return fail(job, code, e instanceof StageError || key ? e.message : 'Unexpected error')
    }
  }
}

/** Lambda entry point (Dockerfile CMD "handler.handler"). Builds the real AWS clients once per container. */
let cached
export async function handler(event, context) {
  cached ??= (await import('./lambda-deps.mjs')).buildDeps(process.env)
  return createHandler(await cached)(event, context)
}
