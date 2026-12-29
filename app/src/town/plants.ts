// Potted plants beside the entrances (decoration only, no behaviour, no timers, no growing or swaying).
// Pure data in SVG units of the town view box: one 14 x 22 pot (SIZE.plant) beside the door of each company building,
// standing on the strip between the building wall and the west street. The rest of the greenery are the trees of
// layout.ts. Every pot stays clear of the buildings, streets, lamps, doors, delivery points and the Kiro hit boxes
// (plants.test.ts checks it).
import { bx, type Box } from './layout'
import { SIZE } from './style'

export interface Plant { box: Box }

export const PLANTS: Plant[] = [
  { box: bx(272, 418, SIZE.plant.w, SIZE.plant.h) },
  { box: bx(272, 628, SIZE.plant.w, SIZE.plant.h) },
]

/** Height of the clay pot: the lower part of the box. The leaves grow from the upper part. */
export const potHeight = (b: Box): number => Math.round(b.h * 0.5)

/** Every box of the plants, for overlap checks. */
export function plantBoxes(): { id: string; box: Box }[] {
  return PLANTS.map((p, i) => ({ id: `pot${i}`, box: p.box }))
}
