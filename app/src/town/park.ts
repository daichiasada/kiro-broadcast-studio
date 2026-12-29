// Pond corner of the park right of the station (decoration only, no behaviour, no timers, no flowing water).
// Pure data in SVG units of the town view box. Everything lies on free grass inside the park area, clear of the
// existing trees and bench, the Homes sign, the houses and the other enrichments (park.test.ts checks it).
import type { Box } from './layout'

/** The light green park area drawn by TownGround. */
export const PARK_AREA: Box = { x: 850, y: 250, w: 330, h: 190 }

/** The pond is an ellipse filling this box; its lighter rim is a wider stroke of the same ellipse. */
export const POND: Box = { x: 908, y: 270, w: 104, h: 66 }
/** Stroke width of the rim. The stroke is centred on the ellipse edge, so it reaches half this width past POND. */
export const POND_RIM = 5
/** The pond as drawn: POND grown by half the rim stroke on every side. Overlap checks use this box. */
export const POND_DRAWN: Box = { x: POND.x - POND_RIM / 2, y: POND.y - POND_RIM / 2, w: POND.w + POND_RIM, h: POND.h + POND_RIM }

/** A wooden bridge across the middle of the pond. It lies inside the pond box, on the water. */
export const BRIDGE: Box = { x: 912, y: 297, w: 96, h: 12 }
export const BRIDGE_PLANKS = 12

/** Lily pads and ripple strokes on the water, clear of the bridge. */
export const LILY_PADS: Box[] = [
  { x: 934, y: 278, w: 12, h: 8 },
  { x: 978, y: 316, w: 14, h: 8 },
  { x: 928, y: 314, w: 10, h: 7 },
]
export const RIPPLES: Box[] = [
  { x: 962, y: 280, w: 20, h: 6 },
  { x: 948, y: 322, w: 18, h: 5 },
]

/** A round fountain basin with a static spout and water jets. */
export const FOUNTAIN: Box = { x: 1062, y: 326, w: 36, h: 36 }

/** Reed clumps on both banks of the pond. */
export const REEDS: Box[] = [
  { x: 897, y: 300, w: 8, h: 28 },
  { x: 1015, y: 312, w: 8, h: 24 },
]

/** Each clump has three stalks at these fractions of its width. Stalk n tops out 6 units lower than stalk n-1 (REED_STEP) and carries a head. */
export const REED_STALKS = [0.2, 0.5, 0.8]
export const REED_STEP = 6
export const REED_HEAD = { w: 3, h: 6 }
export const REED_STALK_STROKE = 1.5
/** The drawn stalks and heads of a clump: the head rects and the stalk lines with their stroke width counted. */
export function reedParts(r: Box): { heads: Box[]; stalks: Box[] } {
  const xs = REED_STALKS.map((f) => r.x + r.w * f)
  return {
    heads: xs.map((x, n) => ({ x: x - REED_HEAD.w / 2, y: r.y + REED_STEP * n, w: REED_HEAD.w, h: REED_HEAD.h })),
    stalks: xs.map((x, n) => ({ x: x - REED_STALK_STROKE / 2, y: r.y + REED_STEP * n, w: REED_STALK_STROKE, h: r.h - REED_STEP * n })),
  }
}

/** A second bench below the pond, facing it. */
export const PARK_BENCH: Box = { x: 904, y: 352, w: 44, h: 14 }

/** Boxes that stand on the grass. The bridge, pads and ripples lie on the pond and are checked against it separately. */
export function parkSolidBoxes(): { id: string; box: Box }[] {
  return [
    { id: 'pond', box: POND_DRAWN },
    { id: 'fountain', box: FOUNTAIN },
    ...REEDS.map((b, i) => ({ id: `reeds${i}`, box: b })),
    { id: 'bench', box: PARK_BENCH },
  ]
}

/** Every box of the park details, for overlap checks. */
export function parkBoxes(): { id: string; box: Box }[] {
  return [
    ...parkSolidBoxes(),
    { id: 'bridge', box: BRIDGE },
    ...LILY_PADS.map((b, i) => ({ id: `pad${i}`, box: b })),
    ...RIPPLES.map((b, i) => ({ id: `ripple${i}`, box: b })),
  ]
}
