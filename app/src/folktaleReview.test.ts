import { describe, expect, it, vi } from 'vitest'
import {
  aozoraUrl, artStatus, coverageSummary, fetchMediaUrl, formatDuration, httpsUrl, isEmptyReview, isReviewView, loadReview, shouldPoll, stageProgress, startJob, summarizePartMedia, workFromSearch,
  type Review, type ReviewJob,
} from './folktaleReview'

const job = (o: Partial<ReviewJob> = {}): ReviewJob => ({ jobId: 'j', stage: 'translate', state: 'running', partDone: 0, partTotal: null, error: null, updatedAt: null, ...o })
const emptyReview = (): Review => ({
  status: 'none', workId: '628', job: null, artifacts: {}, work: null, chunks: [], coverage: { total: 0, translated: 0, missing: 0, empty: 0, jaChars: 0, enChars: 0, truncated: false },
  characters: [], parts: [], keys: [], manifest: null,
})
const reply = (status: number, body: unknown = {}) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch

describe('view model', () => {
  it('formats mm:ss', () => {
    expect(formatDuration(750)).toBe('12:30')
    expect(formatDuration(59.6)).toBe('1:00')
    expect(formatDuration(5)).toBe('0:05')
    expect(formatDuration(null)).toBe('unknown')
  })
  it('lists the eight stages with done, current and pending', () => {
    const rows = stageProgress(job({ stage: 'translate' }))
    expect(rows).toHaveLength(8)
    expect(rows.map((r) => r.state)).toEqual(['done', 'done', 'done', 'current', 'pending', 'pending', 'pending', 'pending'])
    expect(stageProgress(job({ stage: 'speech', state: 'failed' }))[4].state).toBe('failed')
    expect(stageProgress(null).every((r) => r.state === 'pending')).toBe(true)
    expect(stageProgress(job({ stage: 'done', state: 'succeeded' })).every((r) => r.state === 'done')).toBe(true)
    expect(stageProgress(null, true).every((r) => r.state === 'done')).toBe(true)
  })
  it('says nothing omitted only when every chunk is translated', () => {
    const ok = coverageSummary({ total: 3, translated: 3, missing: 0, empty: 0, jaChars: 30, enChars: 60, truncated: false })
    expect(ok.nothingOmitted).toBe(true)
    expect(ok.text).toContain('Nothing omitted')
    const bad = coverageSummary({ total: 3, translated: 1, missing: 1, empty: 1, jaChars: 30, enChars: 6, truncated: false })
    expect(bad.nothingOmitted).toBe(false)
    expect(bad.text).toContain('1 missing, 1 empty')
    expect(bad.text).not.toContain('Nothing omitted')
    expect(coverageSummary({ total: 0, translated: 0, missing: 0, empty: 0, jaChars: 0, enChars: 0, truncated: false }).nothingOmitted).toBe(false)
  })
  it('accepts only https media and Aozora links', () => {
    expect(httpsUrl('https://bucket.s3.amazonaws.com/x?sig=1')).not.toBeNull()
    expect(httpsUrl('http://x/y')).toBeNull()
    expect(httpsUrl('javascript:alert(1)')).toBeNull()
    expect(aozoraUrl('https://www.aozora.gr.jp/cards/000121/card628.html')).not.toBeNull()
    expect(aozoraUrl('http://www.aozora.gr.jp/cards/1')).toBeNull()
    expect(aozoraUrl('https://evil.example/https://www.aozora.gr.jp/')).toBeNull()
  })
  it('reads the view and work from the query string', () => {
    expect(isReviewView('?view=folktale-review')).toBe(true)
    expect(isReviewView('')).toBe(false)
    expect(workFromSearch('?view=folktale-review&work=1234')).toBe('1234')
    expect(workFromSearch('?work=../x')).toBe('628')
    expect(workFromSearch('')).toBe('628')
  })
  it('detects the empty state', () => {
    expect(isEmptyReview(emptyReview())).toBe(true)
    expect(isEmptyReview({ ...emptyReview(), status: 'running', job: job() })).toBe(true)
    expect(isEmptyReview({ ...emptyReview(), status: 'running', parts: [{ n: 1, title: 'a', seconds: 1, overLimit: false, hasVideo: false, hasAudio: false, hasCaptions: false }] })).toBe(false)
  })
})

