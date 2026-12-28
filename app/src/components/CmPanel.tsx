import { MAX_PLAYS, isActive, type LibCm } from '../cmScheduler'
import { CREATE_MS, DELIVER_MS, type Job, type NextBreak, type Report, type Spot } from '../useCmPipeline'
import { CmPlayer } from './CmPlayer'

interface Props {
  job: Job | null
  library: LibCm[]
  nextBreak: NextBreak | null
  spot: Spot | null
  now: number
  reports: Report[]
}

const names = (items: { headline: string }[]) =>
  items.length > 1 ? `${items[0].headline} + ${items.length - 1} more` : items[0].headline

/** Shows the CM supply chain: agency, the station's library and next break, and what is on air. */
export function CmPanel({ job, library, nextBreak, spot, now, reports }: Props) {
  const secs = (t: number) => Math.max(0, Math.ceil((t - now) / 1000))
  const next = nextBreak ? library.find((c) => c.id === nextBreak.cmId) : undefined
  return (
    <div className="flex w-full flex-col gap-3">
      <section className="rounded-xl border border-orange-200 bg-white p-3 shadow-sm">
        <h2 className="text-xs font-bold uppercase text-orange-700">1. Ad Agency</h2>
        <p className="mt-1 text-sm text-gray-700" role="status">
          {!job && 'Waiting for a request.'}
          {job?.phase === 'creating' &&
            `Gathering the latest news and making a ${job.seconds}s CM (${Math.round(CREATE_MS[job.seconds] / 1000)}s)...`}
          {job?.phase === 'delivering' && `Delivering the CM to the station (${Math.round(DELIVER_MS / 1000)}s)...`}
        </p>
        <h3 className="mt-2 text-xs font-bold text-gray-500">Reports from the station</h3>
        {reports.length === 0 ? (
          <p className="text-xs text-gray-500">None yet. The station reports after each airing.</p>
        ) : (
          <ul className="mt-0.5 space-y-0.5 text-xs text-gray-700">
            {[...reports].reverse().map((r) => (
              <li key={r.id}>
                {r.final ? '🏁' : '✓'} {r.title} aired ({r.playNo}/{MAX_PLAYS}){r.final && ' · campaign complete'}
                <span className="ml-1 text-gray-400">{new Date(r.at).toLocaleTimeString('en-GB')}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-pink-200 bg-white p-3 shadow-sm">
        <h2 className="text-xs font-bold uppercase text-pink-700">2. Station schedule</h2>
        <p className="text-xs text-gray-500">
          Programming Kiro decides which CM airs and when. Each CM can air up to {MAX_PLAYS} times.
        </p>
        <p className="mt-1 text-sm text-gray-800">
          {next && nextBreak ? (
            <>
              <span className="font-medium">Next break in {secs(nextBreak.airAt)}s:</span> {names(next.items)} (play{' '}
              {next.plays + 1} of {MAX_PLAYS})
            </>
          ) : spot?.playing ? (
            'A CM is on air. Planning the next break after it.'
          ) : (
            'No break planned.'
          )}
        </p>
        {library.length > 0 && (
          <ul className="mt-2 space-y-0.5 text-xs text-gray-600">
            {library.slice(-6).map((c) => (
              <li key={c.id} className={isActive(c) ? '' : 'text-gray-400'}>
                {c.seconds}s CM: {names(c.items)} · aired {c.plays}/{MAX_PLAYS}
                {!isActive(c) && ' (retired)'}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div>
        <h2 className="mb-1 text-xs font-bold uppercase text-amber-700">3. On air</h2>
        <CmPlayer spot={spot} />
      </div>
    </div>
  )
}
