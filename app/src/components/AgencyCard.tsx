import { MAX_PLAYS } from '../cmScheduler'
import { DELIVER_MS, GATHER_MS, INTERVAL_MS, PRODUCE_MS, type Job, type LastRun, type Report } from '../useCmPipeline'
import { Countdown } from './Countdown'

interface Props {
  job: Job | null
  nextRunAt: number | null
  lastRun: LastRun | null
  reports: Report[]
  disabled: boolean
  onRunAgent: () => void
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

/** The ad agency: agent status, next run, the run-now button and the reports from the station (R10). */
export function AgencyCard({ job, nextRunAt, lastRun, reports, disabled, onRunAgent }: Props) {
  return (
    <section className="rounded-xl border border-orange-200 bg-white p-3 shadow-sm">
      <h2 className="text-xs font-bold uppercase text-orange-700">1. Ad Agency (agent makes CMs)</h2>
      <p className="mt-1 text-sm text-gray-700" role="status">{agentText(job)}</p>
      <p className="text-xs text-gray-500">
        Trigger every {Math.round(INTERVAL_MS / 60000)} min. Next run in <Countdown at={nextRunAt} />.
        {lastRun?.result === 'skipped' && ' Last run skipped: the station had enough CMs.'}
      </p>
      <button
        disabled={job !== null || disabled}
        onClick={onRunAgent}
        className="mt-2 rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-50"
      >
        Run the trigger now (demo)
      </button>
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
  )
}
