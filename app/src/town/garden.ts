// Ivy, door planters, front gardens and hedge segments (decoration only, no behaviour, no timers, no growing or swaying).
// Pure data in SVG units of the town view box. Ivy climbs the outer wall edges of the buildings and houses, planters stand
// beside the doors, flower beds lie in front of the three homes and short hedges stand on free ground. Every item stays
// clear of text, label cards, windows, doors, Kiro hit boxes, streets, crosswalks and the other decorations (garden.test.ts checks it).
import { bx, type Box } from './layout'
import type { Plant } from './plants'

/** Beds, hedges and planters are drawn like the ones of plants.ts. Ivy is a vine with leaves along a narrow box. */
export type GardenKind = 'ivy' | Plant['kind']
export interface GardenItem { kind: GardenKind; box: Box; tone?: number }

export const GARDEN: GardenItem[] = [
  // Ivy on the outer wall edges: agency, production company, station and the houses.
  { kind: 'ivy', box: bx(26, 310, 8, 88) },
  { kind: 'ivy', box: bx(22, 478, 8, 40) },
  { kind: 'ivy', box: bx(26, 556, 8, 32) },
  { kind: 'ivy', box: bx(266, 310, 8, 26) },
  { kind: 'ivy', box: bx(266, 342, 8, 24) },
  { kind: 'ivy', box: bx(266, 530, 8, 18) },
  { kind: 'ivy', box: bx(266, 554, 8, 32) },
  { kind: 'ivy', box: bx(342, 368, 8, 50) },
  { kind: 'ivy', box: bx(770, 376, 8, 22) },
  { kind: 'ivy', box: bx(770, 410, 8, 28) },
  { kind: 'ivy', box: bx(770, 582, 8, 36) },
  { kind: 'ivy', box: bx(852, 502, 8, 42) },
  { kind: 'ivy', box: bx(960, 504, 8, 60) },
  { kind: 'ivy', box: bx(1070, 504, 8, 60) },
  { kind: 'ivy', box: bx(1176, 502, 8, 38) },
  // Planters beside the doors.
  { kind: 'planter', box: bx(252, 441, 10, 12), tone: 1 },
  { kind: 'planter', box: bx(281, 636, 9, 14), tone: 3 },
  { kind: 'planter', box: bx(338, 636, 10, 14), tone: 0 },
  // Front gardens of the three homes.
  { kind: 'bed', box: bx(866, 650, 36, 7), tone: 0 },
  { kind: 'bed', box: bx(978, 650, 84, 7), tone: 2 },
  { kind: 'bed', box: bx(1088, 650, 84, 7), tone: 4 },
  // Hedge segments in free ground.
  { kind: 'hedge', box: bx(254, 192, 30, 9) },
  { kind: 'hedge', box: bx(1090, 236, 30, 9) },
  { kind: 'hedge', box: bx(882, 366, 30, 9) },
  { kind: 'hedge', box: bx(1102, 308, 30, 9) },
  { kind: 'hedge', box: bx(1016, 274, 30, 9) },
  { kind: 'hedge', box: bx(830, 642, 30, 9) },
]

/** Spacing of the leaves along a vine and their radius. Leaves alternate left and right of the vine inside the box. */
export const IVY_STEP = 7
export const LEAF_R = 2.4

/** Centers of the leaves of an ivy box: from the top down, alternating sides. Each leaf stays inside the box. */
export function ivyLeaves(b: Box): { x: number; y: number }[] {
  const n = Math.max(1, Math.floor((b.h - 2 * LEAF_R) / IVY_STEP) + 1)
  return Array.from({ length: n }, (_, i) => ({ x: b.x + (i % 2 ? b.w - LEAF_R - 0.5 : LEAF_R + 0.5), y: b.y + LEAF_R + i * IVY_STEP }))
}

/** Every box of the garden, for overlap checks. */
export const gardenBoxes = (): { id: string; box: Box }[] => GARDEN.map((g, i) => ({ id: `${g.kind}${i}`, box: g.box }))
