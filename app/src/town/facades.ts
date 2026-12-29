// Facade details of the buildings and houses (decoration only, no behaviour, no timers).
// Pure data in SVG units of the town view box: entrance awnings, doors and windows of different shapes.
// Every item sits inside its own building, outside the glass area drawn inside it, and clear of the tower,
// the On air sign, the Kiro hit boxes, the interior props, the roof props and the scenery (facades.test.ts checks it).
import type { Box, HouseId, TownBuildingId } from './layout'
import { BUILDING_BOX, HOUSE_BOX } from './layout'

export type WindowKind = 'round' | 'arch' | 'shutter' | 'square'
export interface FacadeWindow { kind: WindowKind; box: Box }
export interface Awning { box: Box; stripes: number }
export interface BuildingFacade { awnings: Awning[]; doors: Box[]; windows: FacadeWindow[] }

/**
 * The company buildings keep their glass area (x + 30, y + 40) and put the entrance in the right strip next to it,
 * with small windows of other shapes in the side strips. The station puts its entrance at the left end of the
 * ground floor, left of the Ops Kiro, and small round lights in its roof band, clear of the sign text and the tower.
 */
export const FACADES: Record<TownBuildingId, BuildingFacade> = {
  agency: {
    awnings: [{ box: { x: 242, y: 386, w: 28, h: 10 }, stripes: 4 }],
    doors: [{ x: 246, y: 396, w: 20, h: 44 }],
    windows: [
      { kind: 'round', box: { x: 36, y: 312, w: 18, h: 18 } },
      { kind: 'arch', box: { x: 36, y: 340, w: 18, h: 26 } },
      { kind: 'shutter', box: { x: 36, y: 378, w: 18, h: 24 } },
      { kind: 'arch', box: { x: 247, y: 312, w: 18, h: 26 } },
      { kind: 'square', box: { x: 247, y: 350, w: 18, h: 18 } },
    ],
  },
  production: {
    awnings: [{ box: { x: 242, y: 596, w: 28, h: 10 }, stripes: 4 }],
    doors: [{ x: 246, y: 606, w: 20, h: 44 }],
    windows: [
      { kind: 'square', box: { x: 36, y: 532, w: 18, h: 18 } },
      { kind: 'shutter', box: { x: 36, y: 560, w: 18, h: 24 } },
      { kind: 'round', box: { x: 36, y: 596, w: 18, h: 18 } },
      { kind: 'round', box: { x: 247, y: 532, w: 18, h: 18 } },
      { kind: 'arch', box: { x: 247, y: 562, w: 18, h: 26 } },
    ],
  },
  station: {
    awnings: [{ box: { x: 356, y: 590, w: 34, h: 10 }, stripes: 5 }],
    doors: [{ x: 360, y: 600, w: 26, h: 44 }],
    windows: [
      { kind: 'round', box: { x: 362, y: 238, w: 14, h: 14 } },
      { kind: 'round', box: { x: 384, y: 238, w: 14, h: 14 } },
      { kind: 'round', box: { x: 722, y: 238, w: 14, h: 14 } },
      { kind: 'round', box: { x: 744, y: 238, w: 14, h: 14 } },
    ],
  },
}

/** A striped awning over the window of each house, below the roof edge. The antenna and the chimney stay above it. */
export const houseAwning = (id: HouseId): Awning => ({ box: { x: HOUSE_BOX[id].x + 4, y: HOUSE_BOX[id].y + 34, w: HOUSE_BOX[id].w - 8, h: 6 }, stripes: 8 })

/** Every box of the facade details with the box of the building that owns it, for overlap checks. */
export function facadeItems(): { id: string; owner: Box; box: Box }[] {
  const houses = Object.keys(HOUSE_BOX) as HouseId[]
  return [
    ...(Object.keys(FACADES) as TownBuildingId[]).flatMap((id) => {
      const f = FACADES[id]
      return [
        ...f.awnings.map((a, i) => ({ id: `${id}-awning${i}`, box: a.box })),
        ...f.doors.map((d, i) => ({ id: `${id}-door${i}`, box: d })),
        ...f.windows.map((w, i) => ({ id: `${id}-${w.kind}${i}`, box: w.box })),
      ].map((x) => ({ ...x, owner: BUILDING_BOX[id] }))
    }),
    ...houses.map((id) => ({ id: `${id}-awning`, owner: HOUSE_BOX[id], box: houseAwning(id).box })),
  ]
}
