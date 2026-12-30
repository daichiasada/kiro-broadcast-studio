// Pure timing and picking rules for the alive behaviour (R15.9 to R15.12, R15.15). No React, no clock reads.
// The caller passes the random source, so tests can pin it.
import type { KiroState } from './catalog'

export const BLINK_MIN_MS = 2500
export const BLINK_MAX_MS = 6000
export const BLINK_HOLD_MS = 150
export const HABIT_MIN_MS = 10000
export const HABIT_MAX_MS = 25000
export const HABIT_MS = 1200
export const HABIT_STEP_MS = 100
export const AMBIENT_MIN_MS = 12000
export const AMBIENT_MAX_MS = 25000
export const AMBIENT_SHOW_MS = 5000

export type Rng = () => number

const between = (min: number, max: number, rng: Rng) => Math.round(min + rng() * (max - min))

export const nextBlinkMs = (rng: Rng) => between(BLINK_MIN_MS, BLINK_MAX_MS, rng)
export const nextHabitMs = (rng: Rng) => between(HABIT_MIN_MS, HABIT_MAX_MS, rng)
export const nextAmbientMs = (rng: Rng) => between(AMBIENT_MIN_MS, AMBIENT_MAX_MS, rng)

export interface AmbientBubble { slug: string; line: string }

export interface PickInput {
  kiros: { slug: string; smallTalk: string[] }[]
  /** Event bubbles (cm, production, events). */
  bubbles: Record<string, string>
  states: Record<string, KiroState>
  /** True during breaking news and until its all-clear bubble is gone. */
  quiet: boolean
  /** The ambient bubble on screen now, if any. At most one at a time. */
  current?: AmbientBubble | null
  /** The last line each Kiro said. */
  lastLine: Record<string, string>
}

/** Picks one idle Kiro without a bubble and one of its lines, or null. */
export function pickAmbient({ kiros, bubbles, states, quiet, current, lastLine }: PickInput, rng: Rng): AmbientBubble | null {
  if (quiet || current) return null
  const idle = kiros.filter((k) => states[k.slug] === 'idle' && !bubbles[k.slug] && k.smallTalk.length > 0)
  if (idle.length === 0) return null
  const k = idle[Math.min(idle.length - 1, Math.floor(rng() * idle.length))]
  const lines = k.smallTalk.length > 1 ? k.smallTalk.filter((l) => l !== lastLine[k.slug]) : k.smallTalk
  return { slug: k.slug, line: lines[Math.min(lines.length - 1, Math.floor(rng() * lines.length))] }
}

/** The bubble to show for a Kiro. An event bubble always wins over an ambient one. */
export function bubbleFor(
  slug: string,
  bubbles: Record<string, string>,
  ambient: AmbientBubble | null,
): { text: string; ambient: boolean } | null {
  if (bubbles[slug]) return { text: bubbles[slug], ambient: false }
  if (ambient && ambient.slug === slug) return { text: ambient.line, ambient: true }
  return null
}
