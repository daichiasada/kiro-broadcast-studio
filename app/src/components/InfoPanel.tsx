import { serviceById } from '../awsServices'
import { kiroBySlug } from '../catalog'
import { personaLine } from '../persona'
import type { BeaconState, HealthEvent } from '../health'
import { sinceText, type FactoryInfo } from '../factory'

/** What the AWS Health tile card shows besides the service text: the beacon sentence and the listed events. */
export interface HealthInfo { state: BeaconState; text: string; events: HealthEvent[] }

export function InfoPanel({ slug, onClose, health, factory }: { slug: string | null; onClose: () => void; health?: HealthInfo; factory?: FactoryInfo }) {
  const svc = slug?.startsWith('svc:') ? serviceById(slug.slice(4)) : undefined
  if (svc) {
    return (
      <section className="rounded-xl border border-sky-200 bg-white p-4 shadow-sm" aria-live="polite">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-lg font-bold text-sky-900">{svc.name}</h2>
          <button className="text-sm text-gray-500 hover:text-gray-800" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <p className="mt-1 inline-block rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-800">
          {svc.buildTool ? 'Build tool' : 'Runs this world'}
        </p>
        <p className="mt-2 text-sm text-gray-700">{svc.what}</p>
        <p className="mt-2 text-xs font-bold text-gray-500">Where you see it</p>
        <p className="text-sm text-gray-700">{svc.where}</p>
        {svc.id === 'health' && health && (
          <>
            <h3 className="mt-2 text-xs font-bold uppercase text-gray-500">AWS Health (public events)</h3>
            <p className="text-sm text-gray-700">{health.text}</p>
            {health.events.length > 0 && (
              <ul className="mt-1 space-y-0.5 text-xs text-gray-600">
                {health.events.slice(0, 4).map((e) => (
                  <li key={e.id}>
                    {e.regionName || 'Global'} ({e.regionCode || 'global'}) · {e.serviceName}
                    {e.startedAt > 0 && <span className="text-gray-500"> · since {new Date(e.startedAt).toISOString().slice(0, 10)}</span>}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-1 text-xs text-gray-500">Only an alert in the home Region (Tokyo) interrupts the broadcast. Events elsewhere are listed, nothing more.</p>
          </>
        )}
        {svc.id === 'factory' && factory && (
          <>
            <h3 className="mt-2 text-xs font-bold uppercase text-gray-500">Factory status</h3>
            <p className="text-sm font-bold text-gray-800">{factory.sub}</p>
            <p className="text-sm text-gray-700">{factory.text}</p>
            {factory.counts && (
              <ul className="mt-1 space-y-0.5 text-xs text-gray-600">
                <li>Open pull requests: {factory.counts.openPrs}</li>
                <li>Open issues labelled kiro: {factory.counts.kiroIssues}</li>
                <li>Running or queued Actions runs: {factory.counts.runningRuns}</li>
                {factory.lastActivityAt > 0 && <li>Last activity: {sinceText(factory.lastActivityAt, factory.checkedAt || factory.lastActivityAt)}</li>}
              </ul>
            )}
            {factory.checkedAt > 0 && (
              <p className="mt-1 text-xs text-gray-500">
                Checked at {new Date(factory.checkedAt).toISOString().slice(11, 16)} UTC{factory.stale ? ' (GitHub could not be read, this is the last good answer)' : ''}.
              </p>
            )}
          </>
        )}
        <a className="mt-2 inline-block text-sm text-violet-700 underline" href={svc.docUrl} target="_blank" rel="noopener noreferrer">
          Official documentation
        </a>
      </section>
    )
  }
  const k = slug ? kiroBySlug(slug) : undefined
  if (!k) {
    return <p className="text-sm text-gray-500">Click a Kiro to see its role, or a tile in the cloud to see which AWS service runs this world.</p>
  }
  return (
    <section className="rounded-xl border border-violet-200 bg-white p-4 shadow-sm" aria-live="polite">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-bold text-violet-900">{k.name}</h2>
        <button className="text-sm text-gray-500 hover:text-gray-800" onClick={onClose} aria-label="Close">✕</button>
      </div>
      <p className="text-sm font-medium text-gray-700">{k.role}</p>
      <p className="mt-1 inline-block rounded-full bg-violet-100 px-2 py-0.5 text-xs text-violet-800">Layer: {k.layer}</p>
      <p className="mt-1 text-sm text-gray-600" data-testid="persona-line">{personaLine(k)}</p>
      <p className="mt-2 text-sm text-gray-700">{k.blurb}</p>
    </section>
  )
}
