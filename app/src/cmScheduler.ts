import type { SpotSeconds, Update } from './cmSpot'

/** Demo-time constants (real TV works in hours, a demo works in seconds). */
export const MIN_LEAD_MS = 10000
export const GAP_MS = 4000
/** How many times the station runs one CM before retiring it. */
export const MAX_PLAYS = 3

export interface LibCm {
  id: number
  seconds: SpotSeconds
  items: Update[]
  /** How many times it has aired. */
  plays: number
  deliveredAt: number
}

/** At least 10 s from now, and 4 s after the previous CM ends. */
export function nextAirAt(now: number, lastEnd: number) {
  return Math.max(now + MIN_LEAD_MS, lastEnd + GAP_MS)
}

export const isActive = (c: LibCm) => c.plays < MAX_PLAYS

/**
 * The station's choice: the CM that has aired the least, oldest delivery first.
 * It avoids the CM that just aired when any other CM is available.
 */
export function pickNext(library: LibCm[], lastAiredId: number | null): LibCm | null {
  const active = library.filter(isActive)
  if (active.length === 0) return null
  const pool = active.length > 1 ? active.filter((c) => c.id !== lastAiredId) : active
  return [...pool].sort((a, b) => a.plays - b.plays || a.deliveredAt - b.deliveredAt)[0]
}
