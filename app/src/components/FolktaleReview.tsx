import { useEffect, useState } from 'react'
import {
  aozoraUrl, chunkLabel, coverageSummary, formatDuration, httpsUrl, isEmptyReview, stageProgress,
  type Review, type ReviewCharacter, type ReviewPart, type ReviewState,
} from '../folktaleReview'

export type MediaQuery = { type: 'video' | 'audio' | 'captions'; part: number } | { type: 'art'; name: string }
export interface ReviewActions {
  getMedia: (q: MediaQuery) => Promise<string>
  onRefresh: () => void
  onStart: () => Promise<string>
}

const panel = 'rounded-lg border border-slate-400 bg-white p-4'
const h2 = 'mb-2 text-lg font-bold text-slate-900'
const btn = 'min-h-6 rounded border-2 border-violet-800 bg-white px-3 py-1 text-sm font-semibold text-violet-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-700'
const flag = 'rounded border border-amber-800 bg-amber-100 px-1 text-amber-950'

function Panel({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className={panel}>
      <h2 id={id} className={h2}>{title}</h2>
      {children}
    </section>
  )
}

export function JobPanel({ review }: { review: Review }) {
  const job = review.job
  const rows = stageProgress(job, review.artifacts.manifest)
  const word = { done: 'done', current: 'in progress', pending: 'waiting', failed: 'failed' }
  return (
    <Panel id="fr-job" title="Job">
      {job ? (
        <dl className="mb-2 grid grid-cols-[max-content_1fr] gap-x-3">
          <dt>State</dt><dd>{job.state}</dd>
          <dt>Stage</dt><dd>{job.stage}</dd>
          <dt>Parts</dt><dd>{job.partDone} of {job.partTotal ?? 'unknown'}</dd>
          <dt>Updated</dt><dd>{job.updatedAt ?? 'unknown'}</dd>
          {job.error && (<><dt>Error</dt><dd role="alert">{job.error}</dd></>)}
        </dl>
      ) : <p>No job record.</p>}
      <ol aria-label="Pipeline stages" className="list-decimal pl-6">
        {rows.map((r) => <li key={r.stage}>{r.stage}: {word[r.state]}</li>)}
      </ol>
    </Panel>
  )
}

export function WorkPanel({ review }: { review: Review }) {
  const w = review.work
  if (!w) return <Panel id="fr-work" title="Work"><p>No work details yet.</p></Panel>
  const card = aozoraUrl(w.cardUrl)
  return (
    <Panel id="fr-work" title="Work">
      <dl className="grid grid-cols-[max-content_1fr] gap-x-3">
        <dt>Title</dt><dd>{w.title}</dd>
        <dt>Author</dt><dd>{w.author}</dd>
        <dt>Author death year</dt><dd>{w.authorDeathYear ?? 'unknown'}</dd>
        <dt>Copyright field</dt><dd>{w.copyrightField}</dd>
        <dt>Genre</dt><dd>{w.genre}</dd>
        <dt>Summary</dt><dd>{w.summary}</dd>
        <dt>Source</dt>
        <dd>{card ? <a className="text-blue-800 underline focus-visible:outline-3 focus-visible:outline-blue-700" href={card} rel="noreferrer noopener" target="_blank">Aozora Bunko card (opens in a new tab)</a> : 'No card link'}</dd>
      </dl>
    </Panel>
  )
}

