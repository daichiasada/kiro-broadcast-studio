import type { Block } from '../useChannel'

export type Signal = 'on' | 'news' | 'off'

/** The rings flicker once at the start of the news bulletin, for at least 1 s (R16.4). */
export const FLICKER_MS = 1000
/** One ring cycle is 2 s or more (R16.5), and the town never flashes more than once per second (R16.26). */
export const RING_CYCLE_MS = 2500
/** The rings move for at most 5 s in total, then stay still (R16.5). */
export const RING_BURST_MS = 5000

/**
 * The tower signal for the block on air (R16.3).
 * `_spotPlaying` is true while a CM spot plays inside a break. A break is `on` either way, so it does not change the result; stand-by and "resuming" are always `off`.
 */
export function signalOf(block: Block | null | undefined, _spotPlaying = false): Signal {
  if (!block) return 'off'
  switch (block.type) {
    case 'news':
      return 'news'
    case 'program':
      return 'on'
    case 'break':
      return 'on'
    default:
      return 'off'
  }
}

const LABELS: Record<Signal, string> = {
  on: 'Radio tower, on air',
  news: 'Radio tower, breaking news',
  off: 'Radio tower, off air',
}

/** The words for the tower's `aria-label` (R16.3). */
export function signalLabel(signal: Signal): string {
  return LABELS[signal]
}
