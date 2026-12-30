import { randomUUID } from 'node:crypto'
import { InvokeCommand, LambdaClient } from '@aws-sdk/client-lambda'

// Server side of the folktale programs (.kiro/specs/folktale-programs/design.md).
// The server starts a job, reads job.json and manifest.json, and hands out short-lived presigned GET URLs.
// It never reads or writes media bytes, and a guest never chooses an S3 key.

export const PREFIX = 'programs/folktales/'
export const WORK_ID_RE = /^[0-9]{1,8}$/
/** Pinned works. Keep in step with ALLOWED_WORKS in generator/src/aozora.mjs (a test compares them). */
export const ALLOWED_WORK_IDS = Object.freeze(['628'])
export const MEDIA_TYPES = Object.freeze({ video: 'videoKey', audio: 'audioKey', captions: 'captionsKey' })
export const PRESIGN_TTL_SECONDS = 3600 // longer than the longest part (960 s), so seeking or re-buffering late in a part still works
export const MAX_PART_SECONDS = 900
export const PART_SECONDS_TOLERANCE = 60
/** A queued or running job younger than this is reported, not started again. */
export const ACTIVE_JOB_MS = 30 * 60 * 1000
export const START_COOLDOWN_MS = 5 * 60 * 1000
export const START_MAX_PER_HOUR = 6
const MANIFEST_CACHE_MS = 60 * 1000

const KEY_RE = /^programs\/folktales\/[0-9]{1,8}\/(?:manifest\.json|job\.json|part-[0-9]{1,2}\.(?:mp4|mp3|vtt))$/
const CARD_RE = /^https:\/\/www\.aozora\.gr\.jp\/cards\/[0-9]{1,8}\/card[0-9]{1,8}\.html$/
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** True only for keys this server may read: folktale prefix, one work, fixed file names, no "..", no URLs. */
export function isReadableKey(key) {
  return typeof key === 'string' && key.length <= 120 && !key.includes('..') && KEY_RE.test(key)
}
export const isAllowedWork = (workId) => typeof workId === 'string' && ALLOWED_WORK_IDS.includes(workId)
export const manifestKey = (workId) => `${PREFIX}${workId}/manifest.json`
export const jobKey = (workId) => `${PREFIX}${workId}/job.json`
const partKey = (workId, n, ext) => `${PREFIX}${workId}/part-${n}.${ext}`

const nonEmpty = (v, max = 2000) => typeof v === 'string' && v.trim() !== '' && v.length <= max

