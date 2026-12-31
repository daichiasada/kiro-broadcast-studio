import type { ComponentProps, ReactNode } from 'react'
import type { Town } from '../../components/Town'
import { DELIVER_MS, REPORT_MS } from '../../useCmPipeline'
import { DELIVER_PROGRAM_MS, REPORT_PROGRAM_MS } from '../../useProduction'
import { PALETTE } from '../../town/palette'
import { signalOf, type Signal } from '../../town/signal'
import { CITY, KIRO, type ZoneId } from '../kiro'
import {
  CITY_VIEW, COLS, DISTRICTS, ENTITIES, HOME_HEIGHT, HOME_WALL, INTERSECTIONS, LANES, LEGEND, MARGIN, MAST_TOP, MIN_CITY_PX, POD_H, POND, ROADS, ROWS, SLAB, TILE_SLOTS, TREES, VOLUMES, YARD_TREES,
  centre, corners, iso, type Pt, type Volume,
} from './grid'
import { Block, faces, pts, rel } from './draw'
import { Company, Home, HomeChips, type HomeId, type HomeOpen, OnAirPlate, Pod, RackNames, Station } from './CityBuildings'
import { BeamEnds, Beams, CloudDeck, CloudShadow } from './CityClouds'
import { CityKiros, CityTravellers } from './CityActors'

/** Map text sizes in map units. At the smallest map width (MIN_CITY_PX) they are 11 CSS px or more (checked in city.test.tsx). */
export const LABEL_FONT = 16
export const LEGEND_FONT = 15

/** Shared shapes, drawn once and placed with <use>: a service pod of the cloud deck, a house, a tree. Positions are relative to a tile corner. */
function Defs() {
  const pod = faces({ gx: 0, gy: 0, gw: 0.8, gh: 0.8 }, 0, POD_H)
  const home = faces({ gx: 0.12, gy: 0.12, gw: 1.76, gh: 1.76 }, 0, HOME_WALL)
  const roofTop = rel(iso(1, 1, HOME_HEIGHT))
  const rr = CITY.zone.residential
  const cl = CITY.zone.cloud
  const shift = (a: Pt[]) => pts(a.map(rel))
  const ridge = [rel(iso(1.88, 0.12, HOME_WALL)), rel(iso(1.88, 1.88, HOME_WALL)), roofTop]
  const ridgeL = [rel(iso(0.12, 1.88, HOME_WALL)), rel(iso(1.88, 1.88, HOME_WALL)), roofTop]
  return (
    <defs>
      <pattern id="city-win-r" width="12" height="14" patternUnits="userSpaceOnUse" patternTransform="skewY(26.565)">
        <rect x="3" y="4" width="5" height="6" fill={KIRO.tint} opacity="0.55" />
      </pattern>
      <pattern id="city-win-l" width="12" height="14" patternUnits="userSpaceOnUse" patternTransform="skewY(-26.565)">
        <rect x="3" y="4" width="5" height="6" fill={KIRO.tint} opacity="0.4" />
      </pattern>
      <g id="city-pod" stroke={CITY.slabSide} strokeWidth={1} strokeLinejoin="round">
        <polygon points={shift(pod.left)} fill={cl.left} />
        <polygon points={shift(pod.right)} fill={cl.right} />
        <polygon points={shift(pod.top)} fill={cl.top} />
        <path d={[8, 14, 20].map((z) => `M${rel(iso(0.1, 0.8, z)).x} ${rel(iso(0.1, 0.8, z)).y}L${rel(iso(0.7, 0.8, z)).x} ${rel(iso(0.7, 0.8, z)).y}`).join('')} stroke={KIRO.tint} strokeWidth={2} fill="none" />
      </g>
      <g id="city-home" stroke={CITY.slabSide} strokeWidth={1} strokeLinejoin="round">
        <polygon points={shift(home.left)} fill={rr.left} />
        <polygon points={shift(home.right)} fill={rr.right} />
        <polygon points={pts(ridgeL)} fill={rr.top} />
        <polygon points={pts(ridge)} fill={rr.right} />
        <polygon points={pts([rel(iso(0.12, 0.12, HOME_WALL)), rel(iso(1.88, 0.12, HOME_WALL)), roofTop])} fill={rr.left} stroke="none" opacity="0.6" />
      </g>
      <g id="city-tree">
        <rect x="-2" y="-10" width="4" height="12" fill={CITY.zone.park.left} />
        <ellipse cx="0" cy="-20" rx="11" ry="12" fill={CITY.zone.park.right} />
        <ellipse cx="-2" cy="-23" rx="8" ry="9" fill={CITY.zone.park.top} />
      </g>
    </defs>
  )
}

