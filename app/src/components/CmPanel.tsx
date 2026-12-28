import { MAX_PLAYS, isActive, type LibCm } from '../cmScheduler'
import { formatTime, type Program } from '../programs'
import type { Block } from '../useChannel'
import { CREATE_MS, DELIVER_MS, cmTitle, type Job, type Report, type Spot } from '../useCmPipeline'
import { OnAir } from './OnAir'

interface Props {
  job: Job | null
  library: LibCm[]
  upNext: LibCm | null
  spot: Spot | null
  reports: Report[]
  block: Block | null
  guide: Program[]
  sceneIndex: number
  remaining: string | null
  onSkip: () => void
  onVideoEnded: (id: string) => void
}

/** The CM supply chain and the channel: agency, the station's schedule, and what is on air. */
export function CmPanel({ job, library, upNext, spot, reports, block, guide, sceneIndex, remaining, onSkip, onVideoEnded }: Props) {
  const now = block?.type === 'program' ? block.program : null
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
          Programming Kiro decides the programs and which CM airs at each break (up to {MAX_PLAYS} times per CM).
        </p>
        <p className="mt-1 text-sm text-gray-800">
          <span className="font-medium">Now:</span>{' '}
          {now ? `${now.title} (${now.kind === 'video' ? 'video' : 'talk'}, ${formatTime(now.seconds)})` : 'Commercial break'}
        </p>
        <p className="mt-1 text-sm text-gray-800">
          <span className="font-medium">Next break:</span>{' '}
          {upNext ? `${cmTitle(upNext.items)} (play ${upNext.plays + 1} of ${MAX_PLAYS})` : 'no CM waiting, so straight on to the next program'}
        </p>
        <h3 className="mt-2 text-xs font-bold text-gray-500">Up next</h3>
        <ol className="list-decimal pl-4 text-xs text-gray-700">
          {guide.map((p) => (
            <li key={p.id}>
              {p.title} <span className="text-gray-400">({p.kind === 'video' ? 'video' : 'talk'}, {formatTime(p.seconds)})</span>
            </li>
          ))}
        </ol>
        {library.length > 0 && (
          <>
            <h3 className="mt-2 text-xs font-bold text-gray-500">CM library</h3>
            <ul className="space-y-0.5 text-xs text-gray-600">
              {library.slice(-6).map((c) => (
                <li key={c.id} className={isActive(c) ? '' : 'text-gray-400'}>
                  {c.seconds}s CM: {cmTitle(c.items)} · aired {c.plays}/{MAX_PLAYS}
                  {!isActive(c) && ' (retired)'}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <div>
        <h2 className="mb-1 text-xs font-bold uppercase text-amber-700">3. On air</h2>
        <OnAir
          block={block}
          sceneIndex={sceneIndex}
          remaining={remaining}
          spot={spot}
          cmWaiting={!!upNext}
          onSkip={onSkip}
          onVideoEnded={onVideoEnded}
        />
      </div>
    </div>
  )
}
