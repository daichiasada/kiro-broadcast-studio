import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { ACTIVITY_AGENTS, ACTIVITY_GROUPS, SHOW_PER_AGENT, agentBySlug, type ActivityRow, type ActivitySource } from '../activity'
import { kiroBySlug } from '../catalog'
import { useActivityRows } from '../useActivity'

export type ActivityTab = 'conversation' | 'actions'
const TABS: { id: ActivityTab; label: string }[] = [
  { id: 'conversation', label: 'Conversation' },
  { id: 'actions', label: 'Actions' },
]

const BADGE: Record<ActivitySource, string> = { bedrock: 'Bedrock', fallback: 'Fallback', fixed: 'Fixed text', system: 'System' }

/** Arrow keys, Home and End move between tabs (R17.3). Returns the new index, or null for other keys. */
export function nextTabIndex(key: string, index: number, count: number): number | null {
  if (key === 'ArrowRight') return (index + 1) % count
  if (key === 'ArrowLeft') return (index - 1 + count) % count
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return null
}

const time = (at: number) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })

function Badge({ source }: { source: ActivitySource }) {
  return <span className="rounded border border-violet-300 bg-violet-50 px-1 text-xs font-semibold text-violet-900">{BADGE[source]}</span>
}

function Disclosure({ prompt, reply }: { prompt?: ActivityRow; reply?: ActivityRow }) {
  const source = (reply ?? prompt)!.source
  return (
    <details className="mt-1 rounded border border-gray-200 bg-gray-50 p-1">
      <summary className="cursor-pointer text-xs font-semibold text-violet-900">Show prompt / reply</summary>
      <p className="mt-1 text-xs text-gray-700"><Badge source={source} />{' '}{(prompt?.detail?.truncated || reply?.detail?.truncated) && <span className="font-semibold">Shortened</span>}</p>
      <p className="mt-1 text-xs font-semibold text-gray-700">Prompt</p>
      <pre className="whitespace-pre-wrap break-words text-xs text-gray-800">{prompt?.detail?.text ?? 'Earlier part removed'}</pre>
      {reply ? (
        <>
          <p className="mt-1 text-xs font-semibold text-gray-700">Reply</p>
          <pre className="whitespace-pre-wrap break-words text-xs text-gray-800">{reply.detail?.text ?? ''}</pre>
        </>
      ) : (
        <p className="mt-1 text-xs text-gray-700">No valid reply was used.</p>
      )}
    </details>
  )
}

function Actions({ rows }: { rows: ActivityRow[] }) {
  const items: React.ReactNode[] = []
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    if (r.kind === 'llm_reply') continue // shown with its prompt
    if (r.kind === 'llm_prompt') {
      const next = rows[i + 1]
      const reply = next && next.kind === 'llm_reply' && next.ref === r.ref ? next : undefined
      items.push(<li key={r.id} className="border-b border-gray-100 py-1"><Disclosure prompt={r} reply={reply} /></li>)
      continue
    }
    items.push(
      <li key={r.id} data-row={r.kind} className="border-b border-gray-100 py-1 text-xs text-gray-800">
        <span className="text-gray-600">{time(r.at)}</span>{' '}
        <span className="font-semibold">{r.kind === 'error' ? 'Error' : r.kind === 'api_call' ? 'Call' : 'Decision'}</span>{' '}
        {r.summary} <Badge source={r.source} />
        {r.kind === 'api_call' && r.detail?.latency_ms !== undefined && <span className="text-gray-600"> {r.detail.latency_ms} ms</span>}
        {r.detail?.text && <span className="block text-gray-600">{r.detail.text}</span>}
      </li>,
    )
  }
  return <ul aria-live="off" className="m-0 list-none p-0">{items}</ul>
}

function Conversation({ rows, speaker }: { rows: ActivityRow[]; speaker: string }) {
  return (
    <ul aria-live="off" className="m-0 list-none p-0">
      {rows.map((r) => (
        <li key={r.id} data-row="conversation" className="border-b border-gray-100 py-1 text-xs text-gray-800">
          <span className="font-semibold">{speaker}</span> <span className="text-gray-600">{time(r.at)}</span> <Badge source={r.source} />
          <span className="block">{r.detail?.text ?? r.summary}</span>
        </li>
      ))}
    </ul>
  )
}

interface ViewProps {
  rows: Record<string, ActivityRow[]>
  agent: string
  tab: ActivityTab
  onAgent: (slug: string) => void
  onTab: (t: ActivityTab) => void
  onClose: () => void
}

