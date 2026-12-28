import type { SpotSeconds } from '../cmSpot'
import { EVENTS, EVENT_TYPES, type EventType } from '../events'
import type { LogEntry } from '../useEvents'
import { kiroBySlug } from '../catalog'
import type { BeaconState, HealthEvent } from '../health'

interface Props {
  busy: boolean
  disabled: boolean
  log: LogEntry[]
  agencyBusy: boolean
  newsOn: boolean
  health: { state: BeaconState; text: string; events: HealthEvent[] }
  onDrill: () => void
  onRun: (type: EventType) => void
  onRequestCm: (seconds: SpotSeconds) => void
}

export function EventPanel({ busy, disabled, agencyBusy, newsOn, health, onDrill, log, onRun, onRequestCm }: Props) {
  return (
    <section className="w-full rounded-xl border border-violet-200 bg-white p-4 shadow-sm">
      <h2 className="mb-2 text-sm font-bold text-violet-900">Ask the ad agency</h2>
      <div className="flex flex-wrap gap-2">
        {([15, 30] as const).map((sec) => (
          <button
            key={sec}
            disabled={agencyBusy || disabled}
            onClick={() => onRequestCm(sec)}
            className="rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-50"
          >
            Create a {sec}s CM
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-gray-500">The agency makes the CM and delivers it. The station decides when to air it.</p>

      <h2 className="mb-2 mt-4 text-sm font-bold text-violet-900">Trigger an incident</h2>
      <div className="flex flex-wrap gap-2">
        {EVENT_TYPES.filter((t) => !EVENTS[t].internal).map((t) => (
          <button
            key={t}
            disabled={busy || disabled}
            onClick={() => onRun(t)}
            className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
          >
            {EVENTS[t].label}
          </button>
        ))}
        <button
          disabled={newsOn || disabled}
          onClick={onDrill}
          className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
        >
          Run a breaking news drill
        </button>
      </div>
      <p className="mt-1 text-xs text-gray-500">
        The drill stops the broadcast for an emergency bulletin, like a station does for an earthquake. It is a practice alert from a generic example event.
      </p>
      <h3 className="mb-1 mt-3 text-xs font-bold uppercase text-gray-500">AWS Health (public events)</h3>
      <p className="text-sm text-gray-700">{health.text}</p>
      {health.events.length > 0 && (
        <ul className="mt-1 space-y-0.5 text-xs text-gray-600">
          {health.events.slice(0, 4).map((e) => (
            <li key={e.id}>
              {e.regionName || 'Global'} ({e.regionCode || 'global'}) · {e.serviceName}
              {e.startedAt > 0 && <span className="text-gray-400"> · since {new Date(e.startedAt).toISOString().slice(0, 10)}</span>}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-1 text-xs text-gray-500">Only an alert in the home Region (Tokyo) interrupts the broadcast. Events elsewhere are listed, nothing more.</p>
      <h3 className="mb-1 mt-4 text-xs font-bold uppercase text-gray-500">Station log</h3>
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
