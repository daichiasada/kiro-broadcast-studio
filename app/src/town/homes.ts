// Living rooms of the three homes (issue #74, art-direction.md section 7). Pure data in SVG units of the town view
// box, no behaviour, no timers, no animation. Each home shows a back wall window (the glass), a sofa behind the Kiro
// spot, a floor lamp and a TV on a stand under the glass. The TV body is wide enough for the state words (SHOW, CM,
// STANDBY, NEWS) at 17 units. Each box is the full drawn extent, strokes included. homes.test.ts checks the geometry.
import { HOUSE_BOX, bx, type Box, type HouseId } from './layout'
import { lamp, sofa } from './style'

/** Floor line of the glass, relative to the house top. The sofa and the lamp stand on it. */
export const HOME_FLOOR_DY = 100
/** Height of the TV body (bezel and screen) and of the stand under it. */
export const TV_BODY_H = 32
export const TV_STAND_H = 8

/** The glass of a home: the window area that holds the Kiro, the sofa, the lamp and the wall details. */
export const houseWindow = (id: HouseId): Box => ({ x: HOUSE_BOX[id].x + 8, y: HOUSE_BOX[id].y + 40, w: HOUSE_BOX[id].w - 16, h: 62 })

/** The visible interior of a home: the wall area under the roof, inside the outline. */
export const homeInterior = (id: HouseId): Box => ({ x: HOUSE_BOX[id].x + 2, y: HOUSE_BOX[id].y + 36, w: HOUSE_BOX[id].w - 4, h: HOUSE_BOX[id].h - 38 })

/** The TV of a home with its stand, one box: body on top, stand below. */
export const HOME_TV: Record<HouseId, Box> = {
  home1: bx(HOUSE_BOX.home1.x + 8, HOUSE_BOX.home1.y + 106, 84, TV_BODY_H + TV_STAND_H),
  home2: bx(HOUSE_BOX.home2.x + 8, HOUSE_BOX.home2.y + 106, 84, TV_BODY_H + TV_STAND_H),
  home3: bx(HOUSE_BOX.home3.x + 8, HOUSE_BOX.home3.y + 106, 84, TV_BODY_H + TV_STAND_H),
}
export const houseTv = (id: HouseId): Box => HOME_TV[id]

/** The TV body (bezel) and the screen inside it, plus the stand and its base. */
export const tvParts = (id: HouseId): { body: Box; screen: Box; stand: Box; base: Box } => {
  const t = HOME_TV[id]
  return { body: bx(t.x, t.y, t.w, TV_BODY_H), screen: bx(t.x + 3, t.y + 3, t.w - 6, TV_BODY_H - 6), stand: bx(t.x + 36, t.y + TV_BODY_H, 12, 4), base: bx(t.x + 26, t.y + TV_BODY_H + 4, 32, TV_STAND_H - 4) }
}

/** The sofa behind the Kiro spot of the home (the Kiro is drawn on top of it). */
export const homeSofa = (id: HouseId) => sofa(HOUSE_BOX[id].x + 28, HOUSE_BOX[id].y + HOME_FLOOR_DY)
/** The floor lamp at the right edge of the glass. */
export const homeLamp = (id: HouseId) => lamp(HOUSE_BOX[id].x + 82, HOUSE_BOX[id].y + HOME_FLOOR_DY)

const union = (a: Box, b: Box): Box => bx(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.x + a.w, b.x + b.w) - Math.min(a.x, b.x), Math.max(a.y + a.h, b.y + b.h) - Math.min(a.y, b.y))

/** Every prop box of the living rooms, for overlap checks. */
export const homeBoxes = (): { id: string; box: Box }[] =>
  (Object.keys(HOUSE_BOX) as HouseId[]).flatMap((id) => {
    const s = homeSofa(id)
    const l = homeLamp(id)
    return [
      { id: `${id}-tv`, box: HOME_TV[id] },
      { id: `${id}-sofa`, box: union(union(s.back, s.seat), union(s.armL, s.armR)) },
      { id: `${id}-lamp`, box: union(l.pole, l.shade) },
    ]
  })

export const ROOM_STROKE = 1

export type RoomKind = 'shelf' | 'frame'
export interface RoomItem { kind: RoomKind; box: Box }

const roomItems = (id: HouseId): RoomItem[] => {
  const { x, y } = HOUSE_BOX[id]
  return [{ kind: 'shelf', box: bx(x + 30, y + 42, 22, 8) }, { kind: 'frame', box: bx(x + 56, y + 42, 14, 9) }]
}

/** A shelf and a picture frame on the back wall of each home, inside the glass. */
export const ROOM_ITEMS: Record<HouseId, RoomItem[]> = {
  home1: roomItems('home1'),
  home2: roomItems('home2'),
  home3: roomItems('home3'),
}

/** Every box of the wall details, for overlap checks. */
export const homeDetailBoxes = (): { id: string; box: Box }[] =>
  (Object.keys(ROOM_ITEMS) as HouseId[]).flatMap((k) => ROOM_ITEMS[k].map((p, i) => ({ id: `${k}-${p.kind}${i}`, box: p.box })))
