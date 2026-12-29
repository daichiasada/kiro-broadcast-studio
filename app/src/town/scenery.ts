// Ambient town scenery (decoration only, no behaviour): crosswalks, street lamps and a signpost.
// Pure data in SVG units of the town view box. Every prop stays clear of the buildings, the houses, the
// Kiro hit boxes and the existing trees, lamps, bench and park (scenery.test.ts checks it).
import { bx, type Box } from './layout'

/** Two zebra crossings on the main street. `across` is the direction a walker crosses in. */
export interface Crosswalk { box: Box; across: 'x' | 'y' }
export const CROSSWALKS: Crosswalk[] = [
  { box: bx(440, 660, 36, 40), across: 'y' },
  { box: bx(900, 660, 36, 40), across: 'y' },
]
/** Stripes per crosswalk. */
export const CROSSWALK_STRIPES = 5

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
export const HOMES_SIGN: { box: Box; text: string } = { box: bx(860, 442, 76, 26), text: 'Homes' }

/** Every box of the scenery, for overlap checks. */
export function sceneryBoxes(): { id: string; box: Box }[] {
  return [
    ...CROSSWALKS.map((c, i) => ({ id: `crosswalk${i}`, box: c.box })),
    ...SCENERY_LAMPS.map((l, i) => ({ id: `lamp${i}`, box: lampBox(l) })),
    { id: 'sign', box: HOMES_SIGN.box },
  ]
}
