// Static flags, bunting and a banner pole (decoration only, no behaviour, no timers, no waving).
// Pure data in SVG units of the town view box. Every item lies on free ground, clear of the buildings, streets,
// Kiro hit boxes and the other enrichments (flags.test.ts checks it).
import type { Box, Point } from './layout'

/** A string of small triangular pennants. The string sags by SAG between two end posts, pennants hang below it. */
export interface Bunting { box: Box; pennants: number }

export const SAG = 6
export const PENNANT_W = 8
export const PENNANT_H = 10

/** Bunting strung over the plaza above the park, between the east street and the bus stop. */
export const BUNTING: Bunting[] = [{ box: { x: 850, y: 230, w: 240, h: 20 }, pennants: 18 }]

/** A flag pole with a small flag at the top. The flag points right and fills the top of the box. */
export interface FlagPole { box: Box; flagW: number; flagH: number }

export const FLAG_W = 11
export const FLAG_H = 8

/** Poles beside the agency, beside the production company and at the west edge of the station entrance. */
export const FLAG_POLES: FlagPole[] = [
  { box: { x: 272, y: 394, w: 14, h: 42 }, flagW: FLAG_W, flagH: FLAG_H },
  { box: { x: 272, y: 454, w: 14, h: 44 }, flagW: FLAG_W, flagH: FLAG_H },
  { box: { x: 334, y: 556, w: 14, h: 46 }, flagW: FLAG_W, flagH: FLAG_H },
]

/** A taller pole with a hanging banner on the grass of the park, left of the pond. */
export const BANNER_POLE: Box = { x: 862, y: 360, w: 20, h: 64 }
/** Size of the banner cloth that hangs from the top bar of the banner pole. */
export const BANNER = { w: 14, h: 30 }

/** Height of the string of a bunting at fraction t (0 to 1) along it, measured from the top of its box. */
export const stringY = (b: Bunting, t: number): number => b.box.y + 1 + 4 * SAG * t * (1 - t)

/** The three corners of every pennant of a bunting. */
export function pennantTriangles(b: Bunting): Point[][] {
  return Array.from({ length: b.pennants }, (_, i) => {
    const t = (i + 0.5) / b.pennants
    const cx = b.box.x + t * b.box.w
    const y = stringY(b, t)
    return [{ x: cx - PENNANT_W / 2, y }, { x: cx + PENNANT_W / 2, y }, { x: cx, y: y + PENNANT_H }]
  })
}

/** Pole x of a flag pole, the flag spans from here to the right. */
export const poleX = (p: FlagPole): number => p.box.x + 1

/** Every box of the flags, for overlap checks. */
export function flagBoxes(): { id: string; box: Box }[] {
  return [
    ...BUNTING.map((b, i) => ({ id: `bunting${i}`, box: b.box })),
    ...FLAG_POLES.map((p, i) => ({ id: `pole${i}`, box: p.box })),
    { id: 'banner-pole', box: BANNER_POLE },
  ]
}
