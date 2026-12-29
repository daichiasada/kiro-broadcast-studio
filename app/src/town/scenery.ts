// Ambient town scenery (decoration only, no behaviour): crosswalks, flower beds, street lamps and a signpost.
// Pure data in SVG units of the town view box. Every prop stays clear of the buildings, the houses, the
// Kiro hit boxes and the existing trees, lamps, bench and park (scenery.test.ts checks it).
import type { Box } from './layout'

/** Zebra crossings painted on the streets. `across` is the direction a walker crosses in. */
export interface Crosswalk { box: Box; across: 'x' | 'y' }
export const CROSSWALKS: Crosswalk[] = [
  { box: { x: 290, y: 520, w: 40, h: 24 }, across: 'x' },
  { box: { x: 790, y: 520, w: 40, h: 24 }, across: 'x' },
  { box: { x: 440, y: 660, w: 36, h: 40 }, across: 'y' },
  { box: { x: 900, y: 660, w: 36, h: 40 }, across: 'y' },
]
/** Stripes per crosswalk. */
export const CROSSWALK_STRIPES = 5

/** Flower beds on free ground: above the agency and between the agency and the production company, and in the top right corner. */
export const FLOWER_BEDS: Box[] = [
  { x: 40, y: 205, w: 90, h: 20 },
  { x: 150, y: 205, w: 90, h: 20 },
  { x: 50, y: 446, w: 80, h: 16 },
  { x: 150, y: 446, w: 80, h: 16 },
  { x: 880, y: 205, w: 90, h: 20 },
  { x: 1000, y: 205, w: 90, h: 20 },
]
/** Flowers drawn in each bed, evenly spaced along its middle line. */
export const BED_FLOWERS = 6

/** Foot of a street lamp. The lamp is 12 wide and 38 tall above this point. */
export interface Lamp { x: number; y: number }
export const SCENERY_LAMP_W = 12
export const SCENERY_LAMP_H = 38
export const SCENERY_LAMPS: Lamp[] = [
  { x: 280, y: 340 },
  { x: 280, y: 580 },
  { x: 780, y: 340 },
  { x: 780, y: 580 },
]
export const lampBox = (l: Lamp): Box => ({ x: l.x - SCENERY_LAMP_W / 2, y: l.y - SCENERY_LAMP_H, w: SCENERY_LAMP_W, h: SCENERY_LAMP_H })

/** A signboard pointing to the viewer houses. The text is drawn at MAP_FONT. */
export const HOMES_SIGN: { box: Box; text: string } = { box: { x: 860, y: 442, w: 76, h: 26 }, text: 'Homes' }

/** Every box of the scenery, for overlap checks. */
export function sceneryBoxes(): { id: string; box: Box }[] {
  return [
    ...CROSSWALKS.map((c, i) => ({ id: `crosswalk${i}`, box: c.box })),
    ...FLOWER_BEDS.map((b, i) => ({ id: `bed${i}`, box: b })),
    ...SCENERY_LAMPS.map((l, i) => ({ id: `lamp${i}`, box: lampBox(l) })),
    { id: 'sign', box: HOMES_SIGN.box },
  ]
}
