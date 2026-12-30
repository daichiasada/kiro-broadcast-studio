import { useCallback, useRef, useState } from 'react'
import { backend, fire } from './backend'
import { KIROS, type KiroState } from './catalog'
import { EVENTS, type EventType, type Line } from './events'
import type { KiroRuntime } from './state/kiroMachine'
import { agentBySlug, type Trace } from './activity'
import { record, recordCall } from './useActivity'

const API_TIMEOUT_MS = 8000
const HOLD_MS = 7000

export interface LogEntry extends Line { source: 'bedrock' | 'fallback'; id: number }
export interface RunOptions {
  /** Id from the curated update list. The server looks it up; free text is never sent. */
  updateId?: string
  payload?: Record<string, unknown>
}

async function fetchLines(type: EventType, updateId?: string): Promise<{ lines: Line[]; source: 'bedrock' | 'fallback'; trace?: Trace }> {
  let trace: Trace | undefined
  try {
    const { data } = await backend().auth.getSession()
    const token = data?.session?.access_token
    if (!token) throw new Error('no session')
    const res = await fetch('/api/react', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ type, ...(updateId ? { updateId } : {}) }),
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    })
    const json = await res.json().catch(() => null)
    trace = json?.trace
    if (!res.ok) throw new Error(`api ${res.status}`)
    if (!Array.isArray(json?.lines)) throw new Error('bad body')
    return { lines: json.lines, source: 'bedrock', trace }
  } catch (e) {
    return { lines: EVENTS[type].fallback, source: 'fallback', trace: trace ?? { error: e instanceof Error ? e.name : 'Error' } }
  }
}

export function useEvents(
  setKiro: (slug: string, patch: Partial<KiroRuntime>) => void,
  setKiroIf: (slug: string, from: KiroState, patch: Partial<KiroRuntime>) => void,
  onSource: (s: 'bedrock' | 'fallback') => void,
) {
  const [bubbles, setBubbles] = useState<Record<string, string>>({})
  const [log, setLog] = useState<LogEntry[]>([])
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const timers = useRef<number[]>([])

  /** Returns false when another event is still playing. */
  const run = useCallback(
    async (type: EventType, opts?: RunOptions): Promise<boolean> => {
      if (busyRef.current) return false
      busyRef.current = true
      setBusy(true)
      timers.current.forEach(clearTimeout)
      timers.current = []
      const ev = EVENTS[type]
      setBubbles({})

      // Move Kiros first so the station reacts instantly, even if the AI is slow.
      // The state each Kiro ends up in during this scene. At the end only those still in it go back to their desk.
      const finalState = new Map<string, KiroState>()
      for (const s of [...ev.steps, ...ev.extras, ...(ev.arrive ?? [])]) finalState.set(s.slug, s.state)
      for (const s of [...ev.steps, ...ev.extras]) setKiro(s.slug, { state: s.state, ...('room' in s && s.room ? { room: s.room } : {}) })
      if (ev.arrive) {
        timers.current.push(
          window.setTimeout(() => ev.arrive!.forEach((s) => setKiro(s.slug, { state: s.state })), 1200),
        )
      }

      for (const s of ev.steps) record(s.slug, 'decision', `Started "${ev.label}": now ${s.state}.`, { ref: type })
      const ins = await backend().from('events').insert({ type, payload: opts?.payload ?? {} }).select('id').single()
      const eventId = (ins.data as { id: number } | null)?.id

      const { lines, source, trace } = await fetchLines(type, opts?.updateId)
      onSource(source)
      const speakers = [...new Set(ev.fallback.map((l) => l.kiro_slug))].filter((s) => agentBySlug(s)?.llm)
      recordCall(speakers, { trace, ok: source === 'bedrock', ref: type, label: ev.label })
      for (const p of ev.extras) record(p.slug, 'conversation', p.message, { text: p.message, source: 'fixed', ref: type })
      for (const l of lines) record(l.kiro_slug, 'conversation', l.message, { text: l.message, source, ref: type })
      setBubbles({
        ...Object.fromEntries(ev.extras.map((p) => [p.slug, p.message])),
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

      // Only the Kiros this event touched go back to their desk, so a CM on air is not disturbed.
      timers.current.push(
        window.setTimeout(() => {
          for (const [slug, state] of finalState) {
            const home = KIROS.find((k) => k.slug === slug)?.homeRoom
            if (home) setKiroIf(slug, state, { state: 'idle', room: home })
          }
          setBubbles({})
          busyRef.current = false
          setBusy(false)
        }, HOLD_MS),
      )
      return true
    },
    [setKiro, setKiroIf, onSource],
  )

  return { bubbles, log, busy, run }
}
