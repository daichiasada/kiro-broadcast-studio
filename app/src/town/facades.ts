// Facade details of the buildings and houses (decoration only, no behaviour, no timers).
// Pure data in SVG units of the town view box: entrance awnings, doors and one style of window (square, four panes).
// Every item sits inside its own building, outside the glass area drawn inside it, and clear of the tower,
// the On air sign, the Kiro hit boxes, the interior props, the roof props and the scenery (facades.test.ts checks it).
import { BUILDING_BOX, HOUSE_BOX, bx, type Box, type HouseId, type TownBuildingId } from './layout'

export interface FacadeWindow { box: Box }
export interface Awning { box: Box; stripes: number }
export interface BuildingFacade { awnings: Awning[]; doors: Box[]; windows: FacadeWindow[] }

/**
 * The company buildings keep their glass area (x + 30, y + 40), put the entrance in the right strip next to it
 * and a ribbon of three square windows in the left strip. The station puts its door and awning outside the shell,
 * on the strip between the west street and the wall, and has no extra windows.
 */
export const FACADES: Record<TownBuildingId, BuildingFacade> = {
  agency: {
    awnings: [{ box: bx(242, 386, 28, 10), stripes: 4 }],
    doors: [bx(246, 396, 20, 44)],
    windows: [bx(36, 302, 18, 18), bx(36, 332, 18, 18), bx(36, 362, 18, 18)].map((box) => ({ box })),
  },
  production: {
    awnings: [{ box: bx(242, 596, 28, 10), stripes: 4 }],
    doors: [bx(246, 606, 20, 44)],
    windows: [bx(36, 520, 18, 18), bx(36, 550, 18, 18), bx(36, 580, 18, 18)].map((box) => ({ box })),
  },
  station: {
    awnings: [{ box: bx(330, 594, 20, 8), stripes: 4 }],
    doors: [bx(332, 602, 18, 46)],
    windows: [],
  },
}

/** A striped awning over the window of each house, below the roof edge. The antenna and the chimney stay above it. */
export const houseAwning = (id: HouseId): Awning => ({ box: { x: HOUSE_BOX[id].x + 4, y: HOUSE_BOX[id].y + 34, w: HOUSE_BOX[id].w - 8, h: 6 }, stripes: 8 })

/** The area that holds the facade details of a building: the building, and for the station also the 20-unit strip west of its wall that carries the door. */
export const facadeOwner = (id: TownBuildingId): Box => {
  const b = BUILDING_BOX[id]
  return id === 'station' ? bx(b.x - STATION_DOOR_STRIP, b.y, b.w + STATION_DOOR_STRIP, b.h) : b
}
export const STATION_DOOR_STRIP = 20

/** Every box of the facade details with the box of the building that owns it, for overlap checks. */
export function facadeItems(): { id: string; owner: Box; box: Box }[] {
  const houses = Object.keys(HOUSE_BOX) as HouseId[]
  return [
    ...(Object.keys(FACADES) as TownBuildingId[]).flatMap((id) => {
      const f = FACADES[id]
      return [
        ...f.awnings.map((a, i) => ({ id: `${id}-awning${i}`, box: a.box })),
        ...f.doors.map((d, i) => ({ id: `${id}-door${i}`, box: d })),
        ...f.windows.map((w, i) => ({ id: `${id}-window${i}`, box: w.box })),
      ].map((x) => ({ ...x, owner: facadeOwner(id) }))
    }),
    ...houses.map((id) => ({ id: `${id}-awning`, owner: HOUSE_BOX[id], box: houseAwning(id).box })),
  ]
}
