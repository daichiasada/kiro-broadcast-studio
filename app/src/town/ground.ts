// Ground details of the town (decoration only, no behaviour, no timers): grass tufts and speckles, two stone-slab
// footpaths, gravel patches and kerb lines along the main street. Pure data in SVG units of the town view box.
// Everything lies on free grass, off the streets (a kerb only touches the edge of a street), and clear of the
// buildings, the houses, the tower, the On air sign, the Kiro hit boxes, the facades, the street props, the roof
// props, the scenery and the existing ground props (ground.test.ts checks it).
import type { Box } from './layout'

/** Size of one grass tuft (three short blades) and of one speckle patch (three dots). */
export const TUFT_W = 12
export const TUFT_H = 8
export const SPECKLE_W = 8
export const SPECKLE_H = 6

const tufts = (pts: [number, number][]): Box[] => pts.map(([x, y]) => ({ x, y, w: TUFT_W, h: TUFT_H }))
const speckles = (pts: [number, number][]): Box[] => pts.map(([x, y]) => ({ x, y, w: SPECKLE_W, h: SPECKLE_H }))

/** Grass tufts on free grass: the top band, the left edge, the gaps beside the streets and below the main street. */
export const TUFTS: Box[] = tufts([
  [120, 186], [200, 188], [260, 184], [840, 188], [900, 186], [1090, 184],
  [6, 340], [6, 372], [8, 500],
  [274, 260], [274, 380], [274, 500], [274, 610],
  [36, 452], [134, 448], [240, 444],
  [334, 300], [334, 420], [334, 540],
  [774, 400], [774, 480], [772, 620],
  [836, 300], [836, 360], [836, 420], [836, 480], [836, 540], [836, 610],
  [500, 708], [760, 706], [840, 708], [900, 710],
])

/** Speckle patches (tiny dots) scattered between the tufts. */
export const SPECKLES: Box[] = speckles([
  [160, 190], [104, 190], [300, 188], [870, 190], [1000, 188],
  [8, 440], [10, 486], [276, 350], [276, 440], [340, 360], [340, 480],
  [776, 440], [838, 330], [838, 570], [688, 708], [1180, 708],
])

/** A footpath is a row of stone slabs. */
export interface Footpath { id: string; slabs: Box[] }
const slabRow = (x: number, y: number, count: number, w: number, h: number, step: number): Box[] =>
  Array.from({ length: count }, (_, i) => ({ x: x + i * step, y, w, h }))

/** One path under the main street between the fences, one along the top band left of the radio tower. */
export const FOOTPATHS: Footpath[] = [
  { id: 'lower', slabs: slabRow(172, 706, 8, 30, 10, 42) },
  { id: 'upper', slabs: slabRow(340, 186, 5, 26, 8, 38) },
]

/** Gravel patches: an ellipse filling the box, with pebbles drawn inside. */
export const GRAVEL: Box[] = [
  { x: 700, y: 706, w: 50, h: 10 },
  { x: 930, y: 706, w: 50, h: 10 },
  { x: 2, y: 462, w: 26, h: 14 },
  { x: 1020, y: 184, w: 50, h: 14 },
]
/** Pebbles of a gravel patch as fractions of its box (x, y). */
export const PEBBLES: [number, number][] = [[0.25, 0.4], [0.45, 0.65], [0.6, 0.35], [0.78, 0.6]]
export const PEBBLE_R = 1.4

/**
 * Kerb lines: thin strips on the grass side of the main street, one above and one below it, split at the
 * west and east streets so they never lie on a street. They touch the street edge exactly.
 */
export const KERB_H = 3
export const KERBS: Box[] = [
  { x: 0, y: 660 - KERB_H, w: 290, h: KERB_H },
  { x: 330, y: 660 - KERB_H, w: 460, h: KERB_H },
  { x: 830, y: 660 - KERB_H, w: 370, h: KERB_H },
  { x: 0, y: 700, w: 290, h: KERB_H },
  { x: 330, y: 700, w: 460, h: KERB_H },
  { x: 830, y: 700, w: 370, h: KERB_H },
]

/** Every box of the ground details, for overlap checks. */
export function groundBoxes(): { id: string; box: Box }[] {
  return [
    ...TUFTS.map((b, i) => ({ id: `tuft${i}`, box: b })),
    ...SPECKLES.map((b, i) => ({ id: `speckle${i}`, box: b })),
    ...FOOTPATHS.flatMap((p) => p.slabs.map((b, i) => ({ id: `${p.id}-slab${i}`, box: b }))),
    ...GRAVEL.map((b, i) => ({ id: `gravel${i}`, box: b })),
    ...KERBS.map((b, i) => ({ id: `kerb${i}`, box: b })),
  ]
}
