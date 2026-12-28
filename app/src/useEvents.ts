import { useCallback, useRef, useState } from 'react'
import { backend, fire } from './backend'
import { KIROS, type PersonState } from './catalog'
import { EVENTS, type EventType, type Line } from './events'
import type { KiroRuntime } from './state/kiroMachine'

const API_TIMEOUT_MS = 8000
const HOLD_MS = 7000

export interface LogEntry extends Line { source: 'bedrock' | 'fallback'; id: number }

async function fetchLines(type: EventType): Promise<{ lines: Line[]; source: 'bedrock' | 'fallback' }> {
  try {
    const { data } = await backend().auth.getSession()
    const token = data?.session?.access_token
    if (!token) throw new Error('no session')
    const res = await fetch('/api/react', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ type }),
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    })
    if (!res.ok) throw new Error(`api ${res.status}`)
    const json = await res.json()
    if (!Array.isArray(json.lines)) throw new Error('bad body')
    return { lines: json.lines, source: 'bedrock' }
  } catch {
    return { lines: EVENTS[type].fallback, source: 'fallback' }
  }
}

export function useEvents(setKiro: (slug: string, patch: Partial<KiroRuntime>) => void) {
  const [bubbles, setBubbles] = useState<Record<string, string>>({})
  const [log, setLog] = useState<LogEntry[]>([])
  const [people, setPeople] = useState<Record<string, PersonState>>({})
  const [busy, setBusy] = useState(false)
  const timers = useRef<number[]>([])

  const run = useCallback(
    async (type: EventType) => {
      if (busy) return
      setBusy(true)
      timers.current.forEach(clearTimeout)
      timers.current = []
      const ev = EVENTS[type]
      setBubbles({})
      setPeople(Object.fromEntries(ev.people.map((p) => [p.slug, p.state])))

      // Move Kiros first so the station reacts instantly, even if the AI is slow.
      for (const s of ev.steps) setKiro(s.slug, { state: s.state, ...(s.room ? { room: s.room } : {}) })
      if (ev.arrive) {
        timers.current.push(
          window.setTimeout(() => ev.arrive!.forEach((s) => setKiro(s.slug, { state: s.state })), 1200),
        )
      }

      const ins = await backend().from('events').insert({ type, payload: {} }).select('id').single()
      const eventId = (ins.data as { id: number } | null)?.id

      const { lines, source } = await fetchLines(type)
      setBubbles({
        ...Object.fromEntries(ev.people.map((p) => [p.slug, p.message])),
        ...Object.fromEntries(lines.map((l) => [l.kiro_slug, l.message])),
      })
      const entries = lines.map((l, i) => ({ ...l, source, id: Date.now() + i }))
      setLog((prev) => [...entries, ...prev].slice(0, 30))
      if (eventId) {
        fire(
          backend().from('kiro_logs').insert(
            lines.map((l) => ({ event_id: eventId, kiro_slug: l.kiro_slug, message: l.message, source })),
          ),
        )
      }

      // After a pause, everyone goes back to their desk.
      timers.current.push(
        window.setTimeout(() => {
          for (const k of KIROS) setKiro(k.slug, { state: 'idle', room: k.homeRoom })
          setBubbles({})
          setPeople({})
          setBusy(false)
        }, HOLD_MS),
      )
    },
    [busy, setKiro],
  )

  return { bubbles, people, log, busy, run }
}
