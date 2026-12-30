// Roof details and sky details (decoration only, no behaviour, no timers).
// Pure data in SVG units of the town view box. Roof props sit on top of a roof edge, the sky props sit in free
// sky between the title and the service tiles, clear of the clouds of TownSky.tsx and the Engineer Kiro (roofs.test.ts checks it).
import { HOUSE_BOX, bx, type Box, type HouseId, type TownBuildingId } from './layout'

export type RoofKind = 'vent' | 'dish'
export interface RoofProp { kind: RoofKind; box: Box }

/** One vent on each company roof and one dish on the station roof (left of the radio tower). */
export const ROOF_PROPS: Record<TownBuildingId, RoofProp[]> = {
  agency: [{ kind: 'vent', box: bx(222, 236, 22, 14) }],
  production: [{ kind: 'vent', box: bx(222, 456, 22, 14) }],
  station: [{ kind: 'dish', box: bx(498, 206, 26, 24) }],
}

/** A chimney on the right slope of each house roof. The antenna stays on the roof middle. */
export const HOUSE_CHIMNEY_W = 12
export const HOUSE_CHIMNEY_H = 20
export const chimneyBox = (id: HouseId): Box => ({ x: HOUSE_BOX[id].x + 74, y: HOUSE_BOX[id].y + 10, w: HOUSE_CHIMNEY_W, h: HOUSE_CHIMNEY_H })

/** One small extra cloud and a sun. Clouds are ellipses (center and radii). */
export interface SkyCloud { cx: number; cy: number; rx: number; ry: number }
export const SKY_CLOUDS: SkyCloud[] = [
  { cx: 850, cy: 86, rx: 44, ry: 11 },
]
export const SUN = { cx: 1150, cy: 30, r: 16 }
export const cloudBox = (c: SkyCloud): Box => ({ x: c.cx - c.rx, y: c.cy - c.ry, w: c.rx * 2, h: c.ry * 2 })
export const sunBox: Box = { x: SUN.cx - SUN.r, y: SUN.cy - SUN.r, w: SUN.r * 2, h: SUN.r * 2 }

/** Every box of the sky details, for overlap checks. */
export function skyBoxes(): { id: string; box: Box }[] {
  return [
    ...SKY_CLOUDS.map((c, i) => ({ id: `cloud${i}`, box: cloudBox(c) })),
    { id: 'sun', box: sunBox },
  ]
}

/** Every box of the roof details, for overlap checks. */
export function roofBoxes(): { id: string; box: Box }[] {
  return [
    ...(Object.entries(ROOF_PROPS) as [TownBuildingId, RoofProp[]][]).flatMap(([id, props]) => props.map((p, i) => ({ id: `${id}-${p.kind}${i}`, box: p.box }))),
    ...(Object.keys(HOUSE_BOX) as HouseId[]).map((id) => ({ id: `${id}-chimney`, box: chimneyBox(id) })),
  ]
}
