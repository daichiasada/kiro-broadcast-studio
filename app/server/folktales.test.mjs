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
    for (const k of ['work/source', 'work/chunks', 'work/metadata', 'work/translation', 'work/parts']) expect(isReadableKey(`programs/folktales/628/${k}.json`), k).toBe(true)
    for (const k of ['art/gon.svg', 'art/village-folk.png']) expect(isReadableKey(`programs/folktales/628/${k}`), k).toBe(true)
    for (const k of ['programs/folktales/628/work/translation-0.json', 'programs/folktales/628/work/audio-1.mp3', 'programs/folktales/628/work/render-1.json', 'programs/folktales/628/art/../x.svg', 'programs/folktales/628/art/Gon.svg', 'programs/folktales/628/art/https://x.svg', 'programs/folktales/../x/manifest.json', 'https://a/programs/folktales/1/manifest.json', 'scripts/cm/a.json', 'programs/folktales/628/part-1.mp4/', 7, null]) {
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

const P = 'programs/folktales/628/'
const slugs = ['gon', 'hyoju', 'village-folk']
const reviewFiles = ({ complete = true, translation = true } = {}) => {
  const files = {
    [`${P}job.json`]: { jobId: UUID, state: 'running', stage: 'translate', partDone: 0, partTotal: null, error: null, updatedAt: '2026-01-01T00:00:00Z' },
    [`${P}work/source.json`]: { workId: '628', title: 'ごん狐', author: '新美 南吉', authorDeathYear: 1943, copyrightField: 'なし', cardUrl: 'https://www.aozora.gr.jp/cards/000121/card628.html', text: 'SECRET FULL TEXT' },
    [`${P}work/chunks.json`]: { chunks: [{ ord: 0, para: 0, text: 'ある秋のことでした。' }, { ord: 1, para: 0, text: 'ごんは穴の中にいました。' }, { ord: 2, para: 1, text: '兵十が来ました。' }] },
    [`${P}work/metadata.json`]: {
      genre: 'Folktale', summary: 'A fox.', artKeys: slugs.map((x) => `${P}art/${x}.svg`),
      characters: sampleManifest().characters.map((c, i) => ({ ...c, slug: slugs[i], svg: '<svg>BIG</svg>' })),
    },
  }
  if (translation) files[`${P}work/translation.json`] = { items: [{ ord: 0, ja: 'a', en: 'One autumn.' }, { ord: 1, ja: 'b', en: '   ' }] }
  if (complete) {
    files[`${P}manifest.json`] = sampleManifest()
    files[`${P}work/parts.json`] = { parts: [{ n: 1, title: 'Part 1', seconds: 750, plan: { big: 1 } }] }
  }
  return files
}
const hasUrl = (o) => /https?:\/\/signed|X-Amz/.test(JSON.stringify(o))

describe('review', () => {
  it('returns an empty state when nothing exists', async () => {
    const r = await harness().svc.review('628')
    expect(r.code).toBe(200)
    expect(r.body).toMatchObject({ status: 'none', workId: '628', job: null, work: null, chunks: [], characters: [], parts: [], keys: [], manifest: null })
    expect(r.body.coverage.total).toBe(0)
    expect(Object.values(r.body.artifacts).every((v) => v === false)).toBe(true)
  })
  it('reports a running job with partial artifacts and no translation', async () => {
    const { svc } = harness({ files: reviewFiles({ complete: false, translation: false }) })
    const { body } = await svc.review('628')
    expect(body.status).toBe('running')
    expect(body.artifacts).toMatchObject({ job: true, source: true, chunks: true, metadata: true, translation: false, manifest: false })
    expect(body.work).toMatchObject({ title: 'ごん狐', author: '新美 南吉', authorDeathYear: 1943, copyrightField: 'なし', genre: 'Folktale' })
    expect(body.chunks.map((c) => c.status)).toEqual(['missing', 'missing', 'missing'])
    expect(body.characters.map((c) => [c.slug, c.hasArt])).toEqual(slugs.map((x) => [x, true]))
    expect(body.parts).toEqual([])
    expect(JSON.stringify(body)).not.toContain('SECRET FULL TEXT')
    expect(JSON.stringify(body)).not.toContain('BIG')
  })
  it('counts missing and empty translations', async () => {
    const { body } = await harness({ files: reviewFiles({ complete: false }) }).svc.review('628')
    expect(body.chunks.map((c) => [c.status, c.en])).toEqual([['translated', 'One autumn.'], ['empty', '   '], ['missing', null]])
    expect(body.coverage).toMatchObject({ total: 3, translated: 1, missing: 1, empty: 1 })
    expect(body.coverage.jaChars).toBe(10 + 12 + 8)
  })
  it('shows a complete tale from the manifest and flags a part over 900 s', async () => {
    const files = reviewFiles()
    files[`${P}manifest.json`].parts[0].seconds = 930
    const { body } = await harness({ files }).svc.review('628')
    expect(body.status).toBe('ready')
    expect(body.manifest.id).toBe('f-628')
    expect(body.work).toMatchObject({ title: 'Gon the Fox', author: 'Niimi Nankichi' })
    expect(body.parts.map((p) => [p.n, p.seconds, p.overLimit, p.hasVideo, p.hasAudio, p.hasCaptions])).toEqual([[1, 930, true, true, true, true], [2, 600, false, true, true, true]])
    expect(body.keys).toContain(`${P}part-2.mp4`)
  })
  it('never exposes a URL or a key outside the work prefix', async () => {
    const { body } = await harness({ files: reviewFiles() }).svc.review('628')
    expect(hasUrl(body)).toBe(false)
    expect(body.keys.length).toBeGreaterThan(5)
    for (const k of body.keys) expect(k.startsWith(P) && isReadableKey(k), k).toBe(true)
  })
  it('ignores listed characters with unsafe slugs and unknown works', async () => {
    const files = reviewFiles()
    files[`${P}work/metadata.json`].characters.push({ name: 'x', description: 'y', slug: '../../secrets', svg: '' })
    const { body } = await harness({ files }).svc.review('628')
    expect(body.characters).toHaveLength(3)
    expect((await harness().svc.review('999')).code).toBe(404)
    expect((await harness().svc.review('../628')).code).toBe(404)
  })
})

describe('media art', () => {
  it('signs only a slug listed in metadata, with a server-built key', async () => {
    const { svc, presigned } = harness({ files: reviewFiles() })
    expect((await svc.media('628', undefined, 'art', 'gon')).code).toBe(200)
    expect(presigned).toEqual([[`${P}art/gon.svg`, PRESIGN_TTL_SECONDS]])
  })
  it('refuses unlisted, malformed or missing names', async () => {
    const { svc, presigned } = harness({ files: reviewFiles() })
    expect((await svc.media('628', undefined, 'art', 'other')).code).toBe(404)
    for (const n of ['../manifest', 'a/b', 'Gon', 'gon.svg', `${P}art/gon.svg`, 'https://x.example/a', '', undefined, 'x'.repeat(41)]) {
      expect((await svc.media('628', undefined, 'art', n)).code, String(n)).toBe(400)
    }
    expect((await harness().svc.media('628', undefined, 'art', 'gon')).code).toBe(404)
    expect((await svc.media('999', undefined, 'art', 'gon')).code).toBe(404)
    expect(presigned).toHaveLength(0)
  })
  it('does not sign a listed slug whose art key was not written', async () => {
    const files = reviewFiles()
    files[`${P}work/metadata.json`].artKeys = []
    expect((await harness({ files }).svc.media('628', undefined, 'art', 'gon')).code).toBe(404)
  })
  it('keeps video and audio manifest driven', async () => {
    const { svc, presigned } = harness({ files: reviewFiles() })
    expect((await svc.media('628', '2', 'audio', 'gon')).code).toBe(200)
    expect(presigned).toEqual([[`${P}part-2.mp3`, PRESIGN_TTL_SECONDS]])
  })
})

describe('review routes', () => {
  const ok = async () => true
  const req = (app, path, auth = 'Bearer t') => app.request(path, { headers: auth ? { authorization: auth } : {} })
  it('requires sign-in and respects the feature switch', async () => {
    expect((await req(createApp({ verifyUser: ok, folktales: null }), '/api/folktales/628/review')).status).toBe(503)
    expect((await req(createApp({ verifyUser: ok, folktales: null }), '/api/folktales/628/review', '')).status).toBe(401)
    expect((await req(createApp({ verifyUser: async () => false, folktales: null }), '/api/folktales/628/review')).status).toBe(401)
  })
  it('serves review and art media through the injected service', async () => {
    const app = createApp({ verifyUser: ok, storage: null, folktales: harness({ files: reviewFiles() }).svc })
    const r = await req(app, '/api/folktales/628/review')
    expect(r.status).toBe(200)
    expect((await r.json()).status).toBe('ready')
    expect((await (await req(app, '/api/folktales/628/media?type=art&name=hyoju')).json()).url).toContain('art/hyoju.svg')
    expect((await req(app, '/api/folktales/628/media?type=art&name=..%2Fx')).status).toBe(400)
    expect((await req(app, '/api/folktales/1/review')).status).toBe(404)
  })
  it('returns 502 when the store throws', async () => {
    const svc = createFolktales({ lambda: { client: { send: async () => {} }, functionName: 'fn' }, store: { getJson: async () => { throw new Error('boom') }, presignGet: async () => 'u' } })
    expect((await req(createApp({ verifyUser: ok, folktales: svc }), '/api/folktales/628/review')).status).toBe(502)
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
    expect(await s.getFolktaleJson('programs/folktales/628/work/metadata.json')).toEqual({ a: 1 })
    for (const k of ['part-1.mp4', 'work/translation-0.json', 'work/audio-1.json', 'work/render-1.json', 'art/gon.svg', 'work/../manifest.json']) {
      await expect(s.getFolktaleJson(`programs/folktales/628/${k}`), k).rejects.toThrow()
    }
    expect(await s.presignFolktaleGet('programs/folktales/628/art/gon.svg', 900)).toBe('u:programs/folktales/628/art/gon.svg:900')
    await expect(s.presignFolktaleGet('programs/folktales/628/work/audio-1.mp3')).rejects.toThrow()
    await expect(s.presignFolktaleGet('programs/folktales/628/art/../x.svg')).rejects.toThrow()
    await expect(s.getFolktaleJson('scripts/cm/a.json')).rejects.toThrow()
    expect(await s.presignFolktaleGet('programs/folktales/628/part-1.mp4', 900)).toBe('u:programs/folktales/628/part-1.mp4:900')
    await expect(s.presignFolktaleGet('programs/folktales/628/part-1.mp4', PRESIGN_MAX_SECONDS + 1)).rejects.toThrow()
    await expect(s.presignFolktaleGet('programs/folktales/../x.mp4')).rejects.toThrow()
    await expect(s.presignFolktaleGet('screenshots/pr-1/a.png')).rejects.toThrow()
  })
})
