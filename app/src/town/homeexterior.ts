// Home exterior details of the three homes (decoration only, no behaviour, no timers, no animation, no text).
// Pure data in SVG units of the town view box: static smoke puffs above each chimney, a house number plate drawn as
// dots on the roof gable, a flower box on the wall side at sill height on the right of homes 1 and 2; home3 has it on its left, lower, because a hedge stands on its right and the gap on its left is shared, a doormat and a nameplate on a short post in
// the front strip. Each box is the full drawn extent, strokes included. Every item stays clear of the walls' text,
// windows, TV, Kiro hit boxes, label cards, antennas and every other decoration (homeexterior.test.ts checks it).
import { HOUSE_BOX, bx, type Box, type HouseId } from './layout'

export type HomeKind = 'smoke' | 'numberPlate' | 'flowerBox' | 'doormat' | 'nameplate'
export interface HomeItem { kind: HomeKind; box: Box }

const HOUSES = Object.keys(HOUSE_BOX) as HouseId[]

/** The items of one home, as boxes in absolute units. */
export const homeItems = (id: HouseId): HomeItem[] => {
  const { x, y } = HOUSE_BOX[id]
  return [
    { kind: 'smoke', box: bx(x + 75, y - 16, 14, 22) },
    { kind: 'numberPlate', box: bx(x + 52, y + 22, 12, 8) },
    { kind: 'flowerBox', box: id === 'home3' ? bx(x - 9, y + 128, 8, 6) : bx(x + 101, y + 117, 8, 6) },
    { kind: 'doormat', box: bx(x + 93, y + 151, 7, 5) },
    { kind: 'nameplate', box: bx(x + 1, y + 150, 5, 7) },
  ]
}

/** Smoke puffs above a chimney: from the chimney top upward, growing and drifting right. Centers relative to the smoke box. */
export const PUFFS = [{ x: 5, y: 17, r: 2.5 }, { x: 9, y: 10, r: 3.5 }, { x: 5, y: 4, r: 4 }]
/** Dots of the number plate: x offsets from the plate left edge. */
export const PLATE_DOTS = [2.5, 6, 9.5]
/** Blooms of a flower box: x offsets from the box left edge. */
export const BLOOMS = [1.8, 4, 6.2]

/** Every box of the home exteriors, for overlap checks. */
export const homeExteriorBoxes = (): { id: string; box: Box }[] => HOUSES.flatMap((id) => homeItems(id).map((p) => ({ id: `${id}-${p.kind}`, box: p.box })))
