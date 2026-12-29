import { backend } from '../backend'
import type { Variant } from './assign'

export type AbEvent = 'exposure' | 'kiro_click' | 'drill_run' | 'panel_open' | 'building_open' | 'switch_variant' | 'time_bucket'
export const TIME_BUCKETS = [10, 30, 60, 180] as const

interface Ctx {
  anon: string
  variant: Variant
}

let ctx: Ctx | null = null
let exposed = false
let timers: number[] = []

export function vwBucket(w: number): 's' | 'm' | 'l' {
  return w < 640 ? 's' : w < 1024 ? 'm' : 'l'
}

/** Short enum-like slug: lowercase, [a-z0-9_:-], at most 40 characters. */
export function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9_:-]/g, '_').slice(0, 40)
}

export function initTracking(c: Ctx): void {
  ctx = c
}

async function send(body: Record<string, unknown>): Promise<void> {
  try {
    const { data } = await backend().auth.getSession()
    const token = data?.session?.access_token
    if (!token) return
    await fetch('/api/ab', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      keepalive: true,
    })
  } catch {
    // Measurement never disturbs the UI.
  }
}

export function track(event: AbEvent, detail?: string, tbucket?: number): void {
  if (!ctx) return
  if (event === 'exposure') {
    if (exposed) return
    exposed = true
  }
  const body = {
    anon: ctx.anon,
    variant: ctx.variant,
    event,
    ...(detail ? { detail: slug(detail) } : {}),
    ...(tbucket ? { tbucket } : {}),
    vw: vwBucket(window.innerWidth),
  }
  void send(body)
}

/** Fires each bucket once, only while the tab is visible. Returns a stop function. */
export function startTimeBuckets(): () => void {
  stopTimeBuckets()
  timers = TIME_BUCKETS.map((s) =>
    window.setTimeout(() => {
      if (document.visibilityState === 'visible') track('time_bucket', undefined, s)
    }, s * 1000),
  )
  return stopTimeBuckets
}

function stopTimeBuckets(): void {
  for (const t of timers) window.clearTimeout(t)
  timers = []
}
