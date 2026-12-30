import type { KeyboardEvent, PointerEvent } from 'react'
import type { Box } from '../town/layout'
import { BEAMS, CITY_VIEW, CLOUD_DECK, COLS, DISTRICTS, ENTITIES, MARGIN, ROADS, ROWS, SLAB, corners, iso, type Pt } from './city/grid'
import { CITY, KIRO } from './kiro'
import { miniPoint } from './viewport'

interface Props {
  /** The part of the town the pane shows, in view box units. */
  view: Box
  /** Fractions 0..1 of the town; `smooth` is false while dragging. */
  onGo: (nx: number, ny: number, smooth: boolean) => void
  /** Arrow keys: a step as a fraction of the town. */
  onNudge: (dx: number, dy: number) => void
}

const pts = (a: Pt[]) => a.map((p) => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' ')
const land = pts([iso(-MARGIN, -MARGIN), iso(COLS + MARGIN, -MARGIN), iso(COLS + MARGIN, ROWS + MARGIN), iso(-MARGIN, ROWS + MARGIN)])

/** A small drawn schematic of the town with the visible area outlined. Click, drag or arrow keys to move the view. */
export function Minimap({ view, onGo, onNudge }: Props) {
  const go = (e: PointerEvent<HTMLButtonElement>, smooth: boolean) => {
    const { nx, ny } = miniPoint(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())
    onGo(nx, ny, smooth)
  }
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    const d: Record<string, [number, number]> = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }
    if (d[e.key]) { e.preventDefault(); onNudge(...d[e.key]) }
    else if (e.key === 'Home') { e.preventDefault(); onGo(0.5, 0.5, true) }
  }
  return (
    <button
      type="button"
      className="city-mini"
      data-minimap
      aria-label="Minimap. Click or drag to move the view, or use the arrow keys."
      onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); go(e, true) }}
      onPointerMove={(e) => { if (e.buttons & 1) go(e, false) }}
      onKeyDown={key}
    >
      <svg viewBox={`${CITY_VIEW.x} ${CITY_VIEW.y} ${CITY_VIEW.w} ${CITY_VIEW.h}`} aria-hidden="true" focusable="false">
        <rect x={0} y={0} width={CITY_VIEW.w} height={CITY_VIEW.h} fill={KIRO.page} />
        <polygon points={land} fill={CITY.land} stroke={KIRO.accentDeepest} strokeWidth={SLAB / 3} />
        {DISTRICTS.map((d) => <polygon key={d.id} points={pts(corners(d.rect))} fill={CITY.zone[d.zone].top} opacity={0.8} />)}
        {ROADS.map((r, i) => <polygon key={i} points={pts(corners(r))} fill={CITY.road} />)}
        {(['station', 'agency', 'production'] as const).map((id) => <polygon key={id} points={pts(corners(ENTITIES[id].footprint))} fill={KIRO.text} stroke={KIRO.accent} strokeWidth={6} />)}
        {BEAMS.map((b) => <line key={b.id} x1={b.from.x} y1={b.from.y} x2={b.to.x} y2={b.to.y} stroke={KIRO.accentHi} strokeWidth={5} />)}
        <polygon data-minimap-cloud points={pts(corners(CLOUD_DECK.rect, CLOUD_DECK.z))} fill={KIRO.tint} stroke={KIRO.accentHi} strokeWidth={10} strokeLinejoin="round" />
        <rect data-minimap-view x={view.x} y={view.y} width={view.w} height={view.h} fill="rgb(197 158 255 / 0.2)" stroke={KIRO.accentHi} strokeWidth={14} />
      </svg>
    </button>
  )
}
