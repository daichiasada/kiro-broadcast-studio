// Street details of the town (decoration only, no behaviour, no timers): a bus stop, benches, trash cans,
// short fences and street trees. Pure data in SVG units of the town view box. Every prop stands on free ground
// (grass or the edge of the view), off the streets, and clear of the buildings, the houses, the tower, the On air
// sign, the Kiro hit boxes, the facades, the roof props, the scenery and the existing ground props (street.test.ts checks it).
import type { Box } from './layout'

/** A bus stop in the top right corner: a shelter with a bench under its roof, and a sign post next to it. */
export const BUS_STOP: { shelter: Box; roof: Box; bench: Box; sign: Box; signPlate: Box } = {
  shelter: { x: 1100, y: 196, w: 60, h: 40 },
  roof: { x: 1100, y: 196, w: 60, h: 8 },
  bench: { x: 1110, y: 222, w: 40, h: 8 },
  sign: { x: 1170, y: 198, w: 14, h: 38 },
  signPlate: { x: 1166, y: 198, w: 22, h: 14 },
}

/** Park benches on grass: one above the flower beds on the left, two between the park and the houses. */
export const STREET_BENCHES: Box[] = [
  { x: 50, y: 186, w: 44, h: 14 },
  { x: 960, y: 450, w: 44, h: 14 },
  { x: 1100, y: 450, w: 44, h: 14 },
]

/** Trash cans, each beside a bench or the bus stop, plus one on the left edge. */
export const TRASH_CANS: Box[] = [
  { x: 1188, y: 220, w: 10, h: 16 },
  { x: 36, y: 184, w: 10, h: 16 },
  { x: 946, y: 448, w: 10, h: 16 },
  { x: 1150, y: 448, w: 10, h: 16 },
  { x: 8, y: 300, w: 12, h: 16 },
]

/** Short fences below the main street. Each one is `posts` posts joined by two rails. */
export interface Fence { box: Box; posts: number }
export const FENCES: Fence[] = [
  { box: { x: 20, y: 704, w: 140, h: 12 }, posts: 8 },
  { box: { x: 520, y: 704, w: 160, h: 12 }, posts: 9 },
  { box: { x: 1000, y: 704, w: 160, h: 12 }, posts: 9 },
]

/** Small street trees on the left edge of the view, beside the two company buildings. */
export const TREE_W = 24
export const TREE_H = 34
export const STREET_TREES: Box[] = [262, 400, 520, 590].map((y) => ({ x: 3, y, w: TREE_W, h: TREE_H }))

/** Every box of the street details, for overlap checks. */
export function streetBoxes(): { id: string; box: Box }[] {
  return [
    { id: 'bus-shelter', box: BUS_STOP.shelter },
    { id: 'bus-sign', box: { x: BUS_STOP.signPlate.x, y: BUS_STOP.sign.y, w: BUS_STOP.signPlate.w, h: BUS_STOP.sign.h } },
    ...STREET_BENCHES.map((b, i) => ({ id: `bench${i}`, box: b })),
    ...TRASH_CANS.map((b, i) => ({ id: `can${i}`, box: b })),
    ...FENCES.map((f, i) => ({ id: `fence${i}`, box: f.box })),
    ...STREET_TREES.map((b, i) => ({ id: `tree${i}`, box: b })),
  ]
}
