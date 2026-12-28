import { useCallback, useRef, useState } from 'react'
import { backend, fire } from './backend'
import { KIROS } from './catalog'
import { buildScenes, pickUpdates, type Scene, type SpotSeconds, type Update } from './cmSpot'
import { EVENTS, type EventType, type Line } from './events'
import type { KiroRuntime } from './state/kiroMachine'

const API_TIMEOUT_MS = 8000
const HOLD_MS = 7000

export interface Spot {
  id: number
  seconds: SpotSeconds
  scenes: Scene[]
  index: number
  playing: boolean
  items: Update[]
}

const CURSOR_KEY = 'kbs.cmCursor'

export interface LogEntry extends Line { source: 'bedrock' | 'fallback'; id: number }

async function fetchLines(type: EventType, updateId?: string): Promise<{ lines: Line[]; source: 'bedrock' | 'fallback' }> {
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
  const [busy, setBusy] = useState(false)
  const [spot, setSpot] = useState<Spot | null>(null)
  const timers = useRef<number[]>([])

  const run = useCallback(
    async (type: EventType, opts?: { seconds?: SpotSeconds }) => {
      if (busy) return
      setBusy(true)
      timers.current.forEach(clearTimeout)
      timers.current = []
      const ev = EVENTS[type]
      setBubbles({})

      // A CM event airs a 15 or 30 second spot about the latest AWS and Kiro updates.
      const seconds = opts?.seconds
      let items: Update[] = []
      if (seconds) {
        const cursor = Number(localStorage.getItem(CURSOR_KEY) ?? 0) || 0
        items = pickUpdates(seconds === 30 ? 3 : 1, cursor)
        localStorage.setItem(CURSOR_KEY, String(cursor + items.length))
        const scenes = buildScenes(seconds, items)
        setSpot({ id: Date.now(), seconds, scenes, index: 0, playing: true, items })
        let t = 0
        scenes.forEach((sc, i) => {
          t += sc.ms
          if (i < scenes.length - 1) {
            timers.current.push(window.setTimeout(() => setSpot((p) => (p ? { ...p, index: i + 1 } : p)), t))
          }
        })
      }
      const holdMs = seconds ? seconds * 1000 : HOLD_MS

      // Move Kiros first so the station reacts instantly, even if the AI is slow.
      for (const s of [...ev.steps, ...ev.extras]) setKiro(s.slug, { state: s.state, ...('room' in s && s.room ? { room: s.room } : {}) })
      if (ev.arrive) {
        timers.current.push(
          window.setTimeout(() => ev.arrive!.forEach((s) => setKiro(s.slug, { state: s.state })), 1200),
        )
      }

      const ins = await backend().from('events').insert({ type, payload: seconds ? { seconds, update_ids: items.map((u) => u.id) } : {} }).select('id').single()
      const eventId = (ins.data as { id: number } | null)?.id

      const { lines, source } = await fetchLines(type, items[0]?.id)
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

      // Speech bubbles fade first. Then everyone goes back to their desk when the scene ends.
      timers.current.push(window.setTimeout(() => setBubbles({}), Math.min(HOLD_MS, holdMs)))
      timers.current.push(
        window.setTimeout(() => {
          for (const k of KIROS) setKiro(k.slug, { state: 'idle', room: k.homeRoom })
          setBubbles({})
          setSpot((p) => (p ? { ...p, playing: false } : p))
          setBusy(false)
        }, holdMs),
      )
    },
    [busy, setKiro],
  )

  return { bubbles, log, busy, run, spot }
}
