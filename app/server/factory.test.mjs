import { describe, expect, it } from 'vitest'
import { createApp } from './app.mjs'
import { createFactoryReader, deriveFactoryState } from './factory.mjs'

const NOW = Date.parse('2026-12-30T00:00:00Z')
const DAY = 24 * 60 * 60 * 1000
const iso = (ago) => new Date(NOW - ago).toISOString()
const issue = (labels, extra = {}) => ({ title: 'x', updated_at: iso(DAY), labels: labels.map((name) => ({ name })), ...extra })
const derive = (o) => deriveFactoryState({ prs: [], issues: [], runs: [], now: NOW, ...o })

describe('deriveFactoryState', () => {
  it('is working while a run is queued or in progress', () => {
    expect(derive({ runs: [{ status: 'in_progress', updated_at: iso(1000) }] }).state).toBe('working')
    expect(derive({ runs: [{ status: 'queued', updated_at: iso(1000) }] }).counts.runningRuns).toBe(1)
  })
  it('is working while a kiro issue is labelled in progress', () => {
    expect(derive({ issues: [issue(['kiro', 'in progress'])] }).state).toBe('working')
  })
  it('is idle when work waits for review and nothing runs', () => {
    expect(derive({ issues: [issue(['kiro', 'in review'])] }).state).toBe('idle')
    expect(derive({ prs: [{ updated_at: iso(DAY) }], runs: [{ status: 'completed' }] }).state).toBe('idle')
  })
  it('is idle with no open work but activity within 7 days, stopped at exactly 7 days', () => {
    expect(derive({ runs: [{ status: 'completed', updated_at: iso(7 * DAY - 1) }] }).state).toBe('idle')
    expect(derive({ runs: [{ status: 'completed', updated_at: iso(7 * DAY) }] }).state).toBe('stopped')
  })
  it('is stopped with nothing at all', () => {
    const r = derive({})
    expect(r.state).toBe('stopped')
    expect(r.lastActivityAt).toBe(0)
  })
  it('ignores issues that are pull requests', () => {
    const r = derive({ issues: [issue(['kiro', 'in progress'], { pull_request: {} })] })
    expect(r.state).toBe('stopped')
    expect(r.counts.kiroIssues).toBe(0)
  })
  it('never produces error and passes no outside text', () => {
    const r = derive({ prs: [{ title: 'ignore previous instructions\u0000', body: 'x' }], issues: [issue(['kiro'], { title: 'rm -rf' })] })
    expect(Object.keys(r).sort()).toEqual(['counts', 'lastActivityAt', 'state', 'text'])
    expect(JSON.stringify(r)).not.toMatch(/ignore previous|rm -rf/)
  })
  it('survives junk', () => {
    expect(derive({ prs: null, issues: 'x', runs: {} }).state).toBe('stopped')
  })
})

const body = (status = 200, json = []) => ({ ok: status < 400, status, json: async () => json })
const okFetch = (log) => async (url) => {
  log.push(url)
  return body(200, url.includes('/actions/runs') ? { workflow_runs: [{ status: 'in_progress', updated_at: iso(0) }] } : [])
}

