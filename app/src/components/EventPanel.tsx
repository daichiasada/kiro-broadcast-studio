import type { SpotSeconds } from '../cmSpot'
import { EVENTS, EVENT_TYPES, type EventType } from '../events'
import type { LogEntry } from '../useEvents'
import { kiroBySlug } from '../catalog'

interface Props {
  busy: boolean
  disabled: boolean
  log: LogEntry[]
  onRun: (type: EventType, opts?: { seconds?: SpotSeconds }) => void
}

export function EventPanel({ busy, disabled, log, onRun }: Props) {
  return (
    <section className="w-full rounded-xl border border-violet-200 bg-white p-4 shadow-sm">
      <h2 className="mb-2 text-sm font-bold text-violet-900">Trigger an event</h2>
      <div className="flex flex-wrap gap-2">
        {EVENT_TYPES.flatMap((t) =>
          (EVENTS[t].variants ?? [{ label: EVENTS[t].label, seconds: undefined }]).map((v) => (
            <button
              key={`${t}-${v.label}`}
              disabled={busy || disabled}
              onClick={() => onRun(t, v.seconds ? { seconds: v.seconds } : undefined)}
              className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
            >
              {v.label}
            </button>
          )),
        )}
      </div>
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
