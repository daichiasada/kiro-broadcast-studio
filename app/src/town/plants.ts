// Static plants in free ground space (decoration only, no behaviour, no timers, no growing or swaying).
// Pure data in SVG units of the town view box: flower beds, low hedges, planters and shrubs. They stand on free
// grass beside the Homes houses, in the park corners, at the west end of the top band and along the bottom
// grass edge, clear of the buildings, houses, labels, streets, tower, On air sign, Kiro hit boxes, the existing
// trees and benches, the other enrichments and each other (plants.test.ts checks it).
import { bx, type Box } from './layout'

export type PlantKind = 'bed' | 'hedge' | 'planter' | 'shrub'
/** `tone` picks the first bloom colour of a bed or planter from the palette (modulo its length). */
export interface Plant { kind: PlantKind; box: Box; tone?: number }

export const PLANTS: Plant[] = [
  // Beside the Homes houses: a long hedge on the right edge, shrubs on the west gap, pots between the houses.
  { kind: 'hedge', box: bx(1184, 500, 12, 60) },
  { kind: 'shrub', box: bx(1182, 574, 16, 16) },
  { kind: 'hedge', box: bx(1184, 604, 12, 40) },
  { kind: 'shrub', box: bx(834, 584, 14, 14) },
  { kind: 'shrub', box: bx(834, 518, 14, 14) },
  { kind: 'shrub', box: bx(834, 628, 14, 14) },
  { kind: 'planter', box: bx(961, 634, 8, 14), tone: 0 },
  { kind: 'planter', box: bx(1071, 634, 8, 14), tone: 2 },
  // Park corners.
  { kind: 'shrub', box: bx(856, 256, 26, 22) },
  { kind: 'bed', box: bx(1144, 262, 30, 12), tone: 1 },
  { kind: 'shrub', box: bx(1150, 282, 22, 18) },
  { kind: 'hedge', box: bx(1104, 420, 64, 12) },
  { kind: 'bed', box: bx(890, 420, 50, 12), tone: 3 },
  // West end of the top band, and the top left corner.
  { kind: 'hedge', box: bx(352, 208, 24, 14) },
  { kind: 'shrub', box: bx(6, 208, 24, 22) },
  // Left edge below the production company.
  { kind: 'hedge', box: bx(4, 636, 24, 14) },
  // Bottom grass edge below the main street.
  { kind: 'hedge', box: bx(776, 706, 50, 12) },
  { kind: 'hedge', box: bx(856, 706, 40, 12) },
  { kind: 'planter', box: bx(984, 704, 10, 14), tone: 4 },
]

/** Blooms of a bed or planter as fractions of its box (x, y), drawn as dots. */
export const BED_DOTS = 5
export const BLOOM_R = 2

/** Centers of the bloom dots of a bed: one row along the middle of the soil strip. */
export function bedDots(b: Box): { x: number; y: number }[] {
  return Array.from({ length: BED_DOTS }, (_, i) => ({ x: b.x + (b.w * (i + 0.5)) / BED_DOTS, y: b.y + b.h / 2 }))
}

/** The three circles of a shrub, as fractions of its box (cx, cy, r in units of the smaller side). */
export const SHRUB_BLOBS: [number, number, number][] = [[0.3, 0.6, 0.3], [0.7, 0.6, 0.3], [0.5, 0.35, 0.33]]

/** Circle (cx, cy, r) of a shrub blob; it always stays inside the box. */
export function shrubBlob(b: Box, [fx, fy, fr]: [number, number, number]): { cx: number; cy: number; r: number } {
  return { cx: b.x + b.w * fx, cy: b.y + b.h * fy, r: Math.min(b.w, b.h) * fr }
}

/** Height of the clay pot of a planter: the lower part of its box. The plant grows from the upper part. */
export const potHeight = (b: Box): number => Math.round(b.h * 0.5)

/** Every box of the plants, for overlap checks. */
export function plantBoxes(): { id: string; box: Box }[] {
  return PLANTS.map((p, i) => ({ id: `${p.kind}${i}`, box: p.box }))
}