/** The open panel (R17.1 to R17.3, R17.15 to R17.19, R17.22). Pure of state so it can be tested. */
export function ActivityView({ rows, agent, tab, onAgent, onTab, onClose }: ViewProps) {
  const uid = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    headingRef.current?.focus()
  }, [])
  const def = agentBySlug(agent) ?? ACTIVITY_AGENTS[0]
  const name = kiroBySlug(def.slug)?.name ?? def.slug
  const mine = (rows[def.slug] ?? []).slice(-SHOW_PER_AGENT)
  const convo = mine.filter((r) => r.kind === 'conversation')
  const actions = mine.filter((r) => r.kind !== 'conversation')
  const shown = tab === 'conversation' ? convo : actions

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = nextTabIndex(e.key, i, TABS.length)
    if (n === null) return
    e.preventDefault()
    onTab(TABS[n].id)
    document.getElementById(`${uid}-tab-${TABS[n].id}`)?.focus()
  }

  return (
    <section
      data-activity
      aria-labelledby={`${uid}-h`}
      className="fixed inset-x-0 bottom-0 z-30 max-h-[90vh] overflow-y-auto border-t border-violet-200 bg-white p-3 text-gray-900 shadow-xl lg:inset-y-0 lg:left-auto lg:right-0 lg:max-h-none lg:w-[520px] lg:border-l lg:border-t-0"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 id={`${uid}-h`} ref={headingRef} tabIndex={-1} className="text-base font-bold text-violet-900">Activity</h2>
        <button type="button" onClick={onClose} aria-label="Close activity" className="min-h-6 min-w-6 rounded px-2 text-sm text-gray-700 hover:text-gray-900">✕</button>
      </div>
      <p className="text-xs text-gray-700">Activity of the Kiros in your own station. Nothing here is shared with other guests.</p>
      <p className="text-xs text-gray-700">This history lives in this page only. It clears when you reload.</p>

      <div className="mt-2 grid gap-2 lg:grid-cols-[170px_minmax(0,1fr)]">
        <nav aria-label="Agents" className="flex flex-wrap gap-x-3 gap-y-1 lg:block">
          {ACTIVITY_GROUPS.map((g) => (
            <div key={g} className="mb-1">
              <h3 className="text-xs font-bold uppercase text-gray-700">{g}</h3>
              <div className="flex flex-wrap gap-1 lg:block">
                {ACTIVITY_AGENTS.filter((a) => a.group === g).map((a) => (
                  <button
                    key={a.slug}
                    type="button"
                    data-agent={a.slug}
                    aria-pressed={a.slug === def.slug}
                    onClick={() => onAgent(a.slug)}
                    className={`min-h-6 rounded border px-2 py-0.5 text-left text-xs lg:mb-1 lg:block lg:w-full ${a.slug === def.slug ? 'border-violet-700 bg-violet-100 font-bold text-violet-900' : 'border-gray-300 bg-white text-gray-800'}`}
                  >
                    {kiroBySlug(a.slug)?.name ?? a.slug}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="min-w-0">
          <h3 className="text-sm font-bold text-gray-900">{name}</h3>
          <p className="text-xs text-gray-700">{def.shows}</p>
          <div role="tablist" aria-label={`${name} views`} className="mt-1 flex gap-1">
            {TABS.map((t, i) => (
              <button
                key={t.id}
                id={`${uid}-tab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                aria-controls={`${uid}-panel`}
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => onTab(t.id)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={`min-h-6 rounded-t border px-3 py-0.5 text-xs ${tab === t.id ? 'border-violet-700 bg-violet-100 font-bold text-violet-900' : 'border-gray-300 bg-white text-gray-800'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${tab}`} className="rounded-b border border-gray-200 p-2">
            {shown.length === 0 ? (
              <p data-empty className="text-xs text-gray-700">Nothing yet. {def.trigger}</p>
            ) : tab === 'conversation' ? (
              <Conversation rows={shown} speaker={name} />
            ) : (
              <Actions rows={shown} />
            )}
            {!def.llm && tab === 'actions' && <p className="mt-1 text-xs text-gray-700">{name} makes no Bedrock call, so there is no prompt or reply here.</p>}
          </div>
        </div>
      </div>
    </section>
  )
}

/** The "Activity" button and its panel (non-modal, like the info sheet). Focus goes to the heading on open and back to the button on Esc or close. */
export function ActivityPanel() {
  const [open, setOpen] = useState(false)
  const [agent, setAgent] = useState('gateway')
  const [tab, setTab] = useState<ActivityTab>('conversation')
  const rows = useActivityRows()
  const button = useRef<HTMLButtonElement>(null)

  const close = () => {
    setOpen(false)
    button.current?.focus()
  }
  const closeRef = useRef(close)
  useEffect(() => {
    closeRef.current = close
  })
  useEffect(() => {
    if (!open) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="mt-1">
      <button
        ref={button}
        type="button"
        data-activity-open
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        className="min-h-6 rounded border border-violet-300 bg-white px-3 py-1 text-xs font-semibold text-violet-900"
      >
        Activity
      </button>
      {open && <ActivityView rows={rows} agent={agent} tab={tab} onAgent={setAgent} onTab={setTab} onClose={close} />}
    </div>
  )
}
