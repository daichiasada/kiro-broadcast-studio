import type { KeyboardEvent, PointerEvent } from 'react'
import { BUILDING_BOX, GROUND_PARK, HOUSE_BOX, STREETS, TREES, VIEW, type Box } from '../town/layout'
import { PALETTE } from '../town/palette'
import { KIRO } from './kiro'
import { miniPoint } from './viewport'

interface Props {
  /** The part of the town the pane shows, in view box units. */
  view: Box
  /** Fractions 0..1 of the town; `smooth` is false while dragging. */
  onGo: (nx: number, ny: number, smooth: boolean) => void
  /** Arrow keys: a step as a fraction of the town. */
  onNudge: (dx: number, dy: number) => void
}

const R = (b: Box, fill: string, key: string, extra?: object) => <rect key={key} x={b.x} y={b.y} width={b.w} height={b.h} fill={fill} {...extra} />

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
      <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} aria-hidden="true" focusable="false">
        {R(VIEW, PALETTE.ground, 'ground')}
        {R({ x: 0, y: 0, w: VIEW.w, h: 180 }, PALETTE.sky, 'sky')}
        {R(GROUND_PARK, PALETTE.tree, 'park', { opacity: 0.55 })}
        {TREES.map((t, i) => <circle key={`t${i}`} cx={t.x} cy={t.y} r={22} fill={PALETTE.park.pad} />)}
        {STREETS.map((s) => R(s.box, PALETTE.street, `s${s.id}`))}
        {(['agency', 'production', 'station'] as const).map((id) => R(BUILDING_BOX[id], PALETTE.building[id], id, { stroke: KIRO.accent, strokeWidth: 8 }))}
        {(['home1', 'home2', 'home3'] as const).map((id) => R(HOUSE_BOX[id], PALETTE.house, id, { stroke: KIRO.accent, strokeWidth: 6 }))}
        <rect data-minimap-view x={view.x} y={view.y} width={view.w} height={view.h} fill="rgb(197 158 255 / 0.2)" stroke={KIRO.accentHi} strokeWidth={14} />
      </svg>
    </button>
  )
}
