import { EVENTS, EVENT_TYPES } from '../events'
import { Icon, type ToolIconId } from './icons'
import type { CityProps } from './types'

interface Tool {
  key: string
  label: string
  icon: ToolIconId
  disabled: boolean
  onClick: () => void
  title?: string
}
interface Category {
  id: 'broadcast' | 'agency' | 'emergency' | 'system'
  label: string
  tools: Tool[]
}

/** The build menu groups the existing actions into categories (R3.2). Same handlers and disabled rules as EventPanel. */
export function buildCategories(a: CityProps['actions']): Category[] {
  return [
    {
      id: 'broadcast',
      label: 'Broadcast',
      tools: EVENT_TYPES.filter((t) => !EVENTS[t].internal).map((t) => ({
        key: t, label: EVENTS[t].label, icon: 'bolt' as const, disabled: a.busy || a.disabled, onClick: () => a.onRun(t),
      })),
    },
    {
      id: 'agency',
      label: 'Agency',
      tools: [{ key: 'agent', label: 'Run the trigger now', icon: 'film', disabled: a.agencyBusy || a.disabled, onClick: a.onRunAgent, title: 'Demo: ask the agency to make a CM now.' }],
    },
    {
      id: 'emergency',
      label: 'Emergency',
      tools: [{
        key: 'drill', label: 'Emergency drill', icon: 'siren', disabled: a.newsOn || a.disabled, onClick: a.onDrill,
        title: 'A practice alert from a generic example event. It stops the broadcast for an emergency bulletin.',
      }],
    },
    {
      id: 'system',
      label: 'System',
      tools: [{ key: 'reset', label: 'Fresh station', icon: 'reset', disabled: false, onClick: a.onResetGuest, title: 'Start over with a fresh guest station.' }],
    },
  ]
}

export function BuildMenu({ actions }: { actions: CityProps['actions'] }) {
  return (
    <nav className="city-build" aria-label="Build menu">
      {buildCategories(actions).map((c) => (
        <div key={c.id} className="city-cat" data-cat={c.id} role="group" aria-label={c.label}>
          <span className="city-cat-label" aria-hidden="true">{c.label}</span>
          <div className="city-tiles">
            {c.tools.map((t) => (
              <button key={t.key} type="button" className="city-tile" data-cat={c.id} data-tool={t.key} disabled={t.disabled} onClick={t.onClick} title={t.title}>
                <Icon id={t.icon} size={26} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </nav>
  )
}
