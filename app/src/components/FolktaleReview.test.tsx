import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { Review, ReviewState } from '../folktaleReview'
import { FolktaleReviewView, type ReviewActions } from './FolktaleReview'

const P = 'programs/folktales/628/'
const base: Review = {
  status: 'none', workId: '628', job: null, artifacts: {}, work: null, chunks: [], coverage: { total: 0, translated: 0, missing: 0, empty: 0, jaChars: 0, enChars: 0, truncated: false },
  characters: [], parts: [], keys: [], manifest: null,
}
const complete: Review = {
  ...base, status: 'ready',
  job: { jobId: 'j', stage: 'done', state: 'succeeded', partDone: 2, partTotal: 2, error: null, updatedAt: '2026-01-01T00:00:00Z' },
  artifacts: { manifest: true },
  work: { title: 'Gon the Fox', author: 'Niimi Nankichi', authorDeathYear: 1943, copyrightField: 'なし', genre: 'Folktale', summary: 'A fox.', cardUrl: 'https://www.aozora.gr.jp/cards/000121/card628.html' },
  chunks: [{ ord: 0, ja: 'ある秋のことでした。', en: 'One autumn.', status: 'translated' }, { ord: 1, ja: 'ごんは穴の中にいました。', en: 'Gon was in his hole.', status: 'translated' }],
  coverage: { total: 2, translated: 2, missing: 0, empty: 0, jaChars: 20, enChars: 30, truncated: false },
  characters: [{ name: 'Gon', description: 'A little fox.', slug: 'gon', hasArt: true }],
  parts: [{ n: 1, title: 'Part one', seconds: 930, overLimit: true, hasVideo: true, hasAudio: true, hasCaptions: true }, { n: 2, title: 'Part two', seconds: 600, overLimit: false, hasVideo: true, hasAudio: true, hasCaptions: true }],
  keys: [`${P}manifest.json`, `${P}part-1.mp4`], manifest: { id: 'f-628' },
}
const actions: ReviewActions = { getMedia: vi.fn(async () => 'https://signed.example/x'), onRefresh: () => {}, onStart: async () => 'ok' }
const render = (state: ReviewState) => renderToStaticMarkup(<FolktaleReviewView state={state} workId="628" actions={actions} />)
const ready = (review: Review): ReviewState => ({ status: 'ready', review })

describe('FolktaleReviewView', () => {
  it('shows a clear empty state for status none and no panels', () => {
    const html = render(ready(base))
    expect(html).toContain('No folktale has been generated yet')
    expect(html).toContain('Start job')
    expect(html).not.toContain('Keys and manifest')
  })
  it('renders all seven areas for a complete fixture with nothing omitted', () => {
    const html = render(ready(complete))
    for (const t of ['>Job<', '>Work<', 'Text: Japanese and English', '>Characters<', '>Parts<', 'Keys and manifest', 'Manifest JSON']) expect(html).toContain(t)
    expect(html).toContain('Nothing omitted')
    expect(html).toContain('lang="ja"')
    expect(html).toContain('Over 15 minutes')
    expect(html).toContain('15:30')
    expect(html).not.toContain('No folktale has been generated yet')
    expect(html).toContain('href="https://www.aozora.gr.jp/cards/000121/card628.html"')
  })
  it('flags a missing and an empty chunk in text', () => {
    const r: Review = {
      ...complete,
      chunks: [{ ord: 0, ja: 'a', en: 'x', status: 'translated' }, { ord: 1, ja: 'b', en: null, status: 'missing' }, { ord: 2, ja: 'c', en: '  ', status: 'empty' }],
      coverage: { total: 3, translated: 1, missing: 1, empty: 1, jaChars: 3, enChars: 3, truncated: false },
    }
    const html = render(ready(r))
    expect(html).toContain('Missing translation')
    expect(html).toContain('Empty translation')
    expect(html).toContain('1 missing, 1 empty')
    expect(html).not.toContain('Nothing omitted')
  })
  it('shows the running stage and the job error', () => {
    const r: Review = { ...base, status: 'failed', job: { jobId: 'j', stage: 'speech', state: 'failed', partDone: 1, partTotal: 3, error: 'Polly limit', updatedAt: null } }
    const html = render(ready(r))
    expect(html).toContain('speech: failed')
    expect(html).toContain('fetch: done')
    expect(html).toContain('Polly limit')
    expect(html).toContain('1 of 3')
  })
  it('never uses an S3 key or a non-https URL as src or href, and loads no media before a click', () => {
    const html = render(ready({ ...complete, work: { ...complete.work!, cardUrl: 'http://www.aozora.gr.jp/x' } }))
    expect(html).not.toMatch(/(src|href)="[^"]*programs\/folktales/)
    expect(html).not.toContain('href="http://')
    expect(html).not.toMatch(/<(audio|video|source)\b/)
    expect(html).toContain('Load media')
    expect(html).toContain(`${P}part-1.mp4</li>`)
    expect(actions.getMedia).not.toHaveBeenCalled()
  })
  it('renders the off, error and signed-out states', () => {
    expect(render({ status: 'off' })).toContain('switched off')
    expect(render({ status: 'error' })).toContain('could not be loaded')
    expect(render({ status: 'signed-out' })).toContain('Sign in')
  })
})
