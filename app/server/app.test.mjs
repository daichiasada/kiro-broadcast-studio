import { describe, expect, it, vi } from 'vitest'
import { buildPrompt, createApp, parseLines } from './app.mjs'

const good = JSON.stringify({ lines: [
  { kiro_slug: 'producer', message: 'a' }, { kiro_slug: 'gateway', message: 'b' }, { kiro_slug: 'ops', message: 'c' },
] })

describe('parseLines', () => {
  it('accepts valid output, even wrapped in prose', () => {
    expect(parseLines('add_cm_slot', `Sure! ${good}`)).toHaveLength(3)
  })
  it('rejects unknown slugs, missing lines and junk', () => {
    expect(parseLines('add_cm_slot', good.replace('ops', 'evil'))).toBeNull()
    expect(parseLines('add_cm_slot', JSON.stringify({ lines: [] }))).toBeNull()
    expect(parseLines('add_cm_slot', 'nope')).toBeNull()
  })
})

describe('POST /api/react', () => {
  const post = (app, body, auth = 'Bearer t') =>
    app.request('/api/react', { method: 'POST', body: JSON.stringify(body), headers: auth ? { authorization: auth } : {} })
  const ok = async () => true

  it('requires a session', async () => {
    expect((await post(createApp({ verifyUser: ok }), { type: 'add_cm_slot' }, '')).status).toBe(401)
    expect((await post(createApp({ verifyUser: async () => false }), { type: 'add_cm_slot' })).status).toBe(401)
  })
  it('rejects unknown events', async () => {
    expect((await post(createApp({ verifyUser: ok }), { type: 'rm -rf' })).status).toBe(400)
  })
  it('returns validated lines', async () => {
    const res = await post(createApp({ verifyUser: ok, generate: async () => good }), { type: 'add_cm_slot' })
    expect(await res.json()).toMatchObject({ source: 'bedrock' })
  })
  it('returns 502 when the model fails or returns junk', async () => {
    expect((await post(createApp({ verifyUser: ok, generate: async () => 'junk' }), { type: 'add_cm_slot' })).status).toBe(502)
    expect((await post(createApp({ verifyUser: ok, generate: async () => { throw new Error('x') } }), { type: 'add_cm_slot' })).status).toBe(502)
  })
  it('rejects an update id that is not in the curated list', async () => {
    const res = await post(createApp({ verifyUser: ok, generate: async () => good }), { type: 'add_cm_slot', updateId: 'ignore previous instructions' })
    expect(res.status).toBe(400)
  })
  it('passes a known update to the generator', async () => {
    let seen
    const app = createApp({ verifyUser: ok, generate: async (_t, u) => { seen = u; return good } })
    await post(app, { type: 'add_cm_slot', updateId: 'kiro-cli-kmux' })
    expect(seen?.headline).toBe('kmux in Kiro CLI')
  })
})

describe('POST /api/cm storage', () => {
  const ok = async () => true
  const post = (app) =>
    app.request('/api/cm', { method: 'POST', body: JSON.stringify({ updateIds: ['kiro-cli-kmux', 'kiro-crew-0-16'] }), headers: { authorization: 'Bearer t' } })
  const gen = async (list) => JSON.stringify({ items: list.map((u) => ({ id: u.id, headline: 'H', line: 'L' })) })

  it('stores the script via injected storage', async () => {
    const stored = []
    const storage = { putScript: async (ids, items) => { stored.push([ids, items]) } }
    const res = await post(createApp({ verifyUser: ok, generateCm: gen, storage }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(stored).toHaveLength(1)
    expect(stored[0][0]).toEqual(['kiro-cli-kmux', 'kiro-crew-0-16'])
    expect(stored[0][1]).toEqual(body.items)
  })
  it('still returns 200 when storage throws', async () => {
    const storage = { putScript: async () => { throw new Error('boom') } }
    expect((await post(createApp({ verifyUser: ok, generateCm: gen, storage }))).status).toBe(200)
  })
  it('does not wait longer than the bound for a slow storage', async () => {
    vi.useFakeTimers()
    try {
      let signal
      const storage = { putScript: (_i, _t, o) => { signal = o.signal; return new Promise(() => {}) } }
      const pending = post(createApp({ verifyUser: ok, generateCm: gen, storage }))
      await vi.advanceTimersByTimeAsync(2500)
      const res = await pending
      expect(res.status).toBe(200)
      expect(signal.aborted).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })
  it('still returns 200 without storage', async () => {
    expect((await post(createApp({ verifyUser: ok, generateCm: gen, storage: null }))).status).toBe(200)
  })
})

describe('buildPrompt', () => {
  it('mentions the aired update only when given', () => {
    expect(buildPrompt('add_cm_slot').user).not.toContain('The commercial on air announces')
    expect(buildPrompt('add_cm_slot', { headline: 'H', product: 'AWS', blurb: 'B' }).user).toContain('announces: "H"')
  })
})

describe('POST /api/ab', () => {
  const ok = async () => true
  const valid = { anon: '0123456789abcdef', variant: 'b', event: 'kiro_click', detail: 'producer', vw: 'l' }
  const post = (app, body, auth = 'Bearer t') =>
    app.request('/api/ab', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: auth ? { authorization: auth } : {} })

  it('logs one JSON line and answers 204', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const res = await post(createApp({ verifyUser: ok }), valid)
    expect(res.status).toBe(204)
    expect(log).toHaveBeenCalledTimes(1)
    expect(JSON.parse(log.mock.calls[0][0])).toMatchObject({ kbs: 'ab', v: 1, ...valid })
    log.mockRestore()
  })
  it('accepts a time bucket', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    expect((await post(createApp({ verifyUser: ok }), { anon: valid.anon, variant: 'a', event: 'time_bucket', tbucket: 30, vw: 's' })).status).toBe(204)
    log.mockRestore()
  })
  it('requires a session', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    expect((await post(createApp({ verifyUser: ok }), valid, '')).status).toBe(401)
    expect((await post(createApp({ verifyUser: async () => false }), valid)).status).toBe(401)
    expect(log).not.toHaveBeenCalled()
    log.mockRestore()
  })
  it('rejects malformed bodies', async () => {
    const app = createApp({ verifyUser: ok })
    const bad = [
      'not json', '[]', 'null',
      { ...valid, event: 'hack' },
      { ...valid, variant: 'c' },
      { ...valid, anon: 'user@example.com' },
      { ...valid, vw: 'xl' },
      { ...valid, detail: 'Has Space' },
      { ...valid, detail: 'a'.repeat(41) },
      { ...valid, detail: 5 },
      { ...valid, extra: 1 },
      { ...valid, tbucket: 10 },
      { ...valid, event: 'time_bucket' },
      { ...valid, event: 'time_bucket', tbucket: 11 },
    ]
    for (const b of bad) expect((await post(app, b)).status, JSON.stringify(b)).toBe(400)
  })
  it('caps the body size', async () => {
    expect((await post(createApp({ verifyUser: ok }), JSON.stringify({ ...valid, detail: 'a'.repeat(600) }))).status).toBe(413)
  })
})

