// Shop front details (decoration only, no behaviour, no timers): flower window boxes under the facade windows of the
// company buildings and small A-frame sidewalk signs on the grass strips beside the production door and the station. Pure data in SVG units
// of the town view box. Each box is the full drawn extent, strokes included (shapes are drawn inset by half the stroke).
// Every item is clear of the windows, doors and awnings, the Kiro hit boxes, the streets and the other enrichments (shops.test.ts checks it).
import { FACADES } from './facades'
import type { Box, TownBuildingId } from './layout'

export const SHOP_STROKE = 1
/** Gap between the window frame (stroke included) and the window box under it. */
export const BOX_GAP = 2
export const BOX_H = 6
/** Flower dots on top of each window box: their count and radius. */
export const FLOWERS = 3
export const FLOWER_R = 1.5

export interface WindowBox { building: TownBuildingId; window: number; box: Box }
/** Indices of the facade windows that get a box. The others have a wall poster or clock, or the door awning, right under them. */
export const DRESSED: Record<'agency' | 'production', number[]> = { agency: [0, 1, 3], production: [0, 1, 3] }
/** One window box under each dressed window. It is as wide as the window plus its frame. */
export const WINDOW_BOXES: WindowBox[] = (['agency', 'production'] as const).flatMap((building) =>
  DRESSED[building].map((window) => {
    const w = FACADES[building].windows[window].box
    return { building, window, box: { x: w.x - 1, y: w.y + w.h + 1 + BOX_GAP, w: w.w + 2, h: BOX_H } }
  }),
)

/** An A-frame sign on the sidewalk strip: a triangle of width `w` and height `h` with a plate in it. */
export const SIGN_W = 10
export const SIGN_H = 8
export const STREET_SIGNS: Box[] = [{ x: 270, y: 636, w: SIGN_W, h: SIGN_H }, { x: 774, y: 636, w: SIGN_W, h: SIGN_H }]

/** Every box of the shop front items, for overlap checks. */
export function shopBoxes(): { id: string; box: Box }[] {
  return [
    ...WINDOW_BOXES.map((w, i) => ({ id: `${w.building}-wbox${i}`, box: w.box })),
    ...STREET_SIGNS.map((b, i) => ({ id: `sign${i}`, box: b })),
  ]
}
