// Props around the cloud and the Amazon service tiles in the sky band (decoration only, no behaviour, no timers).
// Pure data in SVG units of the town view box. Feet and cables sit in the strip between the tile row and the
// ground, the racks and antennas stand on the tile row top edge, and the mini clouds fill free sky around the big
// cloud (tileprops.test.ts checks that nothing touches a tile, a label or another decoration).
import { SERVICES } from '../awsServices'
import type { Box } from './layout'
import { SKY_BOX, TOWER } from './layout'
import type { SkyCloud } from './roofs'

/** The service tile row as drawn by TownSky.tsx: one row of equal tiles, centered. */
export const TILE_W = 168
export const TILE_H = 56
export const TILE_Y = 116
export const TILE_GAP = 2
export const tileBox = (i: number, n: number = SERVICES.length): Box => ({
  x: (SKY_BOX.w - (n * TILE_W + (n - 1) * TILE_GAP)) / 2 + i * (TILE_W + TILE_GAP),
  y: TILE_Y,
  w: TILE_W,
  h: TILE_H,
})

const TILE_BOTTOM = TILE_Y + TILE_H
const towerBox: Box = { x: TOWER.x - 14, y: TOWER.topY, w: 28, h: TOWER.baseY - TOWER.topY }
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** Two small stands under each tile with a sagging cable between them. The strip is 174 to 179, above the ground at 180. */
export const FOOT_W = 18
export const FOOT_H = 5
export const FOOT_Y = TILE_BOTTOM + 2
export interface TileStand { tile: number; feet: [Box, Box]; cable: Box | null }
export const TILE_STANDS: TileStand[] = SERVICES.map((_, i) => {
  const t = tileBox(i)
  const left: Box = { x: t.x + 10, y: FOOT_Y, w: FOOT_W, h: FOOT_H }
  const right: Box = { x: t.x + t.w - 10 - FOOT_W, y: FOOT_Y, w: FOOT_W, h: FOOT_H }
  const cable: Box = { x: left.x + left.w, y: FOOT_Y, w: right.x - left.x - left.w, h: FOOT_H }
  // The cable is left out where it would cross the radio tower.
  return { tile: i, feet: [left, right], cable: overlaps(cable, towerBox) ? null : cable }
})

/** Server racks and antennas standing on the top edge of the tile row, clear of the tiles. */
export interface SkyProp { kind: 'rack' | 'antenna'; box: Box }
export const SKY_PROPS: SkyProp[] = [
  { kind: 'rack', box: { x: 60, y: 92, w: 16, h: 22 } },
  { kind: 'rack', box: { x: 160, y: 92, w: 16, h: 22 } },
  { kind: 'antenna', box: { x: 250, y: 88, w: 12, h: 26 } },
  { kind: 'rack', box: { x: 330, y: 92, w: 16, h: 22 } },
  { kind: 'antenna', box: { x: 400, y: 90, w: 12, h: 24 } },
  { kind: 'rack', box: { x: 900, y: 92, w: 16, h: 22 } },
  { kind: 'antenna', box: { x: 1000, y: 88, w: 12, h: 26 } },
]

/** Extra mini clouds around the big cloud and over the tile row. */
export const MINI_CLOUDS: SkyCloud[] = [
  { cx: 462, cy: 100, rx: 16, ry: 6 },
  { cx: 520, cy: 56, rx: 20, ry: 7 },
  { cx: 750, cy: 104, rx: 18, ry: 6 },
  { cx: 1050, cy: 100, rx: 18, ry: 6 },
]
export const miniCloudBox = (c: SkyCloud): Box => ({ x: c.cx - c.rx, y: c.cy - c.ry, w: c.rx * 2, h: c.ry * 2 })

/** Every box of these props, for overlap checks. */
export function tilePropBoxes(): { id: string; box: Box }[] {
  return [
    ...TILE_STANDS.flatMap((s) => [
      { id: `tile${s.tile}-footL`, box: s.feet[0] },
      { id: `tile${s.tile}-footR`, box: s.feet[1] },
      ...(s.cable ? [{ id: `tile${s.tile}-cable`, box: s.cable }] : []),
    ]),
    ...SKY_PROPS.map((p, i) => ({ id: `${p.kind}${i}`, box: p.box })),
    ...MINI_CLOUDS.map((c, i) => ({ id: `mini${i}`, box: miniCloudBox(c) })),
  ]
}
