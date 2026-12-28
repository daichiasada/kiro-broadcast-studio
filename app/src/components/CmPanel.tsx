import { CREATE_MS, DELIVER_MS, type Job, type QueuedCm, type Spot } from '../useCmPipeline'
import { CmPlayer } from './CmPlayer'

interface Props {
  job: Job | null
  queue: QueuedCm[]
  spot: Spot | null
  now: number
}

const names = (items: { headline: string }[]) =>
  items.length > 1 ? `${items[0].headline} + ${items.length - 1} more` : items[0].headline

/** Shows the three steps of the CM supply chain: agency, station decision, on air. */
export function CmPanel({ job, queue, spot, now }: Props) {
  const secs = (t: number) => Math.max(0, Math.ceil((t - now) / 1000))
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
      </section>

      <section className="rounded-xl border border-pink-200 bg-white p-3 shadow-sm">
        <h2 className="text-xs font-bold uppercase text-pink-700">2. Station schedule</h2>
        <p className="text-xs text-gray-500">Producer Kiro decides which CM airs and when.</p>
        {queue.length === 0 ? (
          <p className="mt-1 text-sm text-gray-700">Nothing scheduled.</p>
        ) : (
          <ol className="mt-1 space-y-1 text-sm text-gray-700">
            {queue.map((q) => (
              <li key={q.id}>
                <span className="font-medium">{q.seconds}s CM</span>: {names(q.items)}
                <span className="ml-1 text-xs text-pink-700">on air in {secs(q.airAt)}s</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div>
        <h2 className="mb-1 text-xs font-bold uppercase text-amber-700">3. On air</h2>
        <CmPlayer spot={spot} />
      </div>
    </div>
  )
}
