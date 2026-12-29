// Per-floor interior details of the cutaway views: the agency and the production company (the station rooms are
// station.ts, lobby.ts and layout.ts). Decoration only, no behaviour, no timers. Pure data in SVG units of the town view box.
// Each box is the full drawn extent, strokes included (shapes are drawn inset by half the stroke). The items stand
// in free floor space, clear of the Kiro hit boxes, the visit points, the desks, the cutaway label cards, the floor
// plates and the existing props (floors.test.ts checks it).
import type { Box } from './layout'

export const FLOOR_STROKE = 1

export type FloorItemKind = 'cooler' | 'bin' | 'lamp' | 'mat' | 'pinboard' | 'strip' | 'cable'
export interface FloorItem { kind: FloorItemKind; box: Box }
export type FloorSet = 'agency' | 'production'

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
}

/** Every box of the floor items, for overlap checks. */
export function floorBoxes(): { id: string; box: Box }[] {
  return (Object.keys(FLOOR_ITEMS) as FloorSet[]).flatMap((k) => FLOOR_ITEMS[k].map((it, i) => ({ id: `${k}-${it.kind}${i}`, box: it.box })))
}
