import { describe, expect, it } from 'vitest'
import { ALLOWED_WORKS } from '../../generator/src/aozora.mjs'
import { buildManifest } from '../../generator/src/manifest.mjs'
import { createApp } from './app.mjs'
import {
  ALLOWED_WORK_IDS, PRESIGN_TTL_SECONDS, createFolktales, createFolktalesFromEnv, isReadableKey, manifestProblems,
} from './folktales.mjs'
import { PRESIGN_MAX_SECONDS, createStorage } from './storage.mjs'
import sample from '../test/folktale-sample.json' with { type: 'json' }

const sampleManifest = () => structuredClone(sample)

const UUID = '123e4567-e89b-42d3-a456-426614174000'

function harness({ files = {}, t0 = 1_000_000 } = {}) {
  const sent = []
  const presigned = []
  const clock = { t: t0 }
  const svc = createFolktales({
    lambda: { client: { send: async (c) => { sent.push(c.input) } }, functionName: 'fn' },
    store: { getJson: async (k) => files[k] ?? null, presignGet: async (k, ttl) => { presigned.push([k, ttl]); return `https://signed.example/${k}?ttl=${ttl}` } },
    now: () => clock.t,
    newId: () => UUID,
  })
  return { svc, sent, presigned, clock, files }
}
const withManifest = () => ({ 'programs/folktales/628/manifest.json': sampleManifest() })

describe('allow-list and manifest', () => {
  it('matches the generator pinned works', () => {
    expect([...ALLOWED_WORK_IDS].sort()).toEqual(Object.keys(ALLOWED_WORKS).sort())
  })
  it('accepts what the generator builds and what the sample has', () => {
    expect(manifestProblems(sampleManifest())).toEqual([])
    const built = buildManifest({
      work: { workId: '628', title: 'ごん狐', author: '新美 南吉', authorDeathYear: 1943, copyrightField: 'なし', cardUrl: 'https://www.aozora.gr.jp/cards/000121/card628.html' },
      title: 'Gon the Fox', metadata: { genre: 'Folktale', summary: 's', characters: sampleManifest().characters },
      parts: [{ title: 'Part 1', seconds: 700 }],
    })
    expect(manifestProblems(built)).toEqual([])
  })
  it('rejects bad manifests', () => {
    const m = sampleManifest()
    const bad = [
      { ...m, kind: 'video' }, { ...m, youtubeId: 'abcdefghijk' }, { ...m, parts: [] }, { ...m, characters: m.characters.slice(0, 2) },
      { ...m, source: { ...m.source, copyrightField: 'あり' } },
      { ...m, parts: [{ ...m.parts[0], seconds: 2000 }] },
      { ...m, parts: [{ ...m.parts[0], videoKey: 'programs/folktales/628/../999/part-1.mp4' }] },
      { ...m, parts: [{ ...m.parts[0], videoKey: 'https://evil.example/part-1.mp4' }] },
      { ...m, parts: [{ ...m.parts[0], videoKey: 'secrets/x.mp4' }] },
      null,
    ]
    for (const b of bad) expect(manifestProblems(b).length).toBeGreaterThan(0)
  })
  it('allows only fixed folktale keys', () => {
    expect(isReadableKey('programs/folktales/628/part-1.mp4')).toBe(true)
    for (const k of ['programs/folktales/628/work/source.json', 'programs/folktales/../x/manifest.json', 'https://a/programs/folktales/1/manifest.json', 'scripts/cm/a.json', 'programs/folktales/628/part-1.mp4/', 7, null]) {
      expect(isReadableKey(k), String(k)).toBe(false)
    }
  })
})

