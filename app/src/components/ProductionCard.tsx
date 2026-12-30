import { PROGRAMS, type Program } from '../programs'
import type { LibProgram } from '../programScheduler'
import { formatAiring, type ProductionJob, type ProgramReport } from '../useProduction'

interface Props {
  prodJob: ProductionJob | null
  programLibrary: LibProgram[]
  programReports: ProgramReport[]
}

const kindName = (p: Program) => (p.kind === 'video' ? 'video' : p.kind === 'folktale' ? 'folktale' : 'talk')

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

/** The production company: status and the reports from the station (R12). */
export function ProductionCard({ prodJob, programLibrary, programReports }: Props) {
  return (
    <section className="rounded-xl border border-fuchsia-200 bg-white p-3 shadow-sm">
      <h2 className="text-xs font-bold uppercase text-fuchsia-700">2. Production Company (makes programs)</h2>
      <p className="mt-1 text-sm text-gray-700" role="status">{prodText(prodJob, programLibrary.length >= PROGRAMS.length)}</p>
      <h3 className="mt-2 text-xs font-bold text-gray-500">Reports from the station</h3>
      {programReports.length === 0 ? (
        <p className="text-xs text-gray-500">None yet. The station reports after each program.</p>
      ) : (
        <ul className="mt-0.5 space-y-0.5 text-xs text-gray-700">
          {[...programReports].reverse().map((r) => (
            <li key={r.id}>
              ✓ {r.title} aired ({formatAiring(r.playNo)})
              <span className="ml-1 text-gray-400">{new Date(r.at).toLocaleTimeString('en-GB')}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