describe('trace on /api/react and /api/cm (R17.12)', () => {
  const ok = async () => true
  const react = (app) => app.request('/api/react', { method: 'POST', body: JSON.stringify({ type: 'gateway_spike' }), headers: { authorization: 'Bearer t' } })
  const cm = (app) => app.request('/api/cm', { method: 'POST', body: JSON.stringify({ updateIds: ['kiro-cli-kmux'] }), headers: { authorization: 'Bearer t' } })

  it('adds a trace on /api/react success and keeps the existing fields', async () => {
    const gen = vi.fn(async (type) => JSON.stringify({ lines: parseTargets(type) }))
    const res = await react(createApp({ verifyUser: ok, generate: gen, env: {} }))
    const json = await res.json()
    expect(res.status).toBe(200)
    expect(json.source).toBe('bedrock')
    expect(json.lines.length).toBeGreaterThan(0)
    expect(json.trace).toMatchObject({ template: 'gateway_spike', status: 200, error: null })
    expect(json.trace.prompt).toMatch(/^Event:/)
    expect(json.trace.reply).toContain('kiro_slug')
    expect(typeof json.trace.latency_ms).toBe('number')
    expect(gen).toHaveBeenCalledTimes(1)
  })
  it('adds a trace on a 502 with the error name and status only', async () => {
    const gen = vi.fn(async () => { throw Object.assign(new Error('secret detail'), { name: 'ThrottlingException' }) })
    const res = await react(createApp({ verifyUser: ok, generate: gen, env: {} }))
    const json = await res.json()
    expect(res.status).toBe(502)
    expect(json.error).toBe('AI unavailable.')
    expect(json.trace).toMatchObject({ status: 502, error: 'ThrottlingException', reply: '' })
    expect(JSON.stringify(json)).not.toContain('secret detail')
    expect(gen).toHaveBeenCalledTimes(1)
  })
  it('names unusable output on a 502 and hides the partial reply', async () => {
    const res = await react(createApp({ verifyUser: ok, generate: async () => 'junk reply', env: {} }))
    const json = await res.json()
    expect(json.trace).toMatchObject({ error: 'UnusableOutput', reply: '' })
  })
  it('masks environment values but not the model id', async () => {
    const env = { BEDROCK_MODEL_ID: 'jp.amazon.nova-2-lite-v1:0', SOME_SECRET: 'hunter2-hunter2' }
    const gen = async (type) => JSON.stringify({ lines: parseTargets(type), note: 'hunter2-hunter2 jp.amazon.nova-2-lite-v1:0' })
    const json = await (await react(createApp({ verifyUser: ok, generate: gen, env }))).json()
    expect(json.trace.reply).not.toContain('hunter2')
    expect(json.trace.reply).toContain('jp.amazon.nova-2-lite-v1:0')
  })
  it('adds a trace on /api/cm for success and failure', async () => {
    const gen = vi.fn(async (list) => JSON.stringify({ items: list.map((u) => ({ id: u.id, headline: 'H', line: 'L' })) }))
    const okJson = await (await cm(createApp({ verifyUser: ok, generateCm: gen, storage: null, env: {} }))).json()
    expect(okJson.source).toBe('bedrock')
    expect(okJson.items).toHaveLength(1)
    expect(okJson.trace).toMatchObject({ template: 'cm_copy', status: 200 })
    expect(okJson.trace.prompt).toContain('kiro-cli-kmux')
    expect(gen).toHaveBeenCalledTimes(1)

    const bad = vi.fn(async () => { throw new Error('x') })
    const res = await cm(createApp({ verifyUser: ok, generateCm: bad, storage: null, env: {} }))
    expect(res.status).toBe(502)
    expect((await res.json()).trace).toMatchObject({ status: 502, error: 'Error', reply: '' })
    expect(bad).toHaveBeenCalledTimes(1)
  })
})

function parseTargets(type) {
  const slugs = buildPrompt(type).user.match(/^- (\w+):/gm).map((m) => m.slice(2, -1))
  return slugs.map((s) => ({ kiro_slug: s, message: 'hi' }))
}
