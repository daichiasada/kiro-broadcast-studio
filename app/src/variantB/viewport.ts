import { VIEW, type Box } from '../town/layout'

/** Zoom range of the city map. 1 is the whole town fitted to the pane (the same size as variant A). */
export const ZOOM_MIN = 1
export const ZOOM_MAX = 3
export const ZOOM_STEP = 1.25

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const round2 = (v: number) => Math.round(v * 100) / 100

export const clampZoom = (z: number) => (Number.isFinite(z) ? round2(clamp(z, ZOOM_MIN, ZOOM_MAX)) : ZOOM_MIN)
/** One button or key step. `dir` is +1 (in) or -1 (out). */
export const stepZoom = (z: number, dir: 1 | -1) => clampZoom(dir > 0 ? z * ZOOM_STEP : z / ZOOM_STEP)
/** Ctrl + wheel and trackpad pinch: deltaY above 0 zooms out. */
export const wheelZoom = (z: number, deltaY: number) => clampZoom(z * Math.exp(-clamp(deltaY, -200, 200) * 0.0025))
/** Two-finger pinch: the zoom at the start scaled by how far the fingers moved apart. */
export const pinchZoom = (startZoom: number, startDist: number, dist: number) => (startDist > 0 ? clampZoom(startZoom * (dist / startDist)) : startZoom)

/** A scroll offset kept inside the content. */
export const clampScroll = (v: number, content: number, view: number) => clamp(v, 0, Math.max(0, content - view))

/** The scroll offset that keeps the content point at fraction `f` under `offset` px from the pane edge. */
export const anchorScroll = (f: number, offset: number, content: number, view: number) => clampScroll(f * content - offset, content, view)

export interface Metrics {
  scrollLeft: number
  scrollTop: number
  clientWidth: number
  clientHeight: number
  scrollWidth: number
  scrollHeight: number
}

/** The part of the map the pane shows, in the units of `world` (the city map box; A's town view box by default). */
export function viewRect(m: Metrics, world: Box = VIEW): Box {
  const sw = Math.max(1, m.scrollWidth)
  const sh = Math.max(1, m.scrollHeight)
  const w = clamp(m.clientWidth / sw, 0, 1)
  const h = clamp(m.clientHeight / sh, 0, 1)
  return { x: clamp(m.scrollLeft / sw, 0, 1 - w) * world.w + world.x, y: clamp(m.scrollTop / sh, 0, 1 - h) * world.h + world.y, w: w * world.w, h: h * world.h }
}

/** A point in the minimap (fractions 0..1 of its width and height) to the scroll offsets that centre the pane on it. */
export function recentre(nx: number, ny: number, m: Metrics): { left: number; top: number } {
  return {
    left: clampScroll(clamp(nx, 0, 1) * m.scrollWidth - m.clientWidth / 2, m.scrollWidth, m.clientWidth),
    top: clampScroll(clamp(ny, 0, 1) * m.scrollHeight - m.clientHeight / 2, m.scrollHeight, m.clientHeight),
  }
}

/** Pixel position inside the minimap box to fractions 0..1. */
export function miniPoint(clientX: number, clientY: number, r: { left: number; top: number; width: number; height: number }) {
  return { nx: clamp((clientX - r.left) / Math.max(1, r.width), 0, 1), ny: clamp((clientY - r.top) / Math.max(1, r.height), 0, 1) }
}
