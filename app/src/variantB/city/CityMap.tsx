import type { ReactNode } from 'react'
import { CITY, KIRO, type ZoneId } from '../kiro'
import {
  CITY_VIEW, COLS, DISTRICTS, ENTITIES, INTERSECTIONS, LANES, LEGEND, MARGIN, MAST_TOP, MIN_CITY_PX, ORIGIN, POND, ROADS, ROWS, SLAB, TREES, VOLUMES, YARD_TREES,
  centre, corners, iso, type Pt, type Rect, type Volume,
} from './grid'

/** Map text sizes in map units. At the smallest map width (MIN_CITY_PX) they are 11 CSS px or more (checked in city.test.tsx). */
export const LABEL_FONT = 16
export const LEGEND_FONT = 15

const pts = (a: Pt[]) => a.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
const rel = (p: Pt): Pt => ({ x: p.x - ORIGIN.x, y: p.y - ORIGIN.y })
const at = (gx: number, gy: number) => rel(iso(gx, gy))

/** Faces of an extruded block: roof, right wall (+gx) and left wall (+gy), as point lists. */
function faces(r: Rect, z: number, h: number): { top: Pt[]; right: Pt[]; left: Pt[] } {
  const { gx, gy, gw, gh } = r
  return {
    top: corners(r, z + h),
    right: [iso(gx + gw, gy, z + h), iso(gx + gw, gy + gh, z + h), iso(gx + gw, gy + gh, z), iso(gx + gw, gy, z)],
    left: [iso(gx, gy + gh, z + h), iso(gx + gw, gy + gh, z + h), iso(gx + gw, gy + gh, z), iso(gx, gy + gh, z)],
  }
}

function Block({ v }: { v: Volume }) {
  const t = CITY.zone[v.zone]
  const f = faces(v.rect, v.z ?? 0, v.h)
  return (
    <g data-block={v.id} stroke={CITY.slabSide} strokeWidth={1} strokeLinejoin="round">
      <polygon points={pts(f.left)} fill={t.left} />
      <polygon points={pts(f.right)} fill={t.right} />
      {v.h >= 40 && <polygon points={pts(f.left)} fill="url(#city-win-l)" stroke="none" />}
      {v.h >= 40 && <polygon points={pts(f.right)} fill="url(#city-win-r)" stroke="none" />}
      <polygon points={pts(f.top)} fill={t.top} />
    </g>
  )
}

/** Shared shapes, drawn once and placed with <use>: a rack of the cloud district, a house, a tree. Positions are relative to a tile corner. */
function Defs() {
  const rack = faces({ gx: 0.1, gy: 0.1, gw: 0.8, gh: 0.8 }, 0, 36)
  const home = faces({ gx: 0.3, gy: 0.3, gw: 1.4, gh: 1.4 }, 0, 34)
  const roofTop = rel(iso(1, 1, 62))
  const rr = CITY.zone.residential
  const cl = CITY.zone.cloud
  const shift = (a: Pt[]) => pts(a.map(rel))
  const ridge = [rel(iso(2 - 0.3, 0.3, 34)), rel(iso(2 - 0.3, 1.7, 34)), roofTop]
  const ridgeL = [rel(iso(0.3, 1.7, 34)), rel(iso(1.7, 1.7, 34)), roofTop]
  return (
    <defs>
      <pattern id="city-win-r" width="12" height="14" patternUnits="userSpaceOnUse" patternTransform="skewY(26.565)">
        <rect x="3" y="4" width="5" height="6" fill={KIRO.tint} opacity="0.55" />
      </pattern>
      <pattern id="city-win-l" width="12" height="14" patternUnits="userSpaceOnUse" patternTransform="skewY(-26.565)">
        <rect x="3" y="4" width="5" height="6" fill={KIRO.tint} opacity="0.4" />
      </pattern>
      <g id="city-rack" stroke={CITY.slabSide} strokeWidth={1} strokeLinejoin="round">
        <polygon points={shift(rack.left)} fill={cl.left} />
        <polygon points={shift(rack.right)} fill={cl.right} />
        <polygon points={shift(rack.top)} fill={cl.top} />
        <path d={`M${at(0.2, 0.9).x} ${at(0.2, 0.9).y - 8}l17 8.5M${at(0.2, 0.9).x} ${at(0.2, 0.9).y - 15}l17 8.5M${at(0.2, 0.9).x} ${at(0.2, 0.9).y - 22}l17 8.5`} stroke={KIRO.tint} strokeWidth={2} fill="none" />
      </g>
      <g id="city-home" stroke={CITY.slabSide} strokeWidth={1} strokeLinejoin="round">
        <polygon points={shift(home.left)} fill={rr.left} />
        <polygon points={shift(home.right)} fill={rr.right} />
        <polygon points={pts(ridgeL)} fill={rr.top} />
        <polygon points={pts(ridge)} fill={rr.right} />
        <polygon points={pts([rel(iso(0.3, 0.3, 34)), rel(iso(1.7, 0.3, 34)), roofTop])} fill={rr.left} stroke="none" opacity="0.6" />
      </g>
      <g id="city-tree">
        <rect x="-2" y="-10" width="4" height="12" fill={CITY.zone.park.left} />
        <ellipse cx="0" cy="-20" rx="11" ry="12" fill={CITY.zone.park.right} />
        <ellipse cx="-2" cy="-23" rx="8" ry="9" fill={CITY.zone.park.top} />
      </g>
    </defs>
  )
}

