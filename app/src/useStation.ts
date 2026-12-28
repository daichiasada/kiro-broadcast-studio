import { useCallback, useEffect, useReducer, useState } from 'react'
import { backend, fire } from './backend'
import { KIROS, kiroBySlug, type KiroState, type RoomId } from './catalog'
import { ensureGuest } from './guest'
import { initialStation, isKiroState, stationReducer, type KiroRuntime } from './state/kiroMachine'

let inflight: Promise<Record<string, KiroRuntime> | null> | null = null

/** Shared so React StrictMode's double effect cannot sign up or seed twice. */
function loadStation() {
  inflight ??= doLoad().finally(() => {
    inflight = null
  })
  return inflight
}

async function doLoad(): Promise<Record<string, KiroRuntime> | null> {
  // The backend may be asleep: retry a few times with backoff.
  let lastErr: unknown
  for (let i = 0; i < 4; i++) {
    try {
      await ensureGuest()
      lastErr = null
      break
    } catch (e) {
      lastErr = e
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)))
    }
  }
  if (lastErr) throw lastErr

  const { data, error } = await backend().from('kiros').select('slug, room, state')
  if (error) throw new Error(error.message)
  // Seed any Kiro the guest does not have yet (first visit, or Kiros added after they first played).
  const have = new Set((data ?? []).map((r: { slug: string }) => r.slug))
  const missing = KIROS.filter((k) => !have.has(k.slug)).map((k) => ({ slug: k.slug, room: k.homeRoom, state: 'idle' }))
  if (missing.length > 0) {
    const ins = await backend().from('kiros').insert(missing)
    if (ins.error) throw new Error(ins.error.message)
  }
  if (!data || data.length === 0) return null
  const loaded: Record<string, KiroRuntime> = {}
  for (const r of data as { slug: string; room: RoomId; state: string }[]) {
    const home = kiroBySlug(r.slug)?.homeRoom
    if (!home || !isKiroState(r.state)) continue
    // An event is a short scene. If the page was closed mid-scene, send the Kiro back to its desk.
    loaded[r.slug] = { room: home, state: 'idle' }
    if (r.room !== home || r.state !== 'idle') {
      fire(backend().from('kiros').update({ room: home, state: 'idle' }).eq('slug', r.slug))
    }
  }
  return loaded
}

export type Status = 'loading' | 'ready' | 'error'

export function useStation() {
  const [station, dispatch] = useReducer(stationReducer, undefined, initialStation)
  const [status, setStatus] = useState<Status>('loading')
  const [error, setError] = useState<string | null>(null)

  const boot = useCallback(async () => {
    setStatus('loading')
    setError(null)
    try {
      const loaded = await loadStation()
      if (loaded) dispatch({ type: 'load', kiros: loaded })
      setStatus('ready')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error')
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    void boot()
  }, [boot])

  /** Updates a Kiro locally right away and saves it in the background. */
  const setKiro = useCallback((slug: string, patch: Partial<KiroRuntime>) => {
    dispatch({ type: 'set', slug, patch })
    fire(
      backend()
        .from('kiros')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('slug', slug),
    )
  }, [])

  /** Like setKiro, but only if the Kiro is still in state `from` (locally and in the database). */
  const setKiroIf = useCallback((slug: string, from: KiroState, patch: Partial<KiroRuntime>) => {
    dispatch({ type: 'setIf', slug, from, patch })
    fire(
      backend()
        .from('kiros')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('slug', slug)
        .eq('state', from),
    )
  }, [])

  return { station, status, error, retry: boot, setKiro, setKiroIf }
}
