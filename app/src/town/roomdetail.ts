// Room details of the three homes (decoration only, no behaviour, no timers): a shelf and a picture frame each (their
// sofa, lamp and TV are in homes.ts). The ad agency and the production company have their own props in interiors.ts.
// Pure data in SVG units of the town view box. Each box is the full drawn extent, strokes included (shapes are drawn
// inset by half the stroke). Every item sits inside the glass of its room, clear of the Kiro hit boxes, the label cards,
// the TV, the doors and every other decoration (roomdetail.test.ts checks it).
import { HOUSE_BOX, bx, type Box, type HouseId } from './layout'
import { houseTv, houseWindow } from './homes'

export { houseTv, houseWindow }

export const ROOM_STROKE = 1

export type RoomKind = 'shelf' | 'frame'
export interface RoomItem { kind: RoomKind; box: Box }
export type RoomSet = HouseId

const it = (kind: RoomKind, x: number, y: number, w: number, h: number): RoomItem => ({ kind, box: bx(x, y, w, h) })

const home = (id: HouseId): RoomItem[] => {
  const { x, y } = HOUSE_BOX[id]
  return [it('shelf', x + 30, y + 42, 22, 8), it('frame', x + 56, y + 42, 14, 9)]
}

export const ROOM_ITEMS: Record<RoomSet, RoomItem[]> = {
  home1: home('home1'),
  home2: home('home2'),
  home3: home('home3'),
}

/** The glass that holds the items of a set. */
export const roomArea = (k: RoomSet): Box => houseWindow(k)

/** Every box of the room details, for overlap checks. */
export const roomDetailBoxes = (): { id: string; box: Box }[] =>
  (Object.keys(ROOM_ITEMS) as RoomSet[]).flatMap((k) => ROOM_ITEMS[k].map((p, i) => ({ id: `${k}-${p.kind}${i}`, box: p.box })))
