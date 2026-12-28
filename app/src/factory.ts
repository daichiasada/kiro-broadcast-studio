export type FactoryServerState = 'working' | 'idle' | 'stopped' | 'error'
export type FactoryStatus = 'checking' | 'ok' | 'offline'

/** The answer of GET /api/factory (R17.1). Only counts, timestamps and a fixed text. */
export interface FactoryData {
  state: FactoryServerState
  text: string
  counts: { openPrs: number; kiroIssues: number; runningRuns: number }
  lastActivityAt: number
  fetchedAt: number
  stale: boolean
}

export type FactoryTileState = 'on' | 'warn' | 'off'

/** What the tile and its card show. `state` is only a colour hint: `sub` always says it in words (R16.25). */
export interface FactoryInfo {
  state: FactoryTileState
  sub: string
  text: string
  counts: FactoryData['counts'] | null
  lastActivityAt: number
  checkedAt: number
  stale: boolean
}

const EMPTY = { counts: null, lastActivityAt: 0, checkedAt: 0, stale: false }

/** Maps the polled answer to the tile. Only a real `working` answer ever says Working. */
export function factoryTileOf(status: FactoryStatus, data: FactoryData | null): FactoryInfo {
  if (status === 'checking' && !data) return { ...EMPTY, state: 'off', sub: 'Checking...', text: 'Checking the factory status.' }
  if (!data || status === 'offline') return { ...EMPTY, state: 'off', sub: 'Unavailable', text: 'The factory status could not be read.' }
  const base = { text: data.text, counts: data.counts, lastActivityAt: data.lastActivityAt, checkedAt: data.fetchedAt, stale: data.stale }
  switch (data.state) {
    case 'working':
      return { ...base, state: 'on', sub: 'Working' }
    case 'idle':
      return { ...base, state: 'warn', sub: 'Idle' }
    case 'stopped':
      return { ...base, state: 'off', sub: 'Stopped' }
    default:
      return { ...EMPTY, state: 'off', sub: 'Unavailable', text: 'The factory status could not be read.' }
  }
}

/** "3 hours ago" style text for the last activity. Empty when there is none. */
export function sinceText(at: number, now: number): string {
  if (!at || at > now) return at ? 'just now' : ''
  const min = Math.floor((now - at) / 60_000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min} min ago`
  const h = Math.floor(min / 60)
  if (h < 48) return `${h} hour${h === 1 ? '' : 's'} ago`
  const d = Math.floor(h / 24)
  return `${d} days ago`
}

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0

/** Checks the server answer; anything unexpected is rejected so the tile never shows a guess. */
export function parseFactory(json: unknown): FactoryData | null {
  const j = json as Partial<FactoryData> | null
  if (!j || typeof j !== 'object') return null
  if (j.state !== 'working' && j.state !== 'idle' && j.state !== 'stopped' && j.state !== 'error') return null
  const c = j.counts
  if (!c || !isCount(c.openPrs) || !isCount(c.kiroIssues) || !isCount(c.runningRuns)) return null
  return {
    state: j.state,
    text: typeof j.text === 'string' ? j.text.slice(0, 200) : '',
    counts: { openPrs: c.openPrs, kiroIssues: c.kiroIssues, runningRuns: c.runningRuns },
    lastActivityAt: isCount(j.lastActivityAt) ? j.lastActivityAt : 0,
    fetchedAt: isCount(j.fetchedAt) ? j.fetchedAt : 0,
    stale: j.stale === true,
  }
}