describe('start', () => {
  it('rejects works that are not pinned', async () => {
    const { svc, sent } = harness()
    for (const id of ['999', '../628', '628/x', '']) expect((await svc.start(id)).code).toBe(404)
    expect(sent).toHaveLength(0)
  })
  it('invokes the Lambda asynchronously with only ids', async () => {
    const { svc, sent } = harness()
    const r = await svc.start('628')
    expect(r).toEqual({ code: 202, body: { status: 'started', workId: '628', jobId: UUID } })
    expect(sent).toHaveLength(1)
    expect(sent[0].InvocationType).toBe('Event')
    expect(sent[0].FunctionName).toBe('fn')
    expect(JSON.parse(Buffer.from(sent[0].Payload).toString())).toEqual({ workId: '628', jobId: UUID })
  })
  it('does not start again when a manifest exists or a fresh job runs', async () => {
    const a = harness({ files: withManifest() })
    expect((await a.svc.start('628')).body.status).toBe('ready')
    expect(a.sent).toHaveLength(0)
    const t0 = 1_000_000
    const b = harness({ t0, files: { 'programs/folktales/628/job.json': { jobId: UUID, state: 'running', stage: 'translate', updatedAt: new Date(t0 - 1000).toISOString() } } })
    expect((await b.svc.start('628')).body).toEqual({ status: 'running', workId: '628', jobId: UUID })
    expect(b.sent).toHaveLength(0)
  })
  it('limits repeated starts', async () => {
    const { svc, sent, clock } = harness()
    expect((await svc.start('628')).code).toBe(202)
    expect((await svc.start('628')).code).toBe(429)
    clock.t += 6 * 60 * 1000
    expect((await svc.start('628')).code).toBe(202)
    expect(sent).toHaveLength(2)
  })
  it('allows a restart when the last job is stale or failed', async () => {
    const t0 = 10_000_000
    const { svc } = harness({ t0, files: { 'programs/folktales/628/job.json': { jobId: UUID, state: 'failed', stage: 'speech', updatedAt: new Date(t0 - 1000).toISOString() } } })
    expect((await svc.start('628')).code).toBe(202)
  })
})

describe('status', () => {
  it('returns none, the job, or the validated manifest', async () => {
    expect((await harness().svc.status('628')).body).toEqual({ status: 'none', workId: '628', job: null })
    const j = { jobId: UUID, state: 'running', stage: 'speech', partDone: 1, partTotal: 2, error: null, updatedAt: 'x', secret: 'no' }
    const r = await harness({ files: { 'programs/folktales/628/job.json': j } }).svc.status('628')
    expect(r.body.status).toBe('running')
    expect(r.body.job).not.toHaveProperty('secret')
    expect((await harness({ files: withManifest() }).svc.status('628')).body.manifest.id).toBe('f-628')
  })
  it('ignores an invalid manifest and unknown works', async () => {
    const files = { 'programs/folktales/628/manifest.json': { id: 'f-628', kind: 'folktale' } }
    expect((await harness({ files }).svc.status('628')).body.status).toBe('none')
    expect((await harness().svc.status('1')).code).toBe(404)
  })
})

describe('media (presigned GET)', () => {
  it('signs a key from the manifest with a short ttl', async () => {
    const { svc, presigned } = harness({ files: withManifest() })
    const r = await svc.media('628', '1', 'video')
    expect(r.code).toBe(200)
    expect(presigned).toEqual([['programs/folktales/628/part-1.mp4', PRESIGN_TTL_SECONDS]])
    expect(PRESIGN_TTL_SECONDS).toBeLessThanOrEqual(PRESIGN_MAX_SECONDS)
    expect((await svc.media('628', '1', 'captions')).code).toBe(200)
  })
  it('rejects anything that is not work, part number and type from the allow-list', async () => {
    const { svc, presigned } = harness({ files: withManifest() })
    expect((await svc.media('999', '1', 'video')).code).toBe(404)
    expect((await svc.media('628', '1', 'job')).code).toBe(400)
    expect((await svc.media('628', '1', '__proto__')).code).toBe(400)
    for (const part of ['0x1', '../1', '1/../../x', 'programs/folktales/628/part-1.mp4', '', undefined, '100']) expect((await svc.media('628', part, 'video')).code, String(part)).toBe(400)
    expect((await svc.media('628', '3', 'video')).code).toBe(404)
    expect((await svc.media('628', '0', 'video')).code).toBe(404)
    expect(presigned).toHaveLength(0)
  })
  it('refuses when the manifest is missing or lists a key outside the prefix', async () => {
    expect((await harness().svc.media('628', '1', 'video')).code).toBe(404)
    const m = sampleManifest()
    m.parts[0].videoKey = 'secrets/other.mp4'
    const { svc, presigned } = harness({ files: { 'programs/folktales/628/manifest.json': m } })
    expect((await svc.media('628', '1', 'video')).code).toBe(404)
    expect(presigned).toHaveLength(0)
  })
})