const centreOf = (v: Volume) => { const c = centre(v.rect); return c.gx + c.gy + ((v.z ?? 0) > 0 ? 0.01 : 0) }

interface Item { depth: number; key: string; node: ReactNode }

/** Blocks, houses, racks and trees in back-to-front order so near ones cover far ones. */
function scene(): Item[] {
  const items: Item[] = VOLUMES.map((v) => {
    let node: ReactNode
    if (v.kind === 'rack') {
      const p = at(Math.floor(v.rect.gx), Math.floor(v.rect.gy))
      node = <use data-block={v.id} href="#city-rack" x={ORIGIN.x + p.x} y={ORIGIN.y + p.y} />
    } else if (v.kind === 'home') {
      const p = at(Math.round(v.rect.gx - 0.3), Math.round(v.rect.gy - 0.3))
      node = <use data-block={v.id} href="#city-home" x={ORIGIN.x + p.x} y={ORIGIN.y + p.y} />
    } else node = <Block v={v} />
    return { depth: centreOf(v), key: v.id, node }
  })
  const tree = ([gx, gy]: [number, number], i: number, tag: string): Item => {
    const p = iso(gx, gy)
    return { depth: gx + gy, key: `${tag}${i}`, node: <use href="#city-tree" x={p.x} y={p.y} /> }
  }
  items.push(...TREES.map((t, i) => tree(t, i, 'tree')), ...YARD_TREES.map((t, i) => tree(t, i, 'yard')))
  return items.sort((a, b) => a.depth - b.depth)
}

function Land() {
  const a = iso(-MARGIN, -MARGIN)
  const b = iso(COLS + MARGIN, -MARGIN)
  const c = iso(COLS + MARGIN, ROWS + MARGIN)
  const d = iso(-MARGIN, ROWS + MARGIN)
  const down = (p: Pt) => ({ x: p.x, y: p.y + SLAB })
  return (
    <g>
      <polygon points={pts([d, c, down(c), down(d)])} fill={CITY.slabSide} />
      <polygon points={pts([c, b, down(b), down(c)])} fill={CITY.slabSide} stroke={KIRO.accentDeepest} strokeWidth={1} />
      <polygon points={pts([a, b, c, d])} fill={CITY.land} stroke={KIRO.accentDeepest} strokeWidth={2} />
    </g>
  )
}

function Ground() {
  const road = ROADS.map((r) => `M${corners(r).map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}Z`).join('')
  const lane = (l: (typeof LANES)[number]) => {
    const [a, b] = [iso(...l.from), iso(...l.to)]
    return <line key={`${l.from}${l.to}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
  }
  const zebra = INTERSECTIONS.flatMap((r) => {
    const e = 0.1
    const s = [[r.gx + e, r.gy + e, r.gx + 1 - e, r.gy + e], [r.gx + 1 - e, r.gy + e, r.gx + 1 - e, r.gy + 1 - e], [r.gx + 1 - e, r.gy + 1 - e, r.gx + e, r.gy + 1 - e], [r.gx + e, r.gy + 1 - e, r.gx + e, r.gy + e]]
    return s.map(([x1, y1, x2, y2], i) => {
      const [a, b] = [iso(x1, y1), iso(x2, y2)]
      return <line key={`${r.gx}${r.gy}${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
    })
  })
  return (
    <g>
      {DISTRICTS.map((d) => {
        const t = CITY.zone[d.zone]
        return <polygon key={d.id} data-district={d.id} points={pts(corners(d.rect))} fill={t.ground} stroke={t.edge} strokeWidth={2} strokeLinejoin="round" />
      })}
      <path d={road} fill={CITY.road} stroke={CITY.roadEdge} strokeWidth={1.5} strokeLinejoin="round" />
      <g stroke={CITY.lane} strokeWidth={2.5} strokeDasharray="9 9" opacity={0.75}>{LANES.map(lane)}</g>
      <g stroke={CITY.lane} strokeWidth={5} strokeDasharray="3 4" opacity={0.55}>{zebra}</g>
      {/* The production lot is fenced; the homes have yards; the park has a pond. */}
      <polygon points={pts(corners({ gx: 0.1, gy: 4.1, gw: 3.8, gh: 3.8 }))} fill="none" stroke={CITY.zone.production.edge} strokeWidth={2} strokeDasharray="10 6" opacity={0.7} />
      {[10, 12, 14].map((gx) => <polygon key={gx} points={pts(corners({ gx: gx + 0.08, gy: 9.08, gw: 1.84, gh: 1.84 }))} fill={CITY.zone.residential.ground} stroke={CITY.zone.residential.top} strokeWidth={1.5} strokeDasharray="4 4" opacity={0.9} />)}
      <polygon points={pts(corners(POND))} fill={CITY.zone.cloud.left} stroke={CITY.zone.cloud.edge} strokeWidth={2} />
      <polygon points={pts(corners({ gx: 12.3, gy: 5.3, gw: 1.4, gh: 1.4 }))} fill={CITY.zone.cloud.right} opacity={0.6} />
    </g>
  )
}

