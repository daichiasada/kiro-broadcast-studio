import { EVENTS, EVENT_TYPES, type EventType } from '../events'

interface Props {
  busy: boolean
  disabled: boolean
  agencyBusy: boolean
  newsOn: boolean
  onDrill: () => void
  onRun: (type: EventType) => void
  onRunAgent: () => void
}

/** The demo bar: one row of buttons under the status strip (R16.19). The AWS Health list lives on its tile card. */
export function EventPanel({ busy, disabled, agencyBusy, newsOn, onDrill, onRun, onRunAgent }: Props) {
  return (
    <section aria-label="Demo controls" className="flex w-full flex-wrap items-center gap-2">
      <button
        disabled={agencyBusy || disabled}
        onClick={onRunAgent}
        className="rounded-lg bg-orange-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
      >
        Run the trigger now (demo)
      </button>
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
        title="A practice alert from a generic example event. It stops the broadcast for an emergency bulletin."
        className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
      >
        Run a breaking news drill
      </button>
    </section>
  )
}
