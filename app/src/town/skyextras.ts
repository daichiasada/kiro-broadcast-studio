// Sky extras (decoration only, no behaviour, no timers, no motion, nothing that implies day or night).
// Pure data in SVG units of the town view box: a soft shade under every cloud, a faint contrail, a distant
// flock of tiny birds and a small balloon floating still. They sit in free sky, clear of the title, the radio
// tower, the Engineer Kiro, the existing clouds, birds and sun (skyextras.test.ts checks it).
import type { Box } from './layout'
import { SKY_CLOUDS, type SkyCloud } from './roofs'

/** The five big clouds of TownSky.tsx. The Engineer Kiro stands on the middle one. */
export const MAIN_CLOUDS: SkyCloud[] = [
  { cx: 600, cy: 104, rx: 120, ry: 18 },
  { cx: 545, cy: 94, rx: 50, ry: 20 },
  { cx: 665, cy: 94, rx: 56, ry: 20 },
  { cx: 1010, cy: 44, rx: 80, ry: 15 },
  { cx: 190, cy: 60, rx: 76, ry: 15 },
]

/** The soft underside of a cloud: an ellipse that lies wholly inside the cloud ellipse, so it adds no new extent. */
export const cloudShade = (c: SkyCloud): SkyCloud => ({ cx: c.cx, cy: c.cy + c.ry * 0.4, rx: c.rx * 0.6, ry: c.ry * 0.4 })
export const shadedClouds = (): SkyCloud[] => [...MAIN_CLOUDS, ...SKY_CLOUDS]

const grow = (b: Box, g: number): Box => ({ x: b.x - g, y: b.y - g, w: b.w + 2 * g, h: b.h + 2 * g })

/** A faint contrail: one straight line with round caps. Its box includes half the stroke width. */
export const CONTRAIL = { x0: 900, y0: 12, x1: 1040, y1: 22, w: 2 }
export const contrailBox = (): Box => grow({ x: CONTRAIL.x0, y: CONTRAIL.y0, w: CONTRAIL.x1 - CONTRAIL.x0, h: CONTRAIL.y1 - CONTRAIL.y0 }, CONTRAIL.w / 2)

/** A distant flock of three tiny birds. Each bird is a two-arc path inside its box, drawn with this stroke width. */
export const FLOCK_BIRD_W = 14
export const FLOCK_BIRD_H = 5
export const FLOCK_STROKE = 1.5
export const FLOCK: Box[] = [
  { x: 822, y: 14, w: FLOCK_BIRD_W, h: FLOCK_BIRD_H },
  { x: 842, y: 22, w: FLOCK_BIRD_W, h: FLOCK_BIRD_H },
  { x: 860, y: 12, w: FLOCK_BIRD_W, h: FLOCK_BIRD_H },
]
export const flockBirdBox = (b: Box): Box => grow(b, FLOCK_STROKE / 2)

/** A small balloon between the title and the radio tower: an envelope, two strings and a basket. */
export const BALLOON = { cx: 511, cy: 24, rx: 9, ry: 10, stroke: 1 }
export const BALLOON_BASKET: Box = { x: 507, y: 42, w: 8, h: 6 }
export const BALLOON_STRINGS: [number, number, number, number][] = [
  [505, 32, 508, 42],
  [517, 32, 514, 42],
]
export const balloonBox = (): Box => {
  const { cx, cy, rx, ry, stroke } = BALLOON
  const top = cy - ry - stroke / 2
  const bottom = BALLOON_BASKET.y + BALLOON_BASKET.h + stroke / 2
  return { x: cx - rx - stroke / 2, y: top, w: 2 * rx + stroke, h: bottom - top }
}

/** Every box of the sky extras, for overlap checks (drawn extents including stroke widths). */
export function skyExtraBoxes(): { id: string; box: Box }[] {
  return [
    { id: 'contrail', box: contrailBox() },
    ...FLOCK.map((b, i) => ({ id: `flock${i}`, box: flockBirdBox(b) })),
    { id: 'balloon', box: balloonBox() },
  ]
}
