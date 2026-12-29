// Per-floor interior details of the cutaway views: the agency, the production company and the station 2F and 3F
// (the 1F lobby is lobby.ts). Decoration only, no behaviour, no timers. Pure data in SVG units of the town view box.
// Each box is the full drawn extent, strokes included (shapes are drawn inset by half the stroke). The items stand
// in free floor space, clear of the Kiro hit boxes, the visit points, the desks, the cutaway label cards, the floor
// plates and the existing props (floors.test.ts checks it).
import type { Box } from './layout'

export const FLOOR_STROKE = 1

export type FloorItemKind = 'cooler' | 'bin' | 'lamp' | 'mat' | 'pinboard' | 'strip' | 'cable' | 'art'
export interface FloorItem { kind: FloorItemKind; box: Box }
export type FloorSet = 'agency' | 'production' | 'station3' | 'station2'

const item = (kind: FloorItemKind, x: number, y: number, w: number, h: number): FloorItem => ({ kind, box: { x, y, w, h } })

export const FLOOR_ITEMS: Record<FloorSet, FloorItem[]> = {
  agency: [
    item('pinboard', 70, 322, 44, 30), item('cooler', 150, 372, 18, 42), item('bin', 172, 396, 14, 18),
    item('lamp', 228, 360, 12, 54), item('cable', 124, 416, 72, 6), item('mat', 200, 416, 36, 8),
  ],
  production: [
    item('strip', 70, 530, 100, 6), item('pinboard', 68, 538, 44, 16), item('cooler', 134, 588, 18, 42),
    item('bin', 156, 612, 14, 18), item('lamp', 174, 586, 12, 44), item('cable', 66, 618, 56, 8), item('mat', 198, 620, 36, 10),
  ],
  station3: [
    item('strip', 690, 270, 60, 6), item('pinboard', 696, 284, 52, 34), item('lamp', 742, 322, 12, 32),
    item('cooler', 456, 318, 18, 36), item('bin', 480, 336, 14, 18), item('cable', 540, 346, 44, 8), item('art', 600, 322, 30, 24),
  ],
  station2: [
    item('strip', 690, 400, 60, 6), item('pinboard', 696, 414, 52, 34), item('art', 630, 438, 34, 26),
    item('cooler', 470, 466, 18, 42), item('bin', 494, 490, 14, 18), item('lamp', 424, 470, 12, 38), item('cable', 600, 496, 90, 8),
  ],
}

/** Every box of the floor items, for overlap checks. */
export function floorBoxes(): { id: string; box: Box }[] {
  return (Object.keys(FLOOR_ITEMS) as FloorSet[]).flatMap((k) => FLOOR_ITEMS[k].map((it, i) => ({ id: `${k}-${it.kind}${i}`, box: it.box })))
}
