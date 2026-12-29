// Room details of the three homes, the ad agency and the production company (decoration only, no behaviour, no
// timers). Homes get a rug, a shelf, picture frames and a window sill plant. The two companies get a whiteboard or
// mood board, equipment cases, a coffee corner and cable runs. Pure data in SVG units of the town view box. Each box
// is the full drawn extent, strokes included (shapes are drawn inset by half the stroke). Every item sits inside the
// glass of its room, clear of the Kiro hit boxes, the visit points, the label cards, the STANDBY TV, the doors, the
// facade windows and every other decoration (roomdetail.test.ts checks it).
import { HOUSE_BOX, bx, type Box, type HouseId } from './layout'
import { interiorWindow } from './interiors'

export const ROOM_STROKE = 1

export type RoomKind = 'rug' | 'shelf' | 'frame' | 'sillPlant' | 'whiteboard' | 'mood' | 'case' | 'coffee' | 'cable'
export interface RoomItem { kind: RoomKind; box: Box }
export type RoomSet = 'agency' | 'production' | HouseId

const it = (kind: RoomKind, x: number, y: number, w: number, h: number): RoomItem => ({ kind, box: bx(x, y, w, h) })

/** The glass of a home: the window drawn in TownHouses. The STANDBY TV sits right under it. */
export const houseWindow = (id: HouseId): Box => ({ x: HOUSE_BOX[id].x + 8, y: HOUSE_BOX[id].y + 40, w: HOUSE_BOX[id].w - 16, h: 80 })
export const houseTv = (id: HouseId): Box => ({ x: HOUSE_BOX[id].x + 12, y: HOUSE_BOX[id].y + 122, w: HOUSE_BOX[id].w - 24, h: 24 })

const home = (id: HouseId): RoomItem[] => {
  const { x, y } = HOUSE_BOX[id]
  return [it('shelf', x + 30, y + 42, 22, 8), it('frame', x + 56, y + 42, 14, 9), it('frame', x + 75, y + 88, 12, 10), it('sillPlant', x + 72, y + 102, 16, 18), it('rug', x + 30, y + 108, 40, 10)]
}

export const ROOM_ITEMS: Record<RoomSet, RoomItem[]> = {
  agency: [it('mood', 62, 296, 48, 22), it('whiteboard', 190, 296, 48, 20), it('cable', 61, 324, 7, 58), it('case', 126, 394, 20, 20), it('coffee', 198, 360, 26, 22)],
  production: [it('whiteboard', 62, 515, 46, 13), it('cable', 121, 556, 8, 28), it('coffee', 114, 538, 14, 16), it('case', 192, 576, 40, 10), it('cable', 124, 631, 76, 3)],
  home1: home('home1'),
  home2: home('home2'),
  home3: home('home3'),
}

/** The glass that holds the items of a set. */
export const roomArea = (k: RoomSet): Box => (k === 'agency' || k === 'production' ? interiorWindow(k) : houseWindow(k))

/** Every box of the room details, for overlap checks. */
export const roomDetailBoxes = (): { id: string; box: Box }[] =>
  (Object.keys(ROOM_ITEMS) as RoomSet[]).flatMap((k) => ROOM_ITEMS[k].map((p, i) => ({ id: `${k}-${p.kind}${i}`, box: p.box })))
