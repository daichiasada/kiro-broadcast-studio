import type { SpotSeconds, Update } from './cmSpot'

/** How many times the station runs one CM before retiring it. */
export const MAX_PLAYS = 3

export interface LibCm {
  id: number
  seconds: SpotSeconds
  items: Update[]
  /** How many times it has aired. */
  plays: number
  deliveredAt: number
  /** Who wrote the script: Amazon Bedrock, or the prepared (fixed) copy. */
  copy?: 'bedrock' | 'fixed'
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
