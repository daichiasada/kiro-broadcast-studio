// Glass reflections and wall texture of the buildings and houses (decoration only, no behaviour, no timers).
// Pure data in SVG units of the town view box. Streaks lie on window glass, brick rows and tile joints on wall strips,
// sills under the facade windows and shading on the roofs. Every item sits inside its own building or house and
// clear of text, label cards, Kiro hit boxes, doors, props and other decorations (texture.test.ts checks it).
// Opacities are low so the text and the Kiros stay readable (texture.test.ts checks the contrast).
import { BUILDING_BOX, HOUSE_BOX, bx, type Box, type HouseId, type TownBuildingId } from './layout'
import { FACADES } from './facades'

export type TextureKind = 'streak' | 'brick' | 'sill' | 'roof' | 'tiles'
export interface TextureItem { id: string; owner: Box; kind: TextureKind; box: Box }

/** Opacity of each kind over its wall or glass. The brick, roof and tile strokes and fills use the palette colours. */
export const TEXTURE_OPACITY: Record<TextureKind, number> = { streak: 0.24, brick: 0.3, sill: 0.45, roof: 0.18, tiles: 0.16 }
export const BRICK_ROW = 6
export const BRICK_LEN = 10

const HOUSES = Object.keys(HOUSE_BOX) as HouseId[]
const BUILDINGS = Object.keys(BUILDING_BOX) as TownBuildingId[]

// Large glass streaks of the company buildings and the station floors, in the free glass between the props and the Kiro hit boxes.
const GLASS: Record<TownBuildingId, Box[]> = {
  agency: [bx(114, 294, 24, 30), bx(170, 354, 24, 30)],
  production: [bx(170, 514, 24, 30), bx(210, 514, 24, 30)],
  station: [bx(474, 304, 24, 30), bx(562, 304, 24, 30), bx(602, 398, 24, 30), bx(574, 476, 24, 30), bx(488, 564, 24, 30), bx(608, 560, 24, 30)],
}

// Wall strips with brick rows: the band under the glass and the wall above the facade windows of the company buildings,
// the side pillars and the plinth of the station.
const BRICKS: Record<TownBuildingId, Box[]> = {
  agency: [bx(62, 426, 176, 12), bx(33, 296, 24, 12), bx(243, 296, 24, 12)],
  production: [bx(62, 636, 176, 12), bx(33, 516, 24, 12), bx(243, 516, 24, 12)],
  station: [bx(352, 262, 6, 324), bx(764, 262, 6, 384), bx(392, 645, 370, 4)],
}

/** The roof band of the station gets tile joints at both ends, beside the name text and under the round lights. */
const TILES: Box[] = [bx(354, 254, 118, 5), bx(648, 254, 116, 5)]

/** Window streaks sit inside the glass of a facade window, away from its frame and the curved corners. */
const glassOf = (b: Box, shutter: boolean): Box => (shutter ? { x: b.x + 6, y: b.y + 3, w: b.w - 12, h: b.h - 6 } : { x: b.x + 4, y: b.y + 4, w: b.w - 8, h: b.h - 8 })

/** Every texture item with the box of the building or house that owns it. */
export function textureItems(): TextureItem[] {
  const item = (id: string, owner: Box, kind: TextureKind, box: Box): TextureItem => ({ id, owner, kind, box })
  return [
    ...BUILDINGS.flatMap((id) => {
      const o = BUILDING_BOX[id]
      return [
        ...GLASS[id].map((b, i) => item(`${id}-glass${i}`, o, 'streak', b)),
        ...FACADES[id].windows.map((w, i) => item(`${id}-pane${i}`, o, 'streak', glassOf(w.box, w.kind === 'shutter'))),
        ...(id === 'station' ? [] : FACADES[id].windows.map((w, i) => item(`${id}-sill${i}`, o, 'sill', bx(w.box.x - 2, w.box.y + w.box.h, w.box.w + 4, 2)))),
        ...BRICKS[id].map((b, i) => item(`${id}-brick${i}`, o, 'brick', b)),
        ...(id === 'station' ? TILES.map((b, i) => item(`${id}-tiles${i}`, o, 'tiles', b)) : []),
      ]
    }),
    ...HOUSES.flatMap((id) => {
      const h = HOUSE_BOX[id]
      return [
        item(`${id}-glass0`, h, 'streak', bx(h.x + 10, h.y + 44, 16, 70)),
        item(`${id}-glass1`, h, 'streak', bx(h.x + 74, h.y + 44, 14, 40)),
        item(`${id}-sill`, h, 'sill', bx(h.x + 8, h.y + 120, h.w - 16, 2)),
        item(`${id}-roof`, h, 'roof', bx(h.x, h.y + 6, h.w / 2, 28)),
        item(`${id}-brick0`, h, 'brick', bx(h.x + 2, h.y + 42, 5, 102)),
        item(`${id}-brick1`, h, 'brick', bx(h.x + h.w - 7, h.y + 42, 5, 102)),
      ]
    }),
  ]
}

/** Every box of the texture for overlap checks. The streaks inside facade windows are left out: the window boxes (facades.ts) already hold them. */
export const textureBoxes = (): { id: string; box: Box }[] => textureItems().filter((t) => !t.id.includes('-pane')).map(({ id, box }) => ({ id, box }))