/** Slot indices in drawing order: far pods first, so near ones cover them. */
const PODS_BACK_TO_FRONT = TILE_SLOTS.map((_, i) => i).sort((a, b) => TILE_SLOTS[a].footprint.gx + TILE_SLOTS[a].footprint.gy - TILE_SLOTS[b].footprint.gx - TILE_SLOTS[b].footprint.gy)

type MapProps = Omit<ComponentProps<typeof Town>, 'openBuilding'> & { openBuilding?: ComponentProps<typeof Town>['openBuilding'] } & Partial<HomeOpen>

export const centreOf = (v: Volume) => { const c = centre(v.rect); return c.gx + c.gy + ((v.z ?? 0) > 0 ? 0.01 : 0) }
const NOOP = (_id: HomeId) => {}
const HANDLED = new Set(['datacenter', 'station', 'tower-base', 'tower-top', 'agency', 'production', 'home1', 'home2', 'home3'])

/** Draw depth of the station hall; the beams sit just behind it. Exported so the tests can check what is drawn over each opening. */
export const STATION_DEPTH = 9.5

interface Item { depth: number; key: string; node: ReactNode }

/** Blocks, buildings, houses and trees in back-to-front order so near ones cover far ones. */
function scene(p: MapProps): Item[] {
  const open = p.openBuilding ?? null
  const pick = { selected: p.selected, onSelect: p.onSelect }
  const items: Item[] = VOLUMES.filter((v) => !HANDLED.has(v.id)).map((v) => ({ depth: centreOf(v), key: v.id, node: <Block v={v} /> }))
  items.push({ depth: STATION_DEPTH, key: 'station', node: <Station open={open === 'station'} shelf={Math.min(p.shelf, 5)} programShelf={Math.min(p.programShelf, 6)} {...pick} /> })
  items.push({ depth: centreOf(VOLUMES.find((v) => v.id === 'datacenter')!), key: 'datacenter', node: <Block v={VOLUMES.find((v) => v.id === 'datacenter')!} /> })
  for (const id of ['agency', 'production'] as const) items.push({ depth: centreOf(VOLUMES.find((v) => v.id === id)!), key: id, node: <Company id={id} open={open === id} {...pick} /> })
  for (const id of ['home1', 'home2', 'home3'] as const) { const c = centre(ENTITIES[id].footprint); items.push({ depth: c.gx + c.gy, key: id, node: <Home id={id} tv={p.tv} openHome={p.openHome ?? null} onOpenHome={p.onOpenHome ?? NOOP} /> }) }
  const tree = ([gx, gy]: [number, number], i: number, tag: string): Item => {
    const q = iso(gx, gy)
    return { depth: gx + gy, key: `${tag}${i}`, node: <use href="#city-tree" x={q.x} y={q.y} /> }
  }
  items.push(...TREES.map((t, i) => tree(t, i, 'tree')), ...YARD_TREES.map((t, i) => tree(t, i, 'yard')))
  // The beams run between the roofs and the deck, in front of the agency and production lots but behind the station hall, so its walls, openings and Kiros stay clear.
  items.push({ depth: 9.4, key: 'beams', node: <Beams /> })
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

const SIGNAL_WORD: Record<Signal, string> = { on: 'on air', news: 'news bulletin', off: 'stand by' }

/** The radio mast. Its beacon follows the tower signal of A (signalOf): steady violet on air, red pulse for news, dim off air. */
function Mast({ signal }: { signal: Signal }) {
  const base = iso(7, 1, ENTITIES.tower.height)
  const e = CITY.zone.broadcast
  const w = 12
  const lit = signal !== 'off'
  const colour = signal === 'news' ? PALETTE.emergency : lit ? e.edge : KIRO.borderStrong
  return (
    <g data-tower data-signal={signal} aria-hidden="true">
      <path d={`M${base.x} ${base.y}V${MAST_TOP.y}M${base.x - w} ${base.y - 22}H${base.x + w}M${base.x - w + 4} ${base.y - 40}H${base.x + w - 4}`} stroke={e.label} strokeWidth={3} strokeLinecap="round" fill="none" />
      <path d={`M${MAST_TOP.x - 18} ${MAST_TOP.y - 6}a22 22 0 0 1 36 0M${MAST_TOP.x - 28} ${MAST_TOP.y - 14}a36 36 0 0 1 56 0`} stroke={colour} strokeWidth={2.5} fill="none" strokeLinecap="round" opacity={lit ? 0.9 : 0.35} />
      <circle className={signal === 'on' ? 'city-beacon' : signal === 'news' ? 'beacon-alert' : undefined} cx={MAST_TOP.x} cy={MAST_TOP.y} r={6} fill={colour} stroke={KIRO.text} strokeWidth={1.5} />
      <title>{`Radio tower: ${SIGNAL_WORD[signal]}`}</title>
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


/**
 * The B whole-town view (R9.1): an isometric grid city. It takes A's town props and offers everything A's town does:
 * the station hall with its three floors, the ad agency and production buildings (click opens the cutaway), three homes
 * with a TV each, the cloud deck with a pod per service tile, every Kiro, bubbles, the emergency frame and the
 * CM tape, program reel and report runners on the roads. No timers or per-frame code (R9.6); motion is CSS only.
 */
export function CityMap(p: MapProps) {
  const items = scene(p)
  const sign = iso(5.2, 0, 0)
  return (
    <svg
      data-city-map
      viewBox={`${CITY_VIEW.x} ${CITY_VIEW.y} ${CITY_VIEW.w} ${CITY_VIEW.h}`}
      className="mx-auto w-full lg:max-h-[calc(100vh-170px)]"
      style={{ minWidth: MIN_CITY_PX }}
      role="img"
      aria-label="Kiro city map: broadcast station with three floors and a radio tower, creative district, production lot, residential district with three homes, cloud services on a floating cloud deck with seven service pods, a park and downtown blocks"
    >
      <Defs />
      <Land />
      <Ground />
      {/* Before the buildings in the tab order, as in A */}
      <OnAirPlate line={p.onAirLine ?? 'On air: Stand by'} onWatch={p.onWatch ?? (() => {})} x={sign.x - 250} y={52} />
      <CloudShadow />
      {items.map((i) => <g key={i.key}>{i.node}</g>)}
      <BeamEnds />
      <HomeChips tv={p.tv} onOpenHome={p.onOpenHome} />
      <CloudDeck>{PODS_BACK_TO_FRONT.map((i) => <Pod key={i} index={i} tile={p.tiles[i]} {...{ selected: p.selected, onSelect: p.onSelect }} />)}</CloudDeck>
      <Mast signal={signalOf(p.block)} />
      <RackNames tiles={p.tiles} />
      <Labels />
      <Legend />
      <CityTravellers tape={p.tape} report={p.report} reel={p.reel} programReport={p.programReport} ms={{ tape: DELIVER_MS, report: REPORT_MS, reel: DELIVER_PROGRAM_MS, programReport: REPORT_PROGRAM_MS }} />
      <CityKiros station={p.station} selected={p.selected} bubbles={p.bubbles} blinking={p.blinking} habit={p.habit} ambient={p.ambient} onSelect={p.onSelect} />
      {p.emergency && <rect x={4} y={4} width={CITY_VIEW.w - 8} height={CITY_VIEW.h - 8} rx={18} fill="none" stroke={PALETTE.emergency} strokeWidth={8} className="emergency-frame" pointerEvents="none" aria-hidden="true" />}
    </svg>
  )
}