describe('routes', () => {
  const ok = async () => true
  const req = (app, method, path, auth = 'Bearer t') => app.request(path, { method, headers: auth ? { authorization: auth } : {} })

  it('is off (503) without a configured service, after the session check', async () => {
    const app = createApp({ verifyUser: ok, storage: null, folktales: null })
    expect((await req(app, 'POST', '/api/folktales/628/jobs')).status).toBe(503)
    expect((await req(app, 'GET', '/api/folktales/628/status')).status).toBe(503)
    expect((await req(app, 'GET', '/api/folktales/628/media?part=1&type=video')).status).toBe(503)
    expect((await req(app, 'POST', '/api/folktales/628/jobs', '')).status).toBe(401)
    expect((await req(createApp({ verifyUser: async () => false, folktales: null }), 'GET', '/api/folktales/628/status')).status).toBe(401)
  })
  it('serves start, status and media through the injected service', async () => {
    const { svc, sent } = harness({ files: withManifest() })
    const app = createApp({ verifyUser: ok, storage: null, folktales: svc })
    expect((await (await req(app, 'GET', '/api/folktales/628/status')).json()).status).toBe('ready')
    expect((await (await req(app, 'GET', '/api/folktales/628/media?part=1&type=audio')).json()).url).toContain('part-1.mp3')
    expect((await req(app, 'GET', '/api/folktales/628/media?part=1&key=x')).status).toBe(400)
    expect((await req(app, 'POST', '/api/folktales/1/jobs')).status).toBe(404)
    expect(sent).toHaveLength(0)
  })
  it('returns 502 when the service throws', async () => {
    const app = createApp({ verifyUser: ok, storage: null, folktales: { start: async () => { throw new Error('boom') } } })
    expect((await req(app, 'POST', '/api/folktales/628/jobs')).status).toBe(502)
  })
})

describe('env and storage', () => {
  it('is off without FOLKTALE_LAMBDA_NAME or storage', () => {
    const storage = { getFolktaleJson: async () => null, presignFolktaleGet: async () => 'u' }
    expect(createFolktalesFromEnv({}, storage)).toBeNull()
    expect(createFolktalesFromEnv({ FOLKTALE_LAMBDA_NAME: 'fn' }, null)).toBeNull()
    expect(createFolktalesFromEnv({ FOLKTALE_LAMBDA_NAME: 'fn' }, storage)).not.toBeNull()
  })
  it('storage refuses keys outside the folktale allow-list and long expiries', async () => {
    const client = { send: async () => ({ Body: { transformToString: async () => '{"a":1}' } }) }
    const s = createStorage({ client, bucket: 'b', presign: async (_c, cmd, o) => `u:${cmd.input.Key}:${o.expiresIn}` })
    expect(await s.getFolktaleJson('programs/folktales/628/manifest.json')).toEqual({ a: 1 })
    await expect(s.getFolktaleJson('programs/folktales/628/part-1.mp4')).rejects.toThrow()
    await expect(s.getFolktaleJson('scripts/cm/a.json')).rejects.toThrow()
    expect(await s.presignFolktaleGet('programs/folktales/628/part-1.mp4', 900)).toBe('u:programs/folktales/628/part-1.mp4:900')
    await expect(s.presignFolktaleGet('programs/folktales/628/part-1.mp4', PRESIGN_MAX_SECONDS + 1)).rejects.toThrow()
    await expect(s.presignFolktaleGet('programs/folktales/../x.mp4')).rejects.toThrow()
    await expect(s.presignFolktaleGet('screenshots/pr-1/a.png')).rejects.toThrow()
  })
})
