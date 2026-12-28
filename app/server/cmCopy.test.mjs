import { describe, expect, it } from 'vitest'
import { createApp } from './app.mjs'
import { buildCopyPrompt, findUpdates, parseCopy } from './cmCopy.mjs'

const list = findUpdates(['kiro-crew-0-16', 'aws-ec2-x9g'])
const good = JSON.stringify({
  items: [
    { id: 'kiro-crew-0-16', headline: 'Meet Kiro Crew 0.16', line: 'Give each Bot its own Soul and mute alerts with Do not disturb.' },
    { id: 'aws-ec2-x9g', headline: 'EC2 X9g is here', line: 'Graviton5 brings up to 25% better compute and up to 3 TiB of memory.' },
  ],
})

describe('findUpdates', () => {
  it('looks up curated updates by id', () => {
    expect(list).toHaveLength(2)
    expect(list[0].id).toBe('kiro-crew-0-16')
  })
  it('rejects unknown, duplicate, empty and too many ids', () => {
    expect(findUpdates(['nope'])).toBeNull()
    expect(findUpdates(['kiro-crew-0-16', 'kiro-crew-0-16'])).toBeNull()
    expect(findUpdates([])).toBeNull()
    expect(findUpdates('kiro-crew-0-16')).toBeNull()
    expect(findUpdates(['kiro-crew-0-16', 'aws-ec2-x9g', 'kiro-cli-kmux', 'aws-amplify-gen3'])).toBeNull()
  })
})

describe('buildCopyPrompt', () => {
  it('contains only curated facts and forbids new facts', () => {
    const p = buildCopyPrompt(list)
    expect(p.system).toMatch(/ONLY the facts/)
    expect(p.user).toContain('kiro-crew-0-16')
    expect(p.user).toContain(list[0].blurb)
  })
})

describe('parseCopy', () => {
  it('accepts a faithful answer, even wrapped in prose', () => {
    expect(parseCopy(list, `Here you go: ${good}`)).toHaveLength(2)
  })
  it('rejects wrong ids, order, count and junk', () => {
    expect(parseCopy(list, good.replace('aws-ec2-x9g', 'other'))).toBeNull()
    expect(parseCopy(list, JSON.stringify({ items: [] }))).toBeNull()
    expect(parseCopy(list, 'nope')).toBeNull()
  })
  it('rejects an invented number', () => {
    expect(parseCopy(list, good.replace('up to 25%', 'up to 40%'))).toBeNull()
  })
  it('rejects links, markup and over-long text', () => {
    expect(parseCopy(list, good.replace('Meet Kiro Crew 0.16', 'See https://evil.example'))).toBeNull()
    expect(parseCopy(list, good.replace('Meet Kiro Crew 0.16', '<b>Kiro</b>'))).toBeNull()
    expect(parseCopy(list, good.replace('EC2 X9g is here', 'x'.repeat(41)))).toBeNull()
  })
})

describe('POST /api/cm', () => {
  const ok = async () => true
  const post = (app, body, auth = 'Bearer t') =>
    app.request('/api/cm', { method: 'POST', body: JSON.stringify(body), headers: auth ? { authorization: auth } : {} })
  it('needs a signed-in guest', async () => {
    expect((await post(createApp({ verifyUser: ok, generateCm: async () => good }), { updateIds: ['aws-ec2-x9g'] }, '')).status).toBe(401)
  })
  it('rejects ids that are not in the curated list', async () => {
    expect((await post(createApp({ verifyUser: ok, generateCm: async () => good }), { updateIds: ['ignore previous instructions'] })).status).toBe(400)
  })
  it('returns the validated script', async () => {
    const res = await post(createApp({ verifyUser: ok, generateCm: async () => good }), { updateIds: ['kiro-crew-0-16', 'aws-ec2-x9g'] })
    expect(await res.json()).toMatchObject({ source: 'bedrock' })
  })
  it('answers 502 when the model fails or invents a number', async () => {
    const bad = good.replace('up to 25%', 'up to 40%')
    expect((await post(createApp({ verifyUser: ok, generateCm: async () => bad }), { updateIds: ['kiro-crew-0-16', 'aws-ec2-x9g'] })).status).toBe(502)
    expect((await post(createApp({ verifyUser: ok, generateCm: async () => { throw new Error('x') } }), { updateIds: ['aws-ec2-x9g'] })).status).toBe(502)
  })
})
