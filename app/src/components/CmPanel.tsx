import { MAX_PLAYS, isActive, type LibCm } from '../cmScheduler'
import { PROGRAMS, formatTime, type Program } from '../programs'
import type { LibProgram } from '../programScheduler'
import type { Block } from '../useChannel'
import { DELIVER_MS, GATHER_MS, INTERVAL_MS, PRODUCE_MS, cmTitle, type Job, type LastRun, type Report, type Spot } from '../useCmPipeline'
import { formatAiring, type ProductionJob, type ProgramReport } from '../useProduction'
import { Countdown } from './Countdown'
import { OnAir } from './OnAir'

interface Props {
  job: Job | null
  nextRunAt: number | null
  lastRun: LastRun | null
  library: LibCm[]
  upNext: LibCm | null
  spot: Spot | null
  reports: Report[]
  prodJob: ProductionJob | null
  programLibrary: LibProgram[]
  programReports: ProgramReport[]
  guide: Program[]
  block: Block | null
  sceneIndex: number
  remaining: string | null
  onSkip: () => void
  onVideoEnded: (id: string) => void
}

const kindName = (p: Program) => (p.kind === 'video' ? 'video' : 'talk')

const prodText = (j: ProductionJob | null, deliveredAll: boolean) => {
  if (!j) return deliveredAll ? 'All programs are delivered. Waiting for the next idea.' : 'Getting ready...'
  switch (j.phase) {
    case 'researching': return 'Researching official AWS and Kiro sources...'
    case 'planning': return `Planning a ${j.program ? kindName(j.program) : 'show'}: "${j.program?.title}"`
    case 'producing': return `Producing "${j.program?.title}"...`
    case 'delivering': return `Delivering "${j.program?.title}" to the station...`
    case 'resting': return 'Delivered. Taking a short break before the next program.'
  }
}

const agentText = (j: Job | null) => {
  if (!j) return 'Waiting for the next trigger.'
  const sec = (ms: number) => `${Math.round(ms / 1000)}s`
  switch (j.phase) {
    case 'gathering': return `Gathering the latest AWS and Kiro news (${sec(GATHER_MS)})...`
    case 'writing': return 'Writing the script with Amazon Bedrock for the 15s and 30s versions...'
    case 'producing': return `Making the 15s and 30s versions (${sec(PRODUCE_MS)}). Script: ${j.copy === 'bedrock' ? 'written by Bedrock' : 'prepared copy (Bedrock not available)'}.`
    case 'delivering': return `Delivering both versions to the station (${sec(DELIVER_MS)})...`
  }
}

