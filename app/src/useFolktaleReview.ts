import { useCallback, useEffect, useState } from 'react'
import { backend } from './backend'
import { isActive, loadReview, type ReviewState } from './folktaleReview'

export const POLL_MS = 10_000

export async function sessionToken(): Promise<string | null> {
  try {
    const { data } = await backend().auth.getSession()
    return data?.session?.access_token ?? null
  } catch {
    return null
  }
}

/** Loads the review body. Polls every 10 s only while the job is queued or running. */
export function useFolktaleReview(workId: string): { state: ReviewState; refresh: () => void } {
  const [state, setState] = useState<ReviewState>({ status: 'loading' })
  const [tick, setTick] = useState(0)
  const refresh = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    const ctl = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    void (async () => {
      const next = await loadReview(await sessionToken(), workId, fetch, ctl.signal)
      if (ctl.signal.aborted) return
      setState(next)
      if (next.status === 'ready' && isActive(next.review.job)) timer = setTimeout(refresh, POLL_MS)
    })()
    return () => { ctl.abort(); if (timer) clearTimeout(timer) }
  }, [workId, tick, refresh])

  return { state, refresh }
}
