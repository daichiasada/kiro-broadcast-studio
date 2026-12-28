// Pure helpers for the Kiro figure (R15.6, R15.10): eye shapes and habit poses. No React, no clock, no randomness.
import type { KiroState } from '../catalog'
import type { HabitId, PropId } from '../persona'
import { GHOST_EYES } from './kiroGhost'

export type EyeShapeId = 'normal' | 'focused' | 'happy' | 'wide' | 'closed'

export type EyeGeometry =
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { kind: 'arc'; d: string; width: number }

const normalEyes = (): EyeGeometry[] => GHOST_EYES.map((e) => ({ kind: 'ellipse', ...e }))

/** Eye shape for a Kiro state. A blink closes the eyes, except in the happy state (arcs stay). */
export function eyeShape(state: KiroState, blinking: boolean): { shape: EyeShapeId; eyes: EyeGeometry[] } {
  if (state === 'happy') {
    // Happy arcs: a small hill over each eye position, like the old placeholder.
    const eyes: EyeGeometry[] = GHOST_EYES.map((e) => ({
      kind: 'arc',
      d: `M ${e.cx - e.rx - 1} ${e.cy + 3} Q ${e.cx} ${e.cy - 8} ${e.cx + e.rx + 1} ${e.cy + 3}`,
      width: 3,
    }))
    return { shape: 'happy', eyes }
  }
  if (blinking) {
    return { shape: 'closed', eyes: GHOST_EYES.map((e) => ({ kind: 'ellipse', cx: e.cx, cy: e.cy, rx: e.rx, ry: 1.1 })) }
  }
  if (state === 'alert') {
    return { shape: 'wide', eyes: GHOST_EYES.map((e) => ({ kind: 'ellipse', cx: e.cx, cy: e.cy, rx: e.rx * 1.2, ry: e.ry * 1.25 })) }
  }
  if (state === 'work') {
    return { shape: 'focused', eyes: GHOST_EYES.map((e) => ({ kind: 'ellipse', cx: e.cx, cy: e.cy + 1, rx: e.rx * 1.05, ry: e.ry * 0.6 })) }
  }
  return { shape: 'normal', eyes: normalEyes() }
}

/** Offset (SVG units) and rotation (degrees) of one prop. Each prop decides what its rotation turns. */
export interface PropPose { dx: number; dy: number; rot: number }
export const NEUTRAL_PROP_POSE: PropPose = { dx: 0, dy: 0, rot: 0 }

export interface HabitPose {
  eyeDx: number
  eyeDy: number
  props: Partial<Record<PropId, PropPose>>
}

export const NEUTRAL_HABIT_POSE: HabitPose = { eyeDx: 0, eyeDy: 0, props: {} }

// Round to 2 decimals, and turn -0 into 0, so equal poses give equal markup.
const r = (x: number) => Math.round(x * 100) / 100 + 0
const pose = (dx: number, dy: number, rot: number): PropPose => ({ dx: r(dx), dy: r(dy), rot: r(rot) })

/**
 * Pose of a habit at time t (0..1). Neutral at t=0 and t=1, so a habit starts and ends in the resting pose.
 * Bounds: eyes within 3 and 4 units, props within 20 units and 90 degrees.
 */
export function habitPose(habit: HabitId, t: number): HabitPose {
  if (!(t > 0 && t < 1)) return NEUTRAL_HABIT_POSE
  const e = Math.sin(Math.PI * t) // 0 -> 1 -> 0
  const s2 = Math.sin(2 * Math.PI * t) // 0 -> 1 -> 0 -> -1 -> 0
  switch (habit) {
    case 'check-clipboard':
      return { eyeDx: 0, eyeDy: r(4 * e), props: { clipboard: pose(0, -4 * e, -10 * e) } }
    case 'tune-antenna':
      return { eyeDx: 0, eyeDy: r(-3 * e), props: { antenna: pose(0, 0, 10 * Math.sin(3 * Math.PI * t)) } }
    case 'look-around':
      return { eyeDx: r(-3 * s2), eyeDy: 0, props: {} }
    case 'adjust-headset':
      return { eyeDx: 0, eyeDy: 0, props: { headset: pose(0, -2 * e, 14 * s2) } }
    case 'turn-wrench':
      return { eyeDx: 0, eyeDy: 0, props: { wrench: pose(0, 0, 90 * e) } }
    case 'brush-stroke':
      return { eyeDx: r(2 * e), eyeDy: 0, props: { brush: pose(14 * e, -8 * s2, 20 * s2) } }
    case 'clap':
      // The clapper's rotation opens its top stick, then snaps it shut.
      return { eyeDx: 0, eyeDy: 0, props: { clapper: pose(0, 0, -35 * e) } }
    case 'munch':
      return { eyeDx: 0, eyeDy: r(2 * e), props: { popcorn: pose(-12 * e, -20 * e, 0) } }
    case 'click-remote':
      return { eyeDx: r(2 * e), eyeDy: 0, props: { remote: pose(4 * e, -2 * e, 25 * e) } }
    case 'hug-cushion':
      return { eyeDx: 0, eyeDy: 0, props: { cushion: pose(0, -3 * e, 6 * Math.sin(4 * Math.PI * t)) } }
  }
}
