// Radio tower and horizon details (decoration only, no behaviour, no timers, no blinking, no motion).
// Pure data in SVG units of the town view box: lattice braces and crossbars inside the tower, small insulators on
// its flanks, static red aviation lamps above the tip, and a faint distant skyline and hills at the horizon above
// the service tiles. The lattice lies inside TOWER_BOX; the lamps, insulators and horizon boxes are the drawn
// extents including stroke widths and keep clear of everything else (towersky.test.ts checks it).
import { TOWER, TOWER_HALF_W, bx, type Box } from './layout'

/** Half the width of the tower at height y (the tower is a triangle from the tip to the base). */
export const towerHalfW = (y: number) => (TOWER_HALF_W * (y - TOWER.topY)) / (TOWER.baseY - TOWER.topY)

/** Crossbar heights in two runs: above the service tiles, and between the tiles and the station roof. */
export const LATTICE_RUNS: number[][] = [[64, 76, 88, 100, 112], [174, 188, 202, 216]]
export const LATTICE_W = 0.9
/** How far the braces and crossbars stay inside the tower edge, so the outline stays clear. */
const INSET = 1.2

/** Path of the crossbars and zigzag braces of one run. */
export function latticePath(ys: number[]): string {
  const { x } = TOWER
  const w = (y: number) => Math.max(0, towerHalfW(y) - INSET)
  return ys
    .map((y, i) => {
      const bar = `M${x - w(y)} ${y}H${x + w(y)}`
      if (i === ys.length - 1) return bar
      const s = i % 2 ? -1 : 1
      return `${bar}M${x - s * w(y)} ${y}L${x + s * w(ys[i + 1])} ${ys[i + 1]}`
    })
    .join('')
}
/** The extent of one run, inside TOWER_BOX. */
export const latticeBox = (ys: number[]): Box => {
  const y0 = ys[0]
  const y1 = ys[ys.length - 1]
  const hw = towerHalfW(y1)
  return bx(TOWER.x - hw, y0, 2 * hw, y1 - y0)
}

/** Insulators: small blocks on both flanks at the inner crossbars of the lower run. */
export const INSULATOR = { w: 3, h: 2.5 }
export const INSULATOR_YS = [188, 202]
export const insulatorRects = (): Box[] =>
  INSULATOR_YS.flatMap((y) => [-1, 1].map((s) => bx(TOWER.x + s * towerHalfW(y) - (s < 0 ? INSULATOR.w : 0), y - INSULATOR.h / 2, INSULATOR.w, INSULATOR.h)))

/** Aviation lamps above the tip: a mast stub with a lamp on top and a short arm with a lamp at each end. Always lit, never blinking. */
export const LAMP_R = 2.5
export const ARM = { y: 27, half: 8, lampR: 1.8 }
export const MAST_LAMP = { x: TOWER.x, y: 20 }
export const BEACON: Box = bx(TOWER.x - ARM.half - ARM.lampR, MAST_LAMP.y - LAMP_R, 2 * (ARM.half + ARM.lampR), TOWER.topY - 7 - MAST_LAMP.y + LAMP_R)

/**
 * The horizon: low hills on the left and a skyline on the right, in the free sky strip just above the service tiles.
 * They fill the gaps between the racks and antennas of tileprops.ts and stay under the big clouds, so each is a short run.
 */
export const HORIZON_OPACITY = 0.35
const run = (x: number, w: number): Box => bx(x, 106, w, 10)
export const HILLS: Box[] = [run(80, 76), run(180, 66), run(266, 60), run(350, 46), run(416, 60)]
export const SKYLINE: Box[] = [run(772, 124), run(920, 76), run(1072, 124)]
/** One hill: a single smooth hump on the bottom of its box. */
export const hillPath = ({ x, y, w, h }: Box) => `M${x} ${y + h}Q${x + w / 2} ${y - h} ${x + w} ${y + h}Z`
/** Skyline blocks standing on the bottom of the box, one every 10 units. */
export const BLOCK = { w: 8, heights: [6, 9, 5, 10, 7] }
export const skylineRects = ({ x, y, w, h }: Box): Box[] =>
  Array.from({ length: Math.floor((w + 2) / 10) }, (_, i) => bx(x + i * 10, y + h - BLOCK.heights[i % 5], BLOCK.w, BLOCK.heights[i % 5]))

/** Every box that is not part of the tower body, for overlap checks. */
export const towerSkyBoxes = (): { id: string; box: Box }[] => [
  { id: 'beacon', box: BEACON },
  ...insulatorRects().map((box, i) => ({ id: `insulator${i}`, box })),
  ...HILLS.map((box, i) => ({ id: `hills${i}`, box })),
  ...SKYLINE.map((box, i) => ({ id: `skyline${i}`, box })),
]
