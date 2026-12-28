import { describe, expect, it } from 'vitest'
import { createApp, parseLines } from './app.mjs'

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
})