export function TextPanel({ review }: { review: Review }) {
  const cov = coverageSummary(review.coverage)
  return (
    <Panel id="fr-text" title="Text: Japanese and English">
      <p role="status" className="mb-2 font-semibold">{cov.text}</p>
      {review.chunks.length === 0 ? <p>No chunks yet.</p> : (
        <ol className="space-y-2">
          {review.chunks.map((c) => (
            <li key={c.ord} className={`grid gap-2 border-t border-slate-300 pt-2 md:grid-cols-2 ${c.status === 'translated' ? '' : 'border-l-4 border-l-amber-800 pl-2'}`}>
              <p lang="ja">{c.ja}</p>
              <div>
                {c.status !== 'translated' && <p className={`mb-1 inline-block ${flag}`}>{chunkLabel(c.status)}</p>}
                {c.en ? <p lang="en">{c.en}</p> : null}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}

function Art({ c, actions }: { c: ReviewCharacter; actions: ReviewActions }) {
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!c.hasArt) return
    let live = true
    actions.getMedia({ type: 'art', name: c.slug }).then((u) => { if (live) setUrl(httpsUrl(u)) }, () => { if (live) setFailed(true) })
    return () => { live = false }
  }, [c.hasArt, c.slug, actions])
  if (!c.hasArt) return <p>No art yet.</p>
  if (url && !failed) return <img src={url} onError={() => setFailed(true)} alt={`Character art: ${c.name}. ${c.description}`} width={160} height={160} className="h-40 w-40 object-contain" />
  return <p>{failed ? 'Art could not be loaded.' : 'Loading art.'}</p>
}

export function CharactersPanel({ review, actions }: { review: Review; actions: ReviewActions }) {
  return (
    <Panel id="fr-chars" title="Characters">
      {review.characters.length === 0 ? <p>No characters yet.</p> : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {review.characters.map((c) => (
            <li key={c.slug}>
              <h3 className="font-semibold">{c.name}</h3>
              <p>{c.description}</p>
              <Art c={c} actions={actions} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

type Urls = { video: string; audio: string; captions: string }

function PartMedia({ part, actions }: { part: ReviewPart; actions: ReviewActions }) {
  const [urls, setUrls] = useState<Urls | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [partial, setPartial] = useState(false)
  const load = async () => {
    setState('loading')
    try {
      const got = await Promise.allSettled((['video', 'audio', 'captions'] as const).map((type) => actions.getMedia({ type, part: part.n })))
      const [video, audio, captions] = got.map((g) => (g.status === 'fulfilled' ? httpsUrl(g.value) ?? '' : ''))
      if (!video && !audio) { setState('error'); return }
      setUrls({ video, audio, captions })
      setPartial(got.some((g) => g.status === 'rejected'))
      setState('idle')
    } catch {
      setState('error')
    }
  }
  if (!part.hasVideo && !part.hasAudio) return <p>Media is not ready yet.</p>
  return (
    <div>
      {!urls && <button type="button" className={btn} onClick={() => void load()} disabled={state === 'loading'}>{state === 'loading' ? 'Loading media' : 'Load media'}</button>}
      {state === 'error' && <p role="alert">Media could not be loaded. Try again.</p>}
      {urls && (
        <div className="space-y-2">
          {partial && <p role="status">Some media could not be loaded. Showing what is available.</p>}
          {urls.audio && <audio controls crossOrigin="anonymous" src={urls.audio} aria-label={`English audio, part ${part.n}`} className="w-full" />}
          {urls.video && (
            <video controls crossOrigin="anonymous" src={urls.video} aria-label={`English video, part ${part.n}`} className="w-full max-w-2xl">
              {urls.captions && <track kind="captions" srcLang="en" label="English" src={urls.captions} default />}
            </video>
          )}
        </div>
      )}
    </div>
  )
}

export function PartsPanel({ review, actions }: { review: Review; actions: ReviewActions }) {
  return (
    <Panel id="fr-parts" title="Parts">
      {review.parts.length === 0 ? <p>No parts yet.</p> : (
        <ul className="space-y-4">
          {review.parts.map((p) => (
            <li key={p.n}>
              <h3 className="font-semibold">Part {p.n}: {p.title}</h3>
              <p>
                Duration {formatDuration(p.seconds)} {p.seconds !== null ? `(${Math.round(p.seconds)} s)` : ''}
                {p.overLimit && <> <span className={flag}>Over 15 minutes</span></>}
              </p>
              <PartMedia part={p} actions={actions} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

export function KeysPanel({ review }: { review: Review }) {
  return (
    <Panel id="fr-keys" title="Keys and manifest">
      {review.keys.length === 0 ? <p>No files yet.</p> : (
        <ul className="mb-2 break-all font-mono text-sm">{review.keys.map((k) => <li key={k}>{k}</li>)}</ul>
      )}
      {review.manifest ? (
        <details>
          <summary className="cursor-pointer focus-visible:outline-3 focus-visible:outline-blue-700">Manifest JSON</summary>
          <pre className="max-h-96 overflow-auto bg-slate-100 p-2 text-xs">{JSON.stringify(review.manifest, null, 2)}</pre>
        </details>
      ) : <p>No manifest yet.</p>}
    </Panel>
  )
}

export function EmptyState({ onStart }: { onStart: () => Promise<string> }) {
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <section aria-labelledby="fr-empty" className={panel}>
      <h2 id="fr-empty" className={h2}>No folktale has been generated yet</h2>
      <p className="mb-2">No job has run for this work. A job starts from this button or from the station, and it fills this page as each stage finishes.</p>
      <button type="button" className={btn} disabled={busy} onClick={() => { setBusy(true); void onStart().then((m) => { setMsg(m); setBusy(false) }) }}>Start job</button>
      {msg && <p role="status" className="mt-2">{msg}</p>}
    </section>
  )
}

export function FolktaleReviewView({ state, workId, actions }: { state: ReviewState; workId: string; actions: ReviewActions }) {
  return (
    <main className="mx-auto max-w-5xl space-y-4 bg-slate-50 p-4 text-base text-slate-900">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Folktale review (work {workId})</h1>
        <button type="button" className={btn} onClick={actions.onRefresh}>Refresh</button>
      </header>
      {state.status === 'loading' && <p role="status">Loading.</p>}
      {state.status === 'error' && <p role="alert">The review could not be loaded. Try Refresh.</p>}
      {state.status === 'off' && <p role="status">Folktale generation is switched off on this server.</p>}
      {state.status === 'signed-out' && <p role="alert">Sign in to see the review. Open the station once so a guest session starts, then come back.</p>}
      {state.status === 'ready' && (isEmptyReview(state.review) && !state.review.job ? <EmptyState onStart={actions.onStart} /> : (
        <>
          {isEmptyReview(state.review) && <EmptyState onStart={actions.onStart} />}
          <JobPanel review={state.review} />
          <WorkPanel review={state.review} />
          <TextPanel review={state.review} />
          <CharactersPanel review={state.review} actions={actions} />
          <PartsPanel review={state.review} actions={actions} />
          <KeysPanel review={state.review} />
        </>
      ))}
    </main>
  )
}
