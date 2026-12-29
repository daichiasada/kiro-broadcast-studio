// Street details of the town (decoration only, no behaviour, no timers): a bus stop, benches, trash cans,
// short fences and street trees. Pure data in SVG units of the town view box. Every prop stands on free ground
// (grass or the edge of the view), off the streets, and clear of the buildings, the houses, the tower, the On air
// sign, the Kiro hit boxes, the facades, the roof props, the scenery and the existing ground props (street.test.ts checks it).
import { bx, type Box } from './layout'

/** A bus stop in the top right corner: a shelter with a bench under its roof, and a sign post next to it. */
export const BUS_STOP: { shelter: Box; roof: Box; bench: Box; sign: Box; signPlate: Box } = {
  shelter: bx(1100, 196, 60, 40),
  roof: bx(1100, 196, 60, 8),
  bench: bx(1110, 222, 40, 8),
  sign: bx(1170, 198, 14, 38),
  signPlate: bx(1166, 198, 22, 14),
}

/** Park benches on grass: one above the flower beds on the left, two between the park and the houses. */
export const STREET_BENCHES: Box[] = [
  bx(50, 186, 44, 14),
  bx(960, 450, 44, 14),
  bx(1100, 450, 44, 14),
]

/** Trash cans, each beside a bench or the bus stop, plus one on the left edge. */
export const TRASH_CANS: Box[] = [
  bx(1188, 220, 10, 16),
  bx(36, 184, 10, 16),
  bx(946, 448, 10, 16),
  bx(1150, 448, 10, 16),
  bx(8, 300, 12, 16),
]

/** Short fences below the main street. Each one is `posts` posts joined by two rails. */
export interface Fence { box: Box; posts: number }
export const FENCES: Fence[] = [
  { box: bx(20, 704, 140, 12), posts: 8 },
  { box: bx(520, 704, 160, 12), posts: 9 },
  { box: bx(1000, 704, 160, 12), posts: 9 },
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
