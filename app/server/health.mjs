// Reads the public AWS Health Dashboard "current events" (no account needed).
// The text comes from outside: it is cleaned here and must never be put into a model prompt.

export const HEALTH_URL = 'https://health.aws.amazon.com/public/currentevents'
const MAX_BYTES = 2_000_000
const MAX_EVENTS = 50
const REGION_RE = /^[a-z]{2}(-[a-z]+)+-\d$/

/** Decodes the response. The dashboard sends UTF-16 with a byte order mark. */
export function decodeHealth(input) {
  const b = Buffer.from(input)
  if (b.length > MAX_BYTES) throw new Error('health response too large')
  let text
  if (b[0] === 0xfe && b[1] === 0xff) text = Buffer.from(b.subarray(2)).swap16().toString('utf16le') // UTF-16 BE
  else if (b[0] === 0xff && b[1] === 0xfe) text = b.subarray(2).toString('utf16le') // UTF-16 LE
  else text = b.toString('utf8')
  return JSON.parse(text)
}

const clean = (v, max) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)

/** Rough levels for colour only: 3 = disruption, 2 = degradation, anything else = information. */
const levelOf = (status) => {
  const n = Number(status)
  return n >= 3 ? 'disruption' : n === 2 ? 'degradation' : 'info'
}

export function normalizeEvents(list) {
  if (!Array.isArray(list)) return []
  const out = []
  for (const e of list.slice(0, MAX_EVENTS)) {
    if (!e || typeof e !== 'object' || typeof e.arn !== 'string') continue
    const arnRegion = e.arn.split(':')[3] ?? ''
    const last = Array.isArray(e.event_log) ? e.event_log[e.event_log.length - 1] : null
    const started = Number(e.date) * 1000
    out.push({
      id: clean(e.arn, 200),
      regionCode: REGION_RE.test(arnRegion) ? arnRegion : '',
      regionName: clean(e.region_name, 40),
      service: clean(e.service, 60),
      serviceName: clean(e.service_name, 60),
      summary: clean(e.summary, 80),
      headline: clean(last?.summary ?? e.summary, 80),
      message: clean(last?.message, 300),
      level: levelOf(e.status),
      startedAt: Number.isFinite(started) && started > 0 ? started : 0,
    })
  }
  return out
}

/** Fetches with a time limit, and caches the answer so we never hammer the source. */
export function createHealthReader({ fetchImpl = fetch, now = Date.now, ttlMs = 60_000, timeoutMs = 5000 } = {}) {
  let cache = null
  return async function readHealth() {
    if (cache && now() - cache.at < ttlMs) return cache.value
    const res = await fetchImpl(HEALTH_URL, { signal: AbortSignal.timeout(timeoutMs), headers: { accept: 'application/json' } })
    if (!res.ok) throw new Error(`health source answered ${res.status}`)
    const buf = new Uint8Array(await res.arrayBuffer())
    const value = { events: normalizeEvents(decodeHealth(buf)), fetchedAt: now() }
    cache = { at: now(), value }
    return value
  }
}
