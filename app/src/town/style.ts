import { bx, type Box } from './layout'

// One style for the regenerated town art (issue #74, art-direction.md sections 3, 4 and 6).
// Pure data: later layers draw these boxes with R/C/P from components/townShapes.tsx and take colours from PALETTE.

/** Stroke width of every outlined shape, in map units. The selection ring (5) is separate. */
export const STROKE = 2
/** Corner radius of props and cards. */
export const RADIUS = 4
/** Corner radius of building shells (as before). */
export const SHELL_RADIUS = 10
/** Corner radius of shelf slots. */
export const SLOT_RADIUS = 2
/** A prop smaller than this in either direction is dropped. */
export const MIN_PROP = 10
/** At most this many shapes make one prop: body, one accent, one outline. */
export const MAX_SHAPES_PER_PROP = 3
/** At most this many props make one room. */
export const MAX_PROPS_PER_ROOM = 12
/** Height of the band under the label card that stays free in every room. */
export const TOP_BAND = 56

/** Prop sizes in map units (Kiro is 54 high on the map). */
export const SIZE = {
  desk: { w: 56, h: 22 },
  monitor: { w: 18, h: 14 },
  sofa: { w: 44, h: 24 },
  tv: { w: 36, h: 22 },
  tvStand: { w: 28, h: 10 },
  lamp: { w: 8, h: 36 },
  shelf: { w: 60, h: 40 },
  plant: { w: 14, h: 22 },
  door: { w: 26, h: 44 },
} as const

/** A box of the given size standing on a floor line: its bottom edge is `floorY`. */
export const onFloor = (x: number, floorY: number, w: number, h: number): Box => bx(x, floorY - h, w, h)

/** Whole-number box, so the SVG stays crisp and the data stays short. */
export const propBox = (x: number, y: number, w: number, h: number): Box => bx(Math.round(x), Math.round(y), Math.round(w), Math.round(h))

/** True when the box is big enough to read (MIN_PROP). */
export const isReadable = (b: Box): boolean => b.w >= MIN_PROP && b.h >= MIN_PROP

/** True when `inner` lies fully inside `outer`. */
export const isInside = (inner: Box, outer: Box): boolean => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h

/** Inset a box by `d` on every side (outline gap, screen inside a frame). */
export const inset = (b: Box, d: number): Box => bx(b.x + d, b.y + d, b.w - 2 * d, b.h - 2 * d)

/** TV on a stand: the stand's bottom is on the floor line, the screen sits inside the body. Width `w` defaults to the standard 36. */
export function tv(x: number, floorY: number, w: number = SIZE.tv.w): { stand: Box; body: Box; screen: Box } {
  const stand = onFloor(x + (w - SIZE.tvStand.w) / 2, floorY, SIZE.tvStand.w, SIZE.tvStand.h)
  const body = bx(x, stand.y - SIZE.tv.h, w, SIZE.tv.h)
  return { stand: propBox(stand.x, stand.y, stand.w, stand.h), body, screen: inset(body, 3) }
}

/** Sofa facing the viewer: back, seat and two arms. `x` is the left edge. */
export function sofa(x: number, floorY: number, w: number = SIZE.sofa.w): { back: Box; seat: Box; armL: Box; armR: Box } {
  const h = SIZE.sofa.h
  const top = floorY - h
  const arm = 8
  return {
    back: bx(x + arm, top, w - 2 * arm, h * 0.6),
    seat: bx(x + arm, top + h * 0.6, w - 2 * arm, h * 0.4),
    armL: bx(x, top + 6, arm, h - 6),
    armR: bx(x + w - arm, top + 6, arm, h - 6),
  }
}

/** Floor lamp: a pole standing on the floor with a shade on top. `x` is the pole centre. */
export function lamp(x: number, floorY: number): { pole: Box; shade: Box } {
  const { w, h } = SIZE.lamp
  const shade = bx(x - w / 2 - 2, floorY - h, w + 4, 10)
  return { pole: bx(x - 1, floorY - h + 10, 2, h - 10), shade }
}

/** Shelf unit with a frame and a grid of slots (empty slots look intended at count 0). */
export function shelfUnit(x: number, floorY: number, cols: number, rows: number): { frame: Box; slots: Box[] } {
  const frame = onFloor(x, floorY, SIZE.shelf.w, SIZE.shelf.h)
  const pad = 3
  const w = (frame.w - pad * (cols + 1)) / cols
  const h = (frame.h - pad * (rows + 1)) / rows
  const slots: Box[] = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) slots.push(propBox(frame.x + pad + c * (w + pad), frame.y + pad + r * (h + pad), w, h))
  return { frame, slots }
}

/** Desk top with a monitor row on it. `monitors` are spread evenly over the top. */
export function deskWithMonitors(x: number, floorY: number, monitors: number): { top: Box; screens: Box[] } {
  const top = onFloor(x, floorY, SIZE.desk.w, SIZE.desk.h)
  const gap = (top.w - monitors * SIZE.monitor.w) / (monitors + 1)
  const screens = Array.from({ length: monitors }, (_, i) => propBox(top.x + gap + i * (SIZE.monitor.w + gap), top.y - SIZE.monitor.h, SIZE.monitor.w, SIZE.monitor.h))
  return { top, screens }
}