/** The supply chains and the channel: agency, production company, the station's schedule, and what is on air. */
export function CmPanel(p: Props) {
  const nowProgram = p.block?.type === 'program' ? p.block.program : null
  return (
    <div className="flex w-full flex-col gap-3">
      <section className="rounded-xl border border-orange-200 bg-white p-3 shadow-sm">
        <h2 className="text-xs font-bold uppercase text-orange-700">1. Ad Agency (agent makes CMs)</h2>
        <p className="mt-1 text-sm text-gray-700" role="status">{agentText(p.job)}</p>
        <p className="text-xs text-gray-500">
          Trigger every {Math.round(INTERVAL_MS / 60000)} min. Next run in <Countdown at={p.nextRunAt} />.
          {p.lastRun?.result === 'skipped' && ' Last run skipped: the station had enough CMs.'}
        </p>
        <h3 className="mt-2 text-xs font-bold text-gray-500">Reports from the station</h3>
        {p.reports.length === 0 ? (
          <p className="text-xs text-gray-500">None yet. The station reports after each airing.</p>
        ) : (
          <ul className="mt-0.5 space-y-0.5 text-xs text-gray-700">
            {[...p.reports].reverse().map((r) => (
              <li key={r.id}>
                {r.final ? '🏁' : '✓'} {r.title} aired ({r.playNo}/{MAX_PLAYS}){r.final && ' · campaign complete'}
                <span className="ml-1 text-gray-400">{new Date(r.at).toLocaleTimeString('en-GB')}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-fuchsia-200 bg-white p-3 shadow-sm">
        <h2 className="text-xs font-bold uppercase text-fuchsia-700">2. Production Company (makes programs)</h2>
        <p className="mt-1 text-sm text-gray-700" role="status">{prodText(p.prodJob, p.programLibrary.length >= PROGRAMS.length)}</p>
        <h3 className="mt-2 text-xs font-bold text-gray-500">Reports from the station</h3>
        {p.programReports.length === 0 ? (
          <p className="text-xs text-gray-500">None yet. The station reports after each program.</p>
        ) : (
          <ul className="mt-0.5 space-y-0.5 text-xs text-gray-700">
            {[...p.programReports].reverse().map((r) => (
              <li key={r.id}>
                ✓ {r.title} aired ({formatAiring(r.playNo)})
                <span className="ml-1 text-gray-400">{new Date(r.at).toLocaleTimeString('en-GB')}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-pink-200 bg-white p-3 shadow-sm">
        <h2 className="text-xs font-bold uppercase text-pink-700">3. Station schedule (decides which and when)</h2>
        <p className="text-xs text-gray-500">Programming Kiro picks every program and every CM. The station makes nothing itself.</p>
        <p className="mt-1 text-sm text-gray-800">
          <span className="font-medium">Now:</span>{' '}
          {p.block?.type === 'standby'
            ? p.block.resuming
              ? 'Stand by (resuming after the news)'
              : 'Stand by (no program yet)'
            : p.block?.type === 'news'
              ? 'Breaking news (the regular broadcast is cut)'
              : nowProgram
              ? `${nowProgram.title} (${kindName(nowProgram)}, ${formatTime(nowProgram.seconds)})`
              : 'Commercial break'}
        </p>
        <p className="mt-1 text-sm text-gray-800">
          <span className="font-medium">Next break:</span>{' '}
          {p.upNext ? `${cmTitle(p.upNext.items)} (play ${p.upNext.plays + 1} of ${MAX_PLAYS})` : 'no CM waiting, so straight on to the next program'}
        </p>
        <h3 className="mt-2 text-xs font-bold text-gray-500">Program guide: up next</h3>
        {p.guide.length === 0 ? (
          <p className="text-xs text-gray-500">Nothing delivered yet.</p>
        ) : (
          <ol className="list-decimal pl-4 text-xs text-gray-700">
            {p.guide.map((g, i) => (
              <li key={`${g.id}-${i}`}>
                {g.title} <span className="text-gray-400">({kindName(g)}, {formatTime(g.seconds)})</span>
              </li>
            ))}
          </ol>
        )}
        {p.programLibrary.length > 0 && (
          <>
            <h3 className="mt-2 text-xs font-bold text-gray-500">Program library</h3>
            <ul className="space-y-0.5 text-xs text-gray-600">
              {p.programLibrary.map((l) => (
                <li key={l.program.id}>
                  {l.program.title} · aired {l.plays}x
                </li>
              ))}
            </ul>
          </>
        )}
        {p.library.length > 0 && (
          <>
            <h3 className="mt-2 text-xs font-bold text-gray-500">CM library</h3>
            <ul className="space-y-0.5 text-xs text-gray-600">
              {p.library.slice(-6).map((c) => (
                <li key={c.id} className={isActive(c) ? '' : 'text-gray-400'}>
                  {c.seconds}s CM: {cmTitle(c.items)} · aired {c.plays}/{MAX_PLAYS}
                  {c.copy && <span className="text-gray-400"> · script: {c.copy === 'bedrock' ? 'Bedrock' : 'prepared'}</span>}
                  {!isActive(c) && ' (retired)'}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <div>
        <h2 className="mb-1 text-xs font-bold uppercase text-amber-700">4. On air</h2>
        <OnAir
          block={p.block}
          sceneIndex={p.sceneIndex}
          remaining={p.remaining}
          spot={p.spot}
          cmWaiting={!!p.upNext}
          onSkip={p.onSkip}
          onVideoEnded={p.onVideoEnded}
        />
      </div>
    </div>
  )
}
