// View model and fetch helpers for the owner review page (R11). Pure functions, so they are unit-testable without a DOM.

export const STAGES = ['fetch', 'chunk', 'metadata', 'translate', 'speech', 'parts', 'render', 'manifest'] as const
export const DEFAULT_WORK = '628'
export const MAX_PART_SECONDS = 900

export interface ReviewJob { jobId: string; stage: string; state: string; partDone: number; partTotal: number | null; error: string | null; updatedAt: string | null }
export interface ReviewWork { title: string; author: string; authorDeathYear: number | null; copyrightField: string; genre: string; summary: string; cardUrl: string | null }
export interface ReviewChunk { ord: number; ja: string; en: string | null; status: 'translated' | 'missing' | 'empty' }
export interface ReviewCoverage { total: number; translated: number; missing: number; empty: number; jaChars: number; enChars: number; truncated: boolean }
export interface ReviewCharacter { name: string; description: string; slug: string; hasArt: boolean }
export interface ReviewPart { n: number; title: string; seconds: number | null; overLimit: boolean; hasVideo: boolean; hasAudio: boolean; hasCaptions: boolean }
export interface Review {
  status: string
  workId: string
  job: ReviewJob | null
  artifacts: Record<string, boolean>
  work: ReviewWork | null
  chunks: ReviewChunk[]
  coverage: ReviewCoverage
  characters: ReviewCharacter[]
  parts: ReviewPart[]
  keys: string[]
  manifest: unknown
}

export type ReviewState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'off' }
  | { status: 'signed-out' }
  | { status: 'ready'; review: Review }

/** Only digits are accepted, so a query string cannot reach the route path with anything else. */
export function workFromSearch(search: string): string {
  const w = new URLSearchParams(search).get('work')
  return w && /^[0-9]{1,8}$/.test(w) ? w : DEFAULT_WORK
}

export const isReviewView = (search: string) => new URLSearchParams(search).get('view') === 'folktale-review'

/** Only https URLs are used as a media source. */
export const httpsUrl = (u: unknown): string | null => (typeof u === 'string' && u.startsWith('https://') ? u : null)

