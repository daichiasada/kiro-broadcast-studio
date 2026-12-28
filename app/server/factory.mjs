// Reads the public GitHub data of this repository to tell whether the software factory is working.
// Only counts, timestamps and a fixed text leave this module: titles and bodies written by others are never passed on.

export const FACTORY_REPO = 'daichiasada/kiro-broadcast-studio'
const API = 'https://api.github.com'
const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const MAX_ITEMS = 100

const TEXT = {
  working: 'The factory is working.',
  idle: 'The factory is idle, waiting for review or the next task.',
  stopped: 'The factory is stopped. No activity for 7 days.',
  error: 'The factory status could not be read.',
}

const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object').slice(0, MAX_ITEMS) : [])
const time = (v) => {
  const t = Date.parse(v)
  return Number.isFinite(t) ? t : 0
}
const labelsOf = (issue) =>
  (Array.isArray(issue.labels) ? issue.labels : []).map((l) => (typeof l === 'string' ? l : l?.name)).filter((n) => typeof n === 'string')

/** Pure: turns the three GitHub lists into a state. `error` is never produced here. */
export function deriveFactoryState({ prs, issues, runs, now }) {
  const openPrs = list(prs)
  const kiroIssues = list(issues).filter((i) => !i.pull_request)
  const allRuns = list(runs)
  const running = allRuns.filter((r) => r.status === 'in_progress' || r.status === 'queued')
  const issueHas = (name) => kiroIssues.some((i) => labelsOf(i).includes(name))

  const stamps = [
    ...openPrs.map((p) => time(p.updated_at)),
    ...kiroIssues.map((i) => time(i.updated_at)),
    ...allRuns.map((r) => time(r.updated_at) || time(r.created_at)),
  ]
  const last = Math.max(0, ...stamps)

  let state
  if (running.length > 0 || issueHas('in progress')) state = 'working'
  else if (openPrs.length > 0 || issueHas('in review') || kiroIssues.length > 0) state = 'idle'
  else if (last > 0 && now - last < WEEK_MS) state = 'idle'
  else state = 'stopped'

  return {
    state,
    text: TEXT[state],
    counts: { openPrs: openPrs.length, kiroIssues: kiroIssues.length, runningRuns: running.length },
    lastActivityAt: last,
  }
}

class RateLimited extends Error {}

/** Fetches with a time limit and caches the answer. On a rate limit it serves the last good value, marked stale. */
export function createFactoryReader({ fetchImpl = fetch, now = Date.now, ttlMs = 300_000, timeoutMs = 5000, failureMs = 30_000, maxStaleMs = 1_800_000, repo = FACTORY_REPO, token = process.env.GITHUB_TOKEN } = {}) {
  let cache = null
  let failure = null
  let failedAt = 0
  const get = async (path) => {
    const headers = { accept: 'application/vnd.github+json', 'user-agent': 'kiro-broadcast-studio' }
    if (token) headers.authorization = `Bearer ${token}`
    const res = await fetchImpl(`${API}/repos/${repo}${path}`, { signal: AbortSignal.timeout(timeoutMs), headers })
    if (res.status === 403 || res.status === 429) throw new RateLimited(`github answered ${res.status}`)
    if (!res.ok) throw new Error(`github answered ${res.status}`)
    return res.json()
  }
  let inflight = null
  const refresh = async () => {
    try {
      const [prs, issues, runs] = await Promise.all([
        get('/pulls?state=open&per_page=100'),
        get('/issues?labels=kiro&state=open&per_page=100'),
        get('/actions/runs?per_page=10'),
      ])
      const t = now()
      const value = { ...deriveFactoryState({ prs, issues, runs: runs?.workflow_runs, now: t }), fetchedAt: t, stale: false }
      cache = { at: t, value }
      failure = null
      return value
    } catch (e) {
      if (cache && now() - cache.value.fetchedAt >= maxStaleMs) cache = null // too old to show: never serve an old reading
      if (cache) {
        cache = { at: now(), value: { ...cache.value, stale: true } } // any failure: serve the last good value and wait a full TTL
        return cache.value
      }
      failedAt = now() // nothing cached: remember the failure briefly so an outage is not hammered
      failure = e
      throw e
    }
  }
  return async function readFactory() {
    if (cache && now() - cache.at < ttlMs && now() - cache.value.fetchedAt < maxStaleMs) return cache.value
    if (!cache && failure && now() - failedAt < failureMs) throw failure
    inflight ??= refresh().finally(() => {
      inflight = null
    })
    return inflight
  }
}
