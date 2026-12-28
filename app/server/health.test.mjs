import { describe, expect, it } from 'vitest'
import { createApp } from './app.mjs'
import { createHealthReader, decodeHealth, normalizeEvents } from './health.mjs'

const sample = [
  {
    date: '1772369485', arn: 'arn:aws:health:ap-northeast-1::event/EC2/AWS_EC2_OPERATIONAL_ISSUE/X_1',
    region_name: 'Tokyo', status: '3', service: 'ec2-ap-northeast-1', service_name: 'Amazon EC2', summary: 'Operational issue',
    event_log: [
      { summary: 'Investigating', message: 'First note.', status: 1, timestamp: 1 },
      { summary: 'Increased Error Rates', message: 'Latest\u0000 note\nwith   spaces', status: '3', timestamp: 2 },
    ],
  },
  { date: 'x', arn: 'arn:aws:health:::event/GLOBAL/Y', region_name: '', status: '1', service: 'iam', service_name: 'IAM', summary: 'Info' },
  { nope: true },
]

/** The dashboard sends UTF-16 big endian with a byte order mark. */
const utf16be = (obj) => {
  const le = Buffer.from(JSON.stringify(obj), 'utf16le')
  return Buffer.concat([Buffer.from([0xfe, 0xff]), Buffer.from(le).swap16()])
}

describe('decodeHealth', () => {
  it('reads UTF-16 with a BOM, and plain UTF-8', () => {
    expect(decodeHealth(utf16be(sample))).toHaveLength(3)
    expect(decodeHealth(Buffer.from(JSON.stringify(sample)))).toHaveLength(3)
  })
  it('refuses a huge response', () => {
    expect(() => decodeHealth(Buffer.alloc(2_000_001))).toThrow(/too large/)
  })
})

describe('normalizeEvents', () => {
  const ev = normalizeEvents(sample)
  it('keeps only well-formed events and the useful fields', () => {
    expect(ev).toHaveLength(2)
    expect(ev[0]).toMatchObject({ regionCode: 'ap-northeast-1', regionName: 'Tokyo', serviceName: 'Amazon EC2', level: 'disruption', headline: 'Increased Error Rates' })
  })
  it('cleans control characters and whitespace in the message', () => {
    expect(ev[0].message).toBe('Latest note with spaces')
  })
  it('treats a global event as having no Region', () => {
    expect(ev[1].regionCode).toBe('')
    expect(ev[1].level).toBe('info')
    expect(ev[1].startedAt).toBe(0)
  })
  it('caps length and count', () => {
    const many = Array.from({ length: 80 }, (_, i) => ({ arn: `arn:aws:health:us-east-1::event/${i}`, summary: 'x'.repeat(500), event_log: [{ message: 'y'.repeat(2000) }] }))
    const out = normalizeEvents(many)
    expect(out).toHaveLength(50)
    expect(out[0].message.length).toBe(300)
    expect(out[0].summary.length).toBe(80)
  })
  it('returns nothing for junk', () => {
    expect(normalizeEvents(null)).toEqual([])
    expect(normalizeEvents({})).toEqual([])
  })
})

describe('createHealthReader', () => {
  it('caches for 60 s and then asks again', async () => {
    let calls = 0
    let t = 1000
    const fetchImpl = async () => { calls++; return { ok: true, arrayBuffer: async () => utf16be(sample) } }
    const read = createHealthReader({ fetchImpl, now: () => t })
    await read(); await read()
    expect(calls).toBe(1)
    t += 61_000
    await read()
    expect(calls).toBe(2)
  })
  it('fails when the source is down', async () => {
    const read = createHealthReader({ fetchImpl: async () => ({ ok: false, status: 503 }) })
    await expect(read()).rejects.toThrow(/503/)
  })
})

describe('GET /api/health', () => {
  const ok = async () => true
  const get = (app, auth = 'Bearer t') => app.request('/api/health', { headers: auth ? { authorization: auth } : {} })
  it('needs a signed-in guest', async () => {
    expect((await get(createApp({ verifyUser: ok, readHealth: async () => ({ events: [] }) }), '')).status).toBe(401)
    expect((await get(createApp({ verifyUser: async () => false, readHealth: async () => ({ events: [] }) }))).status).toBe(401)
  })
  it('returns the cleaned events', async () => {
    const res = await get(createApp({ verifyUser: ok, readHealth: async () => ({ events: [{ id: 'a' }], fetchedAt: 1 }) }))
    expect(await res.json()).toEqual({ events: [{ id: 'a' }], fetchedAt: 1 })
  })
  it('answers 502 when AWS Health is unreachable', async () => {
    const res = await get(createApp({ verifyUser: ok, readHealth: async () => { throw new Error('down') } }))
    expect(res.status).toBe(502)
  })
})
