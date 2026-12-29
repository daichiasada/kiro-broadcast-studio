import { useCallback, useEffect, useState } from 'react'
import { backend } from './backend'
import { parseFactory, type FactoryData, type FactoryStatus } from './factory'

const POLL_MS = 300_000

/** Polls our server (never GitHub directly) for the factory state. The server caches for the same 5 minutes. */
export function useFactory(enabled: boolean) {
  const [status, setStatus] = useState<FactoryStatus>('checking')
  const [data, setData] = useState<FactoryData | null>(null)

  const poll = useCallback(async () => {
    try {
      const { data: s } = await backend().auth.getSession()
      const token = s?.session?.access_token
      if (!token) throw new Error('no session')
      const res = await fetch('/api/factory', { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000) })
      if (!res.ok) throw new Error(`factory ${res.status}`)
      const parsed = parseFactory(await res.json())
      if (!parsed) throw new Error('bad factory answer')
      setData(parsed)
      setStatus('ok')
    } catch {
      setData(null)
      setStatus('offline')
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    void poll()
    const id = window.setInterval(() => void poll(), POLL_MS)
    return () => clearInterval(id)
  }, [enabled, poll])

  return { status, data }
}
