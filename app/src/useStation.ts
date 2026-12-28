import { useCallback, useEffect, useReducer, useState } from 'react'
import { backend } from './backend'
import { KIROS, type RoomId } from './catalog'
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
  if (!data || data.length === 0) {
    const rows = KIROS.map((k) => ({ slug: k.slug, room: k.homeRoom, state: 'idle' }))
    const ins = await backend().from('kiros').insert(rows)
    if (ins.error) throw new Error(ins.error.message)
    return null
  }
  const loaded: Record<string, KiroRuntime> = {}
  for (const r of data as { slug: string; room: RoomId; state: string }[]) {
    if (isKiroState(r.state)) loaded[r.slug] = { room: r.room, state: r.state }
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
    void backend()
      .from('kiros')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('slug', slug)
  }, [])

  return { station, status, error, retry: boot, setKiro }
}