/** Problems of a folktale program entry (manifest). Empty list means valid. Mirrors generator/src/manifest.mjs. */
export function manifestProblems(m) {
  const errors = []
  const e = (msg) => errors.push(msg)
  if (!m || typeof m !== 'object' || Array.isArray(m)) return ['not an object']
  const workId = /^f-([0-9]{1,8})$/.exec(m.id ?? '')?.[1]
  if (!workId) e('id must be f-<work id>')
  if (m.kind !== 'folktale') e('kind must be folktale')
  for (const k of ['title', 'genre', 'summary', 'credits']) if (!nonEmpty(m[k])) e(`${k} is required`)
  if ('youtubeId' in m) e('folktale has no youtubeId')
  const s = m.source
  if (!s || s.name !== 'Aozora Bunko') e('source.name must be Aozora Bunko')
  else {
    if (!CARD_RE.test(s.aozoraCardUrl ?? '')) e('source.aozoraCardUrl must be an Aozora card URL')
    if (!/^https:\/\/www\.aozora\.gr\.jp\//.test(s.url ?? '')) e('source.url must be on www.aozora.gr.jp')
    if (!nonEmpty(s.author, 200)) e('source.author is required')
    if (!Number.isInteger(s.authorDeathYear) || s.authorDeathYear < 1000 || s.authorDeathYear > 3000) e('source.authorDeathYear is required')
    if (s.copyrightField !== 'なし' && s.copyrightField !== 'not-listed') e('source.copyrightField must be なし or not-listed')
  }
  if (!Array.isArray(m.parts) || m.parts.length < 1 || m.parts.length > 99) e('parts needs 1 to 99 entries')
  else m.parts.forEach((p, i) => {
    const n = i + 1
    if (!nonEmpty(p?.title, 80)) e(`parts[${i}].title is required`)
    if (!Number.isFinite(p?.seconds) || p.seconds <= 0 || p.seconds > MAX_PART_SECONDS + PART_SECONDS_TOLERANCE) e(`parts[${i}].seconds out of range`)
    for (const [field, ext] of [['videoKey', 'mp4'], ['audioKey', 'mp3'], ['captionsKey', 'vtt']]) {
      if (!workId || p?.[field] !== partKey(workId, n, ext)) e(`parts[${i}].${field} must be the S3 key for part ${n}`)
      else if (!isReadableKey(p[field])) e(`parts[${i}].${field} is not a folktale key`)
    }
  })
  if (!Array.isArray(m.characters) || m.characters.length < 3) e('characters needs at least 3 entries')
  else m.characters.forEach((c, i) => { if (!nonEmpty(c?.name, 100) || !nonEmpty(c?.description, 400)) e(`characters[${i}] needs name and description`) })
  return errors
}

/** The manifest, or null when it is invalid. */
export const validManifest = (m) => (manifestProblems(m).length === 0 ? m : null)

/**
 * Folktale service with injected pieces so tests never touch AWS.
 * lambda: { client, functionName }. store: { getJson(key) -> object|null, presignGet(key, expiresIn) -> url }.
 */
export function createFolktales({ lambda, store, now = Date.now, newId = randomUUID }) {
  if (!lambda?.client || !lambda.functionName || !store) throw new Error('lambda and store are required')
  const lastStart = new Map()
  let starts = []
  const cache = new Map()

  async function readManifest(workId) {
    const hit = cache.get(workId)
    if (hit && now() - hit.at < MANIFEST_CACHE_MS) return hit.manifest
    const raw = await store.getJson(manifestKey(workId))
    const manifest = raw && manifestProblems(raw).length === 0 && raw.id === `f-${workId}` ? raw : null
    cache.set(workId, { at: now(), manifest })
    return manifest
  }

  async function readJob(workId) {
    const j = await store.getJson(jobKey(workId))
    if (!j || typeof j !== 'object' || !UUID_RE.test(j.jobId ?? '')) return null
    return {
      jobId: j.jobId, stage: String(j.stage ?? '').slice(0, 20), state: String(j.state ?? '').slice(0, 20),
      partDone: Number.isInteger(j.partDone) ? j.partDone : 0, partTotal: Number.isInteger(j.partTotal) ? j.partTotal : null,
      error: j.error ? String(j.error).slice(0, 120) : null, updatedAt: typeof j.updatedAt === 'string' ? j.updatedAt.slice(0, 40) : null,
    }
  }

  return {
    /** Returns { code, body }. Starts at most one job per work in flight, and a few per hour overall. */
    async start(workId) {
      if (!isAllowedWork(workId)) return { code: 404, body: { error: 'Unknown work.' } }
      if (await readManifest(workId)) return { code: 200, body: { status: 'ready', workId } }
      const job = await readJob(workId)
      const t = now()
      if (job && (job.state === 'queued' || job.state === 'running') && job.updatedAt && t - Date.parse(job.updatedAt) < ACTIVE_JOB_MS) {
        return { code: 200, body: { status: 'running', workId, jobId: job.jobId } }
      }
      starts = starts.filter((x) => t - x < 3600 * 1000)
      if (t - (lastStart.get(workId) ?? -Infinity) < START_COOLDOWN_MS || starts.length >= START_MAX_PER_HOUR) {
        return { code: 429, body: { error: 'Try again later.' } }
      }
      const jobId = newId()
      await lambda.client.send(new InvokeCommand({
        FunctionName: lambda.functionName, InvocationType: 'Event', Payload: Buffer.from(JSON.stringify({ workId, jobId })),
      }))
      lastStart.set(workId, t)
      starts.push(t)
      return { code: 202, body: { status: 'started', workId, jobId } }
    },

    async status(workId) {
      if (!isAllowedWork(workId)) return { code: 404, body: { error: 'Unknown work.' } }
      const manifest = await readManifest(workId)
      if (manifest) return { code: 200, body: { status: 'ready', workId, manifest } }
      const job = await readJob(workId)
      return { code: 200, body: { status: job ? job.state : 'none', workId, job } }
    },

    /** The key comes from the validated manifest (work, part number, type). Nothing the guest sends becomes a key. */
    async media(workId, partParam, typeParam) {
      if (!isAllowedWork(workId)) return { code: 404, body: { error: 'Unknown work.' } }
      if (!Object.hasOwn(MEDIA_TYPES, typeParam)) return { code: 400, body: { error: 'Unknown media type.' } }
      if (typeof partParam !== 'string' || !/^[0-9]{1,2}$/.test(partParam)) return { code: 400, body: { error: 'Unknown part.' } }
      const manifest = await readManifest(workId)
      const part = manifest?.parts[Number(partParam) - 1]
      const key = part?.[MEDIA_TYPES[typeParam]]
      if (!isReadableKey(key) || !key.startsWith(`${PREFIX}${workId}/`)) return { code: 404, body: { error: 'Not available.' } }
      const url = await store.presignGet(key, PRESIGN_TTL_SECONDS)
      return { code: 200, body: { url, expiresIn: PRESIGN_TTL_SECONDS } }
    },
  }
}

/** Null (feature off) unless FOLKTALE_LAMBDA_NAME is set and storage exists. */
export function createFolktalesFromEnv(env, storage) {
  const functionName = env?.FOLKTALE_LAMBDA_NAME
  if (!functionName || !storage?.getFolktaleJson || !storage.presignFolktaleGet) return null
  const region = env.FOLKTALE_LAMBDA_REGION || env.S3_REGION || env.AWS_REGION || 'ap-northeast-1'
  return createFolktales({
    lambda: { client: new LambdaClient({ region }), functionName },
    store: { getJson: (k) => storage.getFolktaleJson(k), presignGet: (k, ttl) => storage.presignFolktaleGet(k, ttl) },
  })
}
