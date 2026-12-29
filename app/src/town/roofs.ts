// Roof details and sky details (decoration only, no behaviour, no timers).
// Pure data in SVG units of the town view box. Roof props sit on top of a roof edge, the sky props sit in free
// sky between the title, the service tiles, the clouds of TownSky.tsx and the Engineer Kiro (roofs.test.ts checks it).
import { HOUSE_BOX, bx, type Box, type HouseId, type TownBuildingId } from './layout'

export type RoofKind = 'ac' | 'vent' | 'tank' | 'dish'
export interface RoofProp { kind: RoofKind; box: Box }

/**
 * Props standing on the top edge of each building roof. The agency props stand at y 228 to 250, clear of the
 * flower bed row above it. The production props stand at the right end of the roof, clear of the flower beds
 * at its left. The station props stand left of the radio tower and clear of the On air sign.
 */
export const ROOF_PROPS: Record<TownBuildingId, RoofProp[]> = {
  agency: [
    { kind: 'ac', box: bx(40, 232, 36, 18) },
    { kind: 'vent', box: bx(90, 236, 10, 14) },
    { kind: 'vent', box: bx(108, 236, 10, 14) },
    { kind: 'tank', box: bx(196, 226, 34, 24) },
  ],
  production: [
    { kind: 'vent', box: bx(234, 458, 8, 12) },
    { kind: 'ac', box: bx(246, 454, 22, 16) },
  ],
  station: [
    { kind: 'tank', box: bx(380, 204, 34, 26) },
    { kind: 'ac', box: bx(430, 212, 36, 18) },
    { kind: 'vent', box: bx(480, 214, 10, 16) },
    { kind: 'dish', box: bx(498, 206, 26, 24) },
  ],
}

/** A chimney on the right slope of each house roof. The antenna stays on the roof middle. */
export const HOUSE_CHIMNEY_W = 12
export const HOUSE_CHIMNEY_H = 20
export const chimneyBox = (id: HouseId): Box => ({ x: HOUSE_BOX[id].x + 74, y: HOUSE_BOX[id].y + 10, w: HOUSE_CHIMNEY_W, h: HOUSE_CHIMNEY_H })

/** Small extra clouds, a sun and birds. Clouds are ellipses (center and radii), birds are drawn inside their box. */
export interface SkyCloud { cx: number; cy: number; rx: number; ry: number }
export const SKY_CLOUDS: SkyCloud[] = [
  { cx: 400, cy: 78, rx: 36, ry: 10 },
  { cx: 850, cy: 86, rx: 44, ry: 11 },
  { cx: 1140, cy: 92, rx: 40, ry: 10 },
]
export const SUN = { cx: 1150, cy: 30, r: 16 }
export const BIRD_W = 24
export const BIRD_H = 8
export const BIRDS: Box[] = [
  { x: 300, y: 92, w: BIRD_W, h: BIRD_H },
  { x: 750, y: 38, w: BIRD_W, h: BIRD_H },
  { x: 782, y: 54, w: BIRD_W, h: BIRD_H },
]

export const cloudBox = (c: SkyCloud): Box => ({ x: c.cx - c.rx, y: c.cy - c.ry, w: c.rx * 2, h: c.ry * 2 })
export const sunBox: Box = { x: SUN.cx - SUN.r, y: SUN.cy - SUN.r, w: SUN.r * 2, h: SUN.r * 2 }

/** Every box of the sky details, for overlap checks. */
export function skyBoxes(): { id: string; box: Box }[] {
  return [
    ...SKY_CLOUDS.map((c, i) => ({ id: `cloud${i}`, box: cloudBox(c) })),
    { id: 'sun', box: sunBox },
    ...BIRDS.map((b, i) => ({ id: `bird${i}`, box: b })),
  ]
}

/** Every box of the roof details, for overlap checks. */
export function roofBoxes(): { id: string; box: Box }[] {
  return [
    ...(Object.entries(ROOF_PROPS) as [TownBuildingId, RoofProp[]][]).flatMap(([id, props]) => props.map((p, i) => ({ id: `${id}-${p.kind}${i}`, box: p.box }))),
    ...(Object.keys(HOUSE_BOX) as HouseId[]).map((id) => ({ id: `${id}-chimney`, box: chimneyBox(id) })),
  ]
}