/** Only the Aozora Bunko site is rendered as a link. */
export const aozoraUrl = (u: unknown): string | null => (typeof u === 'string' && /^https:\/\/www\.aozora\.gr\.jp\//.test(u) ? u : null)

export function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return 'unknown'
  const s = Math.round(seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export interface StageRow { stage: string; state: 'done' | 'current' | 'pending' | 'failed' }

/** One row per generator stage. A succeeded job, or a manifest, marks every stage done. */
export function stageProgress(job: ReviewJob | null, hasManifest = false): StageRow[] {
  const idx = job ? (STAGES as readonly string[]).indexOf(job.stage) : -1
  const finished = hasManifest || job?.state === 'succeeded' || job?.stage === 'done'
  return STAGES.map((stage, i) => {
    if (finished) return { stage, state: 'done' }
    if (!job || idx < 0 || i > idx) return { stage, state: 'pending' }
    if (i < idx) return { stage, state: 'done' }
    return { stage, state: job.state === 'failed' ? 'failed' : 'current' }
  })
}

export const isActive = (job: ReviewJob | null) => job?.state === 'queued' || job?.state === 'running'

/** Polling continues only while a loaded review has a queued or running job. */
export const shouldPoll = (state: ReviewState) => state.status === 'ready' && isActive(state.review.job)

export type ArtStatus = 'none' | 'loading' | 'image' | 'failed'
/** `url` is undefined while the media route has not answered, null when it answered with an unusable (non-https) URL. */
export function artStatus(hasArt: boolean, url: string | null | undefined, failed: boolean): ArtStatus {
  if (!hasArt) return 'none'
  if (failed || url === null) return 'failed'
  return url === undefined ? 'loading' : 'image'
}

export interface PartMediaResult { ok: boolean; partial: boolean; urls: { video: string; audio: string; captions: string } }
/** Combines the video, audio and captions answers. Playable when video or audio has a usable https URL; partial when any answer is missing or unusable. */
export function summarizePartMedia(got: PromiseSettledResult<string>[]): PartMediaResult {
  const [video, audio, captions] = [0, 1, 2].map((i) => {
    const g = got[i]
    return g && g.status === 'fulfilled' ? httpsUrl(g.value) ?? '' : ''
  })
  return { ok: Boolean(video || audio), partial: got.length < 3 || got.some((g) => g.status === 'rejected') || !video || !audio || !captions, urls: { video, audio, captions } }
}

export interface CoverageSummary { nothingOmitted: boolean; text: string }

/** Nothing omitted means chunks exist and every one has a non-empty translation. */
export function coverageSummary(c: ReviewCoverage): CoverageSummary {
  if (c.total === 0) return { nothingOmitted: false, text: 'No source text yet.' }
  const base = `${c.translated} of ${c.total} chunks translated (${c.jaChars} Japanese characters, ${c.enChars} English characters).`
  const bad = c.missing + c.empty
  if (bad === 0 && c.translated === c.total && !c.truncated) return { nothingOmitted: true, text: `${base} Nothing omitted.` }
  const parts = [`${c.missing} missing`, `${c.empty} empty`]
  return { nothingOmitted: false, text: `${base} Omitted: ${parts.join(', ')}.${c.truncated ? ' The list is cut short.' : ''}` }
}

export const chunkLabel = (s: ReviewChunk['status']) => (s === 'translated' ? 'Translated' : s === 'missing' ? 'Missing translation' : 'Empty translation')

/** An empty review: no job and no artifact, or only a job that has not produced anything yet. */
export const isEmptyReview = (r: Review) => r.status === 'none' || (!r.work && r.chunks.length === 0 && r.parts.length === 0 && r.characters.length === 0)

const routeBase = (workId: string) => `/api/folktales/${encodeURIComponent(workId)}`
const auth = (token: string) => ({ authorization: `Bearer ${token}` })

export async function loadReview(token: string | null, workId: string, f: typeof fetch = fetch, signal?: AbortSignal): Promise<ReviewState> {
  if (!token) return { status: 'signed-out' }
  try {
    const res = await f(`${routeBase(workId)}/review`, { headers: auth(token), signal: signal ?? AbortSignal.timeout(10000) })
    if (res.status === 503) return { status: 'off' }
    if (res.status === 401) return { status: 'signed-out' }
    if (!res.ok) return { status: 'error' }
    const body = (await res.json()) as Review
    if (!body || typeof body !== 'object' || typeof body.status !== 'string' || !body.coverage || !Array.isArray(body.chunks)) return { status: 'error' }
    return { status: 'ready', review: body }
  } catch {
    return { status: 'error' }
  }
}

/** Asks the existing media route for one short-lived URL. Never builds a URL from an S3 key. */
export async function fetchMediaUrl(
  token: string, workId: string, q: { type: 'video' | 'audio' | 'captions'; part: number } | { type: 'art'; name: string }, f: typeof fetch = fetch,
): Promise<string> {
  const query = q.type === 'art' ? `type=art&name=${encodeURIComponent(q.name)}` : `part=${q.part}&type=${q.type}`
  const res = await f(`${routeBase(workId)}/media?${query}`, { headers: auth(token), signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error(`media ${res.status}`)
  const url = httpsUrl(((await res.json()) as { url?: unknown }).url)
  if (!url) throw new Error('bad media answer')
  return url
}

/** Uses the existing start route. Returns a short English message for the UI. */
export async function startJob(token: string, workId: string, f: typeof fetch = fetch): Promise<string> {
  try {
    const res = await f(`${routeBase(workId)}/jobs`, { method: 'POST', headers: auth(token), signal: AbortSignal.timeout(10000) })
    if (res.status === 429) return 'Too many starts. Try again later.'
    if (res.status === 503) return 'Folktale generation is switched off.'
    if (res.status === 401) return 'Sign in first.'
    if (!res.ok) return 'Could not start the job.'
    return res.status === 202 ? 'Job started. This page refreshes while it runs.' : 'A job is already running or the tale is ready.'
  } catch {
    return 'Could not start the job.'
  }
}
