import { useCallback, useEffect, useRef, useState } from 'react'
import { backend } from './backend'
import { isHomeAlert, type HealthEvent } from './health'
import { cleanTitle } from './activity'
import { record } from './useActivity'

const POLL_MS = 60_000

export type HealthStatus = 'checking' | 'ok' | 'offline'

/** Polls the server for AWS Health public events. A new home-Region alert calls onHomeAlert once. */
export function useHealth(enabled: boolean, onHomeAlert: (e: HealthEvent) => void) {
  const [status, setStatus] = useState<HealthStatus>('checking')
  const [events, setEvents] = useState<HealthEvent[]>([])
  const [checkedAt, setCheckedAt] = useState(0)
  const seen = useRef(new Set<string>())
  const offline = useRef(false)
  const cb = useRef(onHomeAlert)
  cb.current = onHomeAlert

  const poll = useCallback(async () => {
    try {
      const { data } = await backend().auth.getSession()
      const token = data?.session?.access_token
      if (!token) throw new Error('no session')
      const res = await fetch('/api/health', { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000) })
      if (!res.ok) throw new Error(`health ${res.status}`)
      const json = await res.json()
      const list: HealthEvent[] = Array.isArray(json.events) ? json.events : []
      setEvents(list)
      setStatus('ok')
      offline.current = false
      setCheckedAt(Date.now())
      for (const e of list) {
        if (isHomeAlert(e) && !seen.current.has(e.id)) {
          seen.current.add(e.id)
          record('gateway', 'decision', `AWS Health alert for the home Region: ${cleanTitle(e.headline)}`, { ref: e.id })
          cb.current(e)
        }
      }
    } catch {
      if (!offline.current) record('gateway', 'error', 'AWS Health could not be read. Retrying every minute.')
      offline.current = true
      setStatus('offline')
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    void poll()
    const id = window.setInterval(() => void poll(), POLL_MS)
    return () => clearInterval(id)
  }, [enabled, poll])

  return { status, events, checkedAt }
}
