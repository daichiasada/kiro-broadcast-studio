// Facade details of the buildings and houses (decoration only, no behaviour, no timers).
// Pure data in SVG units of the town view box: entrance awnings, doors and windows of different shapes.
// Every item sits inside its own building, outside the glass area drawn inside it, and clear of the tower,
// the On air sign, the Kiro hit boxes, the interior props, the roof props and the scenery (facades.test.ts checks it).
import { BUILDING_BOX, HOUSE_BOX, bx, type Box, type HouseId, type TownBuildingId } from './layout'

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
    awnings: [{ box: bx(242, 386, 28, 10), stripes: 4 }],
    doors: [bx(246, 396, 20, 44)],
    windows: [
      { kind: 'round', box: bx(36, 312, 18, 18) },
      { kind: 'arch', box: bx(36, 340, 18, 26) },
      { kind: 'shutter', box: bx(36, 378, 18, 24) },
      { kind: 'arch', box: bx(247, 312, 18, 26) },
      { kind: 'square', box: bx(247, 350, 18, 18) },
    ],
  },
  production: {
    awnings: [{ box: bx(242, 596, 28, 10), stripes: 4 }],
    doors: [bx(246, 606, 20, 44)],
    windows: [
      { kind: 'square', box: bx(36, 532, 18, 18) },
      { kind: 'shutter', box: bx(36, 560, 18, 24) },
      { kind: 'round', box: bx(36, 596, 18, 18) },
      { kind: 'round', box: bx(247, 532, 18, 18) },
      { kind: 'arch', box: bx(247, 562, 18, 26) },
    ],
  },
  station: {
    awnings: [{ box: bx(356, 590, 34, 10), stripes: 5 }],
    doors: [bx(360, 600, 26, 44)],
    windows: [
      { kind: 'round', box: bx(362, 238, 14, 14) },
      { kind: 'round', box: bx(384, 238, 14, 14) },
      { kind: 'round', box: bx(722, 238, 14, 14) },
      { kind: 'round', box: bx(744, 238, 14, 14) },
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