describe('loadReview', () => {
  it('maps 503 to off, 401 and no token to signed-out, other errors to error', async () => {
    expect((await loadReview('t', '628', reply(503))).status).toBe('off')
    expect((await loadReview('t', '628', reply(401))).status).toBe('signed-out')
    expect((await loadReview(null, '628', reply(200))).status).toBe('signed-out')
    expect((await loadReview('t', '628', reply(502))).status).toBe('error')
    expect((await loadReview('t', '628', reply(200, { nope: 1 }))).status).toBe('error')
    expect((await loadReview('t', '628', vi.fn(async () => { throw new Error('x') }) as unknown as typeof fetch)).status).toBe('error')
  })
  it('sends the Bearer token to the review route and returns the body', async () => {
    const f = reply(200, emptyReview())
    const s = await loadReview('tok', '628', f)
    expect(s.status).toBe('ready')
    const [url, init] = (f as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0]
    expect(url).toBe('/api/folktales/628/review')
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer tok')
  })
})

describe('media and start', () => {
  it('asks only the media route and rejects non-https answers', async () => {
    const f = reply(200, { url: 'https://signed.example/a?X-Amz=1' })
    expect(await fetchMediaUrl('t', '628', { type: 'video', part: 2 }, f)).toMatch(/^https:/)
    expect(await fetchMediaUrl('t', '628', { type: 'art', name: 'gon' }, f)).toMatch(/^https:/)
    const urls = (f as unknown as { mock: { calls: [string][] } }).mock.calls.map((c) => c[0])
    expect(urls).toEqual(['/api/folktales/628/media?part=2&type=video', '/api/folktales/628/media?type=art&name=gon'])
    await expect(fetchMediaUrl('t', '628', { type: 'audio', part: 1 }, reply(200, { url: 'http://x/y' }))).rejects.toThrow()
    await expect(fetchMediaUrl('t', '628', { type: 'audio', part: 1 }, reply(404))).rejects.toThrow()
  })
  it('explains 429 and 503 when starting a job', async () => {
    expect(await startJob('t', '628', reply(429))).toContain('Too many')
    expect(await startJob('t', '628', reply(503))).toContain('switched off')
    expect(await startJob('t', '628', reply(202))).toContain('Job started')
    const f = reply(202)
    await startJob('t', '628', f)
    const [url, init] = (f as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0]
    expect(url).toBe('/api/folktales/628/jobs')
    expect(init.method).toBe('POST')
  })
})

describe('polling stop conditions', () => {
  const ready = (j: ReviewJob | null) => ({ status: 'ready' as const, review: { ...emptyReview(), job: j } })
  it('polls only while a loaded review has a queued or running job', () => {
    expect(shouldPoll(ready(job({ state: 'queued' })))).toBe(true)
    expect(shouldPoll(ready(job({ state: 'running' })))).toBe(true)
  })
  it('stops for finished, failed or missing jobs and for non-ready states', () => {
    expect(shouldPoll(ready(job({ state: 'succeeded' })))).toBe(false)
    expect(shouldPoll(ready(job({ state: 'failed' })))).toBe(false)
    expect(shouldPoll(ready(null))).toBe(false)
    for (const status of ['loading', 'error', 'off', 'signed-out'] as const) expect(shouldPoll({ status })).toBe(false)
  })
})

describe('art status', () => {
  it('falls back to the failed state for a non-https answer, like onError', () => {
    expect(artStatus(true, httpsUrl('http://x.example/a.png'), false)).toBe('failed')
    expect(artStatus(true, httpsUrl(42), false)).toBe('failed')
    expect(artStatus(true, 'https://x.example/a.png', true)).toBe('failed')
  })
  it('shows loading until the route answers, then the image', () => {
    expect(artStatus(true, undefined, false)).toBe('loading')
    expect(artStatus(true, 'https://x.example/a.png', false)).toBe('image')
    expect(artStatus(false, undefined, false)).toBe('none')
  })
})

describe('part media summary', () => {
  const ok = (v: string): PromiseSettledResult<string> => ({ status: 'fulfilled', value: v })
  const no: PromiseSettledResult<string> = { status: 'rejected', reason: new Error('x') }
  it('is complete with three https answers', () => {
    const r = summarizePartMedia([ok('https://v'), ok('https://a'), ok('https://c')])
    expect(r).toEqual({ ok: true, partial: false, urls: { video: 'https://v', audio: 'https://a', captions: 'https://c' } })
  })
  it('is playable but partial when captions fail or a URL is not https', () => {
    expect(summarizePartMedia([ok('https://v'), ok('https://a'), no])).toMatchObject({ ok: true, partial: true, urls: { captions: '' } })
    expect(summarizePartMedia([ok('http://v'), ok('https://a'), ok('https://c')])).toMatchObject({ ok: true, partial: true, urls: { video: '' } })
  })
  it('is an error when neither video nor audio is usable', () => {
    expect(summarizePartMedia([no, no, ok('https://c')]).ok).toBe(false)
    expect(summarizePartMedia([ok('http://v'), no, no]).ok).toBe(false)
  })
})
