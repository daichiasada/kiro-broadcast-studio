// Pond corner of the park right of the station (decoration only, no behaviour, no timers, no flowing water).
// Pure data in SVG units of the town view box. Everything lies on free grass inside the park area, clear of the
// existing trees and bench, the Homes sign, the houses and the other enrichments (park.test.ts checks it).
import { bx, type Box } from './layout'

/** The light green park area drawn by TownGround. */
export const PARK_AREA: Box = bx(850, 250, 330, 190)

/** The pond is an ellipse filling this box; its lighter rim is a wider stroke of the same ellipse. */
export const POND: Box = bx(908, 270, 104, 66)
/** Stroke width of the rim. The stroke is centred on the ellipse edge, so it reaches half this width past POND. */
export const POND_RIM = 5
/** The pond as drawn: POND grown by half the rim stroke on every side. Overlap checks use this box. */
export const POND_DRAWN: Box = { x: POND.x - POND_RIM / 2, y: POND.y - POND_RIM / 2, w: POND.w + POND_RIM, h: POND.h + POND_RIM }

/** A wooden bridge across the middle of the pond. It lies inside the pond box, on the water. */
export const BRIDGE: Box = bx(912, 297, 96, 12)
export const BRIDGE_PLANKS = 12

/** Lily pads and ripple strokes on the water, clear of the bridge. */
export const LILY_PADS: Box[] = [
  bx(934, 278, 12, 8),
  bx(978, 316, 14, 8),
  bx(928, 314, 10, 7),
]
export const RIPPLES: Box[] = [
  bx(962, 280, 20, 6),
  bx(948, 322, 18, 5),
]

/** A round fountain basin with a static spout and water jets. */
export const FOUNTAIN: Box = bx(1062, 326, 36, 36)

/** Reed clumps on both banks of the pond. */
export const REEDS: Box[] = [
  bx(897, 300, 8, 28),
  bx(1015, 312, 8, 24),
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
export const PARK_BENCH: Box = bx(904, 352, 44, 14)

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
