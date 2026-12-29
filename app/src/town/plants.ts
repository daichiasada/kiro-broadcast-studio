// Static plants in free ground space (decoration only, no behaviour, no timers, no growing or swaying).
// Pure data in SVG units of the town view box: flower beds, low hedges, planters and shrubs. They stand on free
// grass beside the Homes houses, in the park corners, at the west end of the top band and along the bottom
// grass edge, clear of the buildings, houses, labels, streets, tower, On air sign, Kiro hit boxes, the existing
// trees and benches, the other enrichments and each other (plants.test.ts checks it).
import type { Box } from './layout'

export type PlantKind = 'bed' | 'hedge' | 'planter' | 'shrub'
/** `tone` picks the first bloom colour of a bed or planter from the palette (modulo its length). */
export interface Plant { kind: PlantKind; box: Box; tone?: number }

export const PLANTS: Plant[] = [
  // Beside the Homes houses: a long hedge on the right edge, shrubs on the west gap, pots between the houses.
  { kind: 'hedge', box: { x: 1184, y: 500, w: 12, h: 60 } },
  { kind: 'shrub', box: { x: 1182, y: 574, w: 16, h: 16 } },
  { kind: 'hedge', box: { x: 1184, y: 604, w: 12, h: 40 } },
  { kind: 'shrub', box: { x: 834, y: 584, w: 14, h: 14 } },
  { kind: 'shrub', box: { x: 834, y: 518, w: 14, h: 14 } },
  { kind: 'shrub', box: { x: 834, y: 628, w: 14, h: 14 } },
  { kind: 'planter', box: { x: 961, y: 634, w: 8, h: 14 }, tone: 0 },
  { kind: 'planter', box: { x: 1071, y: 634, w: 8, h: 14 }, tone: 2 },
  // Park corners.
  { kind: 'shrub', box: { x: 856, y: 256, w: 26, h: 22 } },
  { kind: 'bed', box: { x: 1144, y: 262, w: 30, h: 12 }, tone: 1 },
  { kind: 'shrub', box: { x: 1150, y: 282, w: 22, h: 18 } },
  { kind: 'hedge', box: { x: 1104, y: 420, w: 64, h: 12 } },
  { kind: 'bed', box: { x: 890, y: 420, w: 50, h: 12 }, tone: 3 },
  // West end of the top band, and the top left corner.
  { kind: 'hedge', box: { x: 352, y: 208, w: 24, h: 14 } },
  { kind: 'shrub', box: { x: 6, y: 208, w: 24, h: 22 } },
  // Left edge below the production company.
  { kind: 'hedge', box: { x: 4, y: 636, w: 24, h: 14 } },
  // Bottom grass edge below the main street.
  { kind: 'hedge', box: { x: 776, y: 706, w: 50, h: 12 } },
  { kind: 'hedge', box: { x: 856, y: 706, w: 40, h: 12 } },
  { kind: 'planter', box: { x: 984, y: 704, w: 10, h: 14 }, tone: 4 },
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
