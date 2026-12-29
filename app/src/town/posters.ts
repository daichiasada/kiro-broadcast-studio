// Static wall decoration (decoration only, no behaviour, no timers): small posters, notice boards and wall clocks.
// Pure data in SVG units of the town view box. Posters carry abstract bars or a star and no text. Clocks show a
// fixed, arbitrary time and never read the real one. Items hang on the thin outer strips of the two company
// buildings and on the grass strips against the outer walls of the station, clear of windows, doors, labels,
// Kiros and the other enrichments (posters.test.ts checks it).
import type { Box, Point } from './layout'

export type PosterKind = 'poster' | 'board' | 'clock'
export type PosterDesign = 'bars' | 'stars'
/** `tone` picks the paper colour of a poster from the palette (modulo its length). */
export interface WallItem { kind: PosterKind; box: Box; design?: PosterDesign; tone?: number }

export const WALL_ITEMS: WallItem[] = [
  // Ad agency: left strip below the shutter window, right strip between the square window and the awning.
  { kind: 'poster', box: { x: 36, y: 406, w: 18, h: 28 }, design: 'stars', tone: 0 },
  { kind: 'clock', box: { x: 248, y: 370, w: 14, h: 14 } },
  // Production company: left strip below the round window.
  { kind: 'poster', box: { x: 36, y: 620, w: 18, h: 26 }, design: 'bars', tone: 1 },
  // Station west wall, on the grass between the west street and the wall.
  { kind: 'board', box: { x: 334, y: 320, w: 16, h: 22 } },
  { kind: 'clock', box: { x: 336, y: 452, w: 14, h: 14 } },
  { kind: 'poster', box: { x: 336, y: 505, w: 14, h: 22 }, design: 'stars', tone: 2 },
  // Station east wall, between the wall and the east street.
  { kind: 'poster', box: { x: 772, y: 262, w: 14, h: 24 }, design: 'bars', tone: 3 },
  { kind: 'board', box: { x: 772, y: 350, w: 16, h: 24 } },
  { kind: 'clock', box: { x: 772, y: 452, w: 14, h: 14 } },
  { kind: 'poster', box: { x: 772, y: 500, w: 14, h: 22 }, design: 'bars', tone: 0 },
]

/** Fixed clock hands: angles in degrees clockwise from 12 o'clock, lengths as a fraction of the clock radius. */
export const CLOCK_HANDS = { hour: { angle: 300, len: 0.5 }, minute: { angle: 60, len: 0.8 } }

/** Paper notes pinned on a board as fractions of the board (x, y, w, h). */
export const BOARD_NOTES: [number, number, number, number][] = [
  [0.14, 0.14, 0.42, 0.34],
  [0.56, 0.4, 0.3, 0.3],
  [0.2, 0.58, 0.4, 0.28],
]

/** Bars of a poster as fractions of its width and height (x, height from the bottom). */
export const POSTER_BARS: [number, number][] = [[0.18, 0.3], [0.42, 0.5], [0.66, 0.4]]
export const POSTER_BAR_W = 0.18

export const center = (b: Box): Point => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })

/** Outer radius of a clock drawn in its box. */
export const clockRadius = (b: Box): number => Math.min(b.w, b.h) / 2

/** End point of a clock hand. */
export function handEnd(b: Box, hand: { angle: number; len: number }): Point {
  const c = center(b)
  const a = (hand.angle * Math.PI) / 180
  const r = clockRadius(b) * hand.len
  return { x: c.x + r * Math.sin(a), y: c.y - r * Math.cos(a) }
}

/** Corners of a five pointed star around (cx, cy) with outer radius r. */
export function starPoints(cx: number, cy: number, r: number): Point[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI * i) / 5
    const rr = i % 2 === 0 ? r : r * 0.45
    return { x: cx + rr * Math.sin(a), y: cy - rr * Math.cos(a) }
  })
}

/** The star of a poster: centered in the upper part of its box. */
export const posterStar = (b: Box): Point[] => starPoints(b.x + b.w / 2, b.y + b.h * 0.4, Math.min(b.w * 0.36, b.h * 0.25))

/** Every box of the wall items, for overlap checks. */
export function posterBoxes(): { id: string; box: Box }[] {
  return WALL_ITEMS.map((w, i) => ({ id: `${w.kind}${i}`, box: w.box }))
}