function Mast() {
  const base = iso(7, 1, ENTITIES.tower.height)
  const e = CITY.zone.broadcast
  const w = 12
  return (
    <g aria-hidden="true">
      <path d={`M${base.x} ${base.y}V${MAST_TOP.y}M${base.x - w} ${base.y - 22}H${base.x + w}M${base.x - w + 4} ${base.y - 40}H${base.x + w - 4}`} stroke={e.label} strokeWidth={3} strokeLinecap="round" fill="none" />
      <path d={`M${MAST_TOP.x - 18} ${MAST_TOP.y - 6}a22 22 0 0 1 36 0M${MAST_TOP.x - 28} ${MAST_TOP.y - 14}a36 36 0 0 1 56 0`} stroke={e.edge} strokeWidth={2.5} fill="none" strokeLinecap="round" opacity={0.8} />
      <circle className="city-beacon" cx={MAST_TOP.x} cy={MAST_TOP.y} r={6} fill={e.edge} stroke={KIRO.text} strokeWidth={1.5} />
    </g>
  )
}

function Labels() {
  return (
    <g fontSize={LABEL_FONT} fontWeight={700} textAnchor="middle" stroke={KIRO.page} strokeWidth={5} strokeLinejoin="round" paintOrder="stroke" style={{ letterSpacing: '0.04em' }}>
      {DISTRICTS.filter((d) => d.label).map((d) => {
        const p = iso(d.label![0], d.label![1], d.label![2])
        return <text key={d.id} data-district-label={d.id} x={p.x} y={p.y} fill={CITY.zone[d.zone].label}>{d.name}</text>
      })}
    </g>
  )
}

const ROW = 22
function Legend() {
  const y0 = CITY_VIEW.h - (LEGEND.length + 1) * ROW - 14
  return (
    <g data-legend transform={`translate(18 ${y0})`} fontSize={LEGEND_FONT}>
      <text y={LEGEND_FONT} fill={KIRO.textMuted} fontWeight={700}>Zoning</text>
      {LEGEND.map((l, i) => {
        const t = CITY.zone[l.zone as ZoneId]
        return (
          <g key={l.zone} transform={`translate(0 ${(i + 1) * ROW + 10})`}>
            <rect y={-LEGEND_FONT + 3} width={16} height={16} rx={3} fill={t.top} stroke={t.edge} strokeWidth={2} />
            <text x={24} fill={t.label}>{l.name}</text>
          </g>
        )
      })}
    </g>
  )
}

const SCENE = scene()

/**
 * The B whole-town view (R9.1): an isometric grid city with districts, roads, zoning ground colours and extruded blocks.
 * Static art only. No timers or per-frame code (R9.6); the one lamp blink is CSS and stops under reduced motion.
 * Buildings are placeholders; selection, tooltips and Kiros arrive with the next slice.
 */
export function CityMap() {
  return (
    <svg
      data-city-map
      viewBox={`${CITY_VIEW.x} ${CITY_VIEW.y} ${CITY_VIEW.w} ${CITY_VIEW.h}`}
      className="mx-auto w-full lg:max-h-[calc(100vh-170px)]"
      style={{ minWidth: MIN_CITY_PX }}
      role="img"
      aria-label="Kiro city map: broadcast station with a radio tower, creative district, production lot, residential district with three homes, cloud services district with seven racks, a park and downtown blocks"
    >
      <Defs />
      <Land />
      <Ground />
      {SCENE.map((i) => <g key={i.key}>{i.node}</g>)}
      <Mast />
      <Labels />
      <Legend />
    </svg>
  )
}