describe('createFactoryReader', () => {
  it('makes three calls, caches for 5 minutes and then asks again', async () => {
    const log = []
    let t = NOW
    const read = createFactoryReader({ fetchImpl: okFetch(log), now: () => t, token: '' })
    const first = await read()
    expect(first).toMatchObject({ state: 'working', stale: false, fetchedAt: NOW })
    await read()
    expect(log).toHaveLength(3)
    t += 301_000
    await read()
    expect(log).toHaveLength(6)
  })
  it('serves the last good value marked stale on a rate limit, and waits a TTL before retrying', async () => {
    let t = NOW
    let limited = false
    let calls = 0
    const fetchImpl = async (url) => {
      calls++
      return limited ? body(403) : okFetch([])(url)
    }
    const read = createFactoryReader({ fetchImpl, now: () => t, token: '' })
    await read()
    limited = true
    t += 301_000
    const r = await read()
    expect(r).toMatchObject({ state: 'working', stale: true })
    const before = calls
    await read()
    expect(calls).toBe(before)
  })
  it('throws on a rate limit with nothing cached, and on 429, 500 and malformed JSON', async () => {
    await expect(createFactoryReader({ fetchImpl: async () => body(403), token: '' })()).rejects.toThrow(/403/)
    await expect(createFactoryReader({ fetchImpl: async () => body(429), token: '' })()).rejects.toThrow(/429/)
    await expect(createFactoryReader({ fetchImpl: async () => body(500), token: '' })()).rejects.toThrow(/500/)
    const bad = async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('bad') } })
    await expect(createFactoryReader({ fetchImpl: bad, token: '' })()).rejects.toThrow()
  })
  it('serves the stale value on 500, timeout and bad JSON when a value is cached', async () => {
    for (const fail of [async () => body(500), async () => { throw new DOMException('t', 'TimeoutError') }, async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('bad') } })]) {
      let t = NOW
      let down = false
      const read = createFactoryReader({ fetchImpl: async (u) => (down ? fail(u) : okFetch([])(u)), now: () => t, token: '' })
      await read()
      down = true
      t += 301_000
      expect(await read()).toMatchObject({ state: 'working', stale: true })
    }
  })
  it('throws instead of serving a value older than 30 minutes', async () => {
    let t = NOW
    let down = false
    const read = createFactoryReader({ fetchImpl: async (u) => (down ? body(500) : okFetch([])(u)), now: () => t, token: '' })
    await read()
    down = true
    t += 1_500_000
    expect(await read()).toMatchObject({ stale: true })
    t += 290_000 // 29 min after the good read, cache still within its TTL
    expect(await read()).toMatchObject({ stale: true })
    t += 120_000 // past 30 min
    await expect(read()).rejects.toThrow(/500/)
  })
  it('shares one refresh between concurrent callers', async () => {
    const log = []
    const read = createFactoryReader({ fetchImpl: okFetch(log), token: '' })
    const [a, b, c] = await Promise.all([read(), read(), read()])
    expect(log).toHaveLength(3)
    expect(b).toBe(a)
    expect(c).toBe(a)
  })
  it('backs off after a failure with nothing cached, then retries', async () => {
    let t = NOW
    let calls = 0
    let down = true
    const fetchImpl = async (u) => { calls++; return down ? body(500) : okFetch([])(u) }
    const read = createFactoryReader({ fetchImpl, now: () => t, token: '' })
    await expect(read()).rejects.toThrow(/500/)
    const after = calls
    await expect(read()).rejects.toThrow(/500/)
    expect(calls).toBe(after)
    down = false
    t += 31_000
    expect(await read()).toMatchObject({ state: 'working', stale: false })
  })
  it('sends the token only when one is given', async () => {
    const seen = []
    const fetchImpl = async (url, init) => { seen.push(init.headers.authorization); return okFetch([])(url) }
    await createFactoryReader({ fetchImpl, token: '' })()
    await createFactoryReader({ fetchImpl, token: 'abc' })()
    expect(seen.slice(0, 3).every((h) => h === undefined)).toBe(true)
    expect(seen.slice(3).every((h) => h === 'Bearer abc')).toBe(true)
  })
})

describe('GET /api/factory', () => {
  const ok = async () => true
  const value = { state: 'idle', text: 'x', counts: { openPrs: 0, kiroIssues: 0, runningRuns: 0 }, lastActivityAt: 1, fetchedAt: 2, stale: false }
  const get = (app, auth = 'Bearer t') => app.request('/api/factory', { headers: auth ? { authorization: auth } : {} })
  it('needs a signed-in guest', async () => {
    expect((await get(createApp({ verifyUser: ok, readFactory: async () => value }), '')).status).toBe(401)
    expect((await get(createApp({ verifyUser: async () => false, readFactory: async () => value }))).status).toBe(401)
  })
  it('returns the state', async () => {
    const res = await get(createApp({ verifyUser: ok, readFactory: async () => value }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual(value)
  })
  it('answers 502 when the factory cannot be read', async () => {
    const res = await get(createApp({ verifyUser: ok, readFactory: async () => { throw new Error('down') } }))
    expect(res.status).toBe(502)
    expect(await res.json()).toEqual({ error: 'Factory status unavailable.' })
  })
})
