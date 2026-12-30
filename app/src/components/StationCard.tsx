import { MAX_PLAYS, isActive, type LibCm } from '../cmScheduler'
import { formatTime, type Program } from '../programs'
import type { LibProgram } from '../programScheduler'
import { kiroBySlug } from '../catalog'
import type { Block } from '../useChannel'
import { cmTitle } from '../useCmPipeline'
import type { LogEntry } from '../useEvents'
import { RunSheet } from './RunSheet'

interface Props {
  block: Block | null
  upNext: LibCm | null
  guide: Program[]
  programLibrary: LibProgram[]
  library: LibCm[]
  log: LogEntry[]
}

const kindName = (p: Program) => (p.kind === 'video' ? 'video' : 'talk')

/** The station: now, next break, the program guide, the libraries and the station log. */
export function StationCard({ block, upNext, guide, programLibrary, library, log }: Props) {
  const nowProgram = block?.type === 'program' ? block.program : null
  return (
    <section className="rounded-xl border border-pink-200 bg-white p-3 shadow-sm">
      <h2 className="text-xs font-bold uppercase text-pink-700">3. Station schedule (decides which and when)</h2>
      <p className="text-xs text-gray-500">Programming Kiro picks every program and every CM. The station makes nothing itself.</p>
      <p className="mt-1 text-sm text-gray-800">
        <span className="font-medium">Now:</span>{' '}
        {block?.type === 'standby'
          ? block.resuming
            ? 'Stand by (resuming after the news)'
            : 'Stand by (no program yet)'
          : block?.type === 'news'
            ? 'Breaking news (the regular broadcast is cut)'
            : nowProgram
            ? `${nowProgram.title} (${kindName(nowProgram)}, ${formatTime(nowProgram.seconds)})`
            : 'Commercial break'}
      </p>
      <p className="mt-1 text-sm text-gray-800">
        <span className="font-medium">Next break:</span>{' '}
        {upNext ? `${cmTitle(upNext.items)} (play ${upNext.plays + 1} of ${MAX_PLAYS})` : 'no CM waiting, so straight on to the next program'}
      </p>
      <h3 className="mt-2 text-xs font-bold text-gray-500">Program guide: up next</h3>
      {guide.length === 0 ? (
        <p className="text-xs text-gray-500">Nothing delivered yet.</p>
      ) : (
        <ol className="list-decimal pl-4 text-xs text-gray-700">
          {guide.map((g, i) => (
            <li key={`${g.id}-${i}`}>
              {g.title} <span className="text-gray-400">({kindName(g)}, {formatTime(g.seconds)})</span>
            </li>
          ))}
        </ol>
      )}
      {programLibrary.length > 0 && (
        <>
          <h3 className="mt-2 text-xs font-bold text-gray-500">Program library</h3>
          <ul className="space-y-0.5 text-xs text-gray-600">
            {programLibrary.map((l) => (
              <li key={l.program.id}>
                {l.program.title} · aired {l.plays}x
              </li>
            ))}
          </ul>
        </>
      )}
      {library.length > 0 && (
        <>
          <h3 className="mt-2 text-xs font-bold text-gray-500">CM library</h3>
          <ul className="space-y-0.5 text-xs text-gray-600">
            {library.slice(-6).map((c) => (
              <li key={c.id} className={isActive(c) ? '' : 'text-gray-400'}>
                {c.seconds}s CM: {cmTitle(c.items)} · aired {c.plays}/{MAX_PLAYS}
                {c.copy && <span className="text-gray-400"> · script: {c.copy === 'bedrock' ? 'Bedrock' : 'prepared'}</span>}
                {!isActive(c) && ' (retired)'}
              </li>
            ))}
          </ul>
        </>
      )}
      <RunSheet block={block} programLibrary={programLibrary} library={library} />
      <h3 className="mb-1 mt-3 text-xs font-bold text-gray-500">Station log</h3>
      {log.length === 0 ? (
        <p className="text-sm text-gray-500">Nothing yet. Press a button to see how the Kiros react.</p>
      ) : (
        <ul className="max-h-40 space-y-1 overflow-y-auto text-sm">
          {log.map((l) => (
            <li key={l.id}>
              <span className="font-medium">{kiroBySlug(l.kiro_slug)?.name ?? l.kiro_slug}:</span> {l.message}
              {l.source === 'fallback' && <span className="ml-1 text-xs text-gray-400">(offline reply)</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
