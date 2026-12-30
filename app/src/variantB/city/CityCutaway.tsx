import type { ComponentProps, KeyboardEvent, ReactNode } from 'react'
import { BUILDINGS, KIROS, roomById, type RoomId } from '../../catalog'
import { bubbleFor } from '../../ambient'
import { KiroCharacter } from '../../components/KiroCharacter'
import type { Town } from '../../components/Town'
import { PALETTE } from '../../town/palette'
import { CITY, KIRO } from '../kiro'
import { HIT_R } from './CityActors'
import { STATION_NAME } from './CityBuildings'
import { ORIGIN, iso } from './grid'
import { EnvelopeIcon, Furniture, ReelIcon, Shell, TapeIcon, WallItems, pieceDepth } from './room'
import { CUTAWAY_ZONE, FLOOR_NO, ROOM_KIRO_SCALE, cutawayPlan, roomPoint, roomSpot, type CutawayId, type PlanRoom, type RoomKey } from './rooms'

/** Fonts of the cutaway in map units. The svg is at least `MIN_TEXT_PX` wide in px per FONT, see `cutawayMinPx`. */
export const CUT_FONT = 13
export const CUT_TITLE_FONT = 15
const MIN_TEXT_PX = 11
/** Smallest svg width in CSS px at which the cutaway text is 11 px or more. */
export const cutawayMinPx = (id: CutawayId): number => Math.ceil((MIN_TEXT_PX * cutawayPlan(id).w) / CUT_FONT)

type TownProps = ComponentProps<typeof Town>
export type CutawayProps = Omit<TownProps, 'openBuilding'> & { openBuilding: CutawayId }

const BUILDING_LABEL = { agency: 'Ad Agency', production: 'Production Company', station: 'Broadcast Station' } as const
const press = (f: () => void) => (e: KeyboardEvent) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f() }
}

/** Where a Kiro of the cutaway stands: the room origin plus the floor spot, as map units in the cutaway view. */
export function cutawayKiroPoint(room: PlanRoom, n: number) {
  const [gx, gy] = roomSpot(room.def, n)
  const q = roomPoint(gx, gy)
  return { x: room.ox + q.x, y: room.oy + q.y }
}

/** The Kiros in one room: residents first, visitors after them, so each one takes its own spot. */
function kirosIn(station: TownProps['station'], room: RoomKey) {
  const here = KIROS.filter((k) => station[k.slug].room === room)
  return [...here.filter((k) => k.homeRoom === room), ...here.filter((k) => k.homeRoom !== room)]
}

/**
 * B's own cutaway (R11): every room of the opened building as an isometric room box in the Kiro palette, cut away on its
 * near sides. It takes the props of A's Town and keeps its data: the building button, floor labels with their IT layer,
 * the Kiros of the rooms with their bubbles, the TV state of each home, the CM and program shelves, and the deliveries.
 * No timers (R9.6); the only motion is CSS and stops under prefers-reduced-motion.
 */
export function CityCutaway(p: CutawayProps) {
  const id = p.openBuilding
  const plan = cutawayPlan(id)
  const zone = CITY.zone[CUTAWAY_ZONE[id]]
  const isHome = id.startsWith('home')
  const name = isHome ? roomById(id as RoomId).name : (BUILDINGS.find((b) => b.id === id)?.name ?? BUILDING_LABEL[id as keyof typeof BUILDING_LABEL])
  const shell = plan.shell
  const pick = () => p.onSelect(`bld:${id}`)
  const counts = { cm: p.shelf, program: p.programShelf }
  const door = (r: PlanRoom) => iso(...r.def.doorSpot)
  const flying = (gx: number, gy: number, z: number) => iso(gx, gy, z)
  const frame = isHome ? { 'data-house': id } : { 'data-building': id, role: 'button', tabIndex: 0, 'aria-label': `${BUILDING_LABEL[id as keyof typeof BUILDING_LABEL]}, open the inside view`, 'aria-expanded': true, onClick: pick, onKeyDown: press(pick) }
  return (
    <svg
      data-city-cutaway={id}
      data-view={id}
      viewBox={`0 0 ${plan.w} ${plan.h}`}
      className="mx-auto w-full lg:max-h-[calc(100vh-170px)]"
      style={{ minWidth: cutawayMinPx(id), maxWidth: plan.w * 1.5 }}
      role="group"
      aria-label={`Inside the ${name}`}
    >
      <g className="city-cut" {...frame}>
        <rect x={shell.x} y={4} width={shell.w} height={plan.h - 8} rx={10} fill={zone.ground} stroke={zone.edge} strokeWidth={2} />
        <rect x={shell.x} y={4} width={shell.w} height={36} rx={10} fill={zone.left} stroke={zone.edge} strokeWidth={2} />
        <text data-station-sign={id === 'station' ? '' : undefined} x={plan.w / 2} y={28} textAnchor="middle" fontSize={CUT_TITLE_FONT} fontWeight={700} fill={KIRO.text}>{id === 'station' ? STATION_NAME : name}</text>
        <g data-cutaway={id} aria-hidden="false">
          {plan.rooms.map((r) => {
            const room = roomById(r.def.id)
            const no = FLOOR_NO[r.def.id]
            return (
              <g key={r.def.id} data-floor={r.def.id}>
                <g transform={`translate(${r.ox - ORIGIN.x} ${r.oy - ORIGIN.y})`}>
                  <Shell r={r.def} />
                  <WallItems r={r.def} />
                  <g aria-hidden="true">
                    {[...r.def.pieces].sort((a, b) => pieceDepth(a) - pieceDepth(b)).map((q, i) => {
                      const f = <Furniture key={i} piece={q} tv={p.tv} counts={counts} />
                      return q.kind === 'tv' ? <g key={i} data-tv={r.def.id} data-tv-state={p.tv}>{f}</g> : f
                    })}
                  </g>
                </g>
                <rect x={shell.x + 10} y={r.strip} width={shell.w - 20} height={34} rx={6} fill={KIRO.surface} stroke={zone.edge} strokeWidth={1} />
                <text x={shell.x + 20} y={r.strip + 14} fontSize={CUT_FONT} fontWeight={700} fill={KIRO.text}>{no ? `${no} ${room.name}` : room.name}</text>
                <text x={shell.x + 20} y={r.strip + 29} fontSize={CUT_FONT} fill={KIRO.textMuted}>{`Layer: ${room.layer}`}</text>
              </g>
            )
          })}
        </g>
        <Deliveries p={p} plan={plan.rooms} door={door} at={flying} />
      </g>
      {plan.rooms.flatMap((r) =>
        kirosIn(p.station, r.def.id).map((k, n) => {
          const pt = cutawayKiroPoint(r, n)
          const habit = p.habit?.slug === k.slug ? p.habit : null
          return (
            <g key={k.slug} className="kiro-pos" style={{ transform: `translate(${pt.x}px, ${pt.y}px)` }}>
              <circle data-kiro-hit={k.slug} cx={0} cy={-(90 * ROOM_KIRO_SCALE) / 2} r={HIT_R} fill="transparent" className="city-kiro-hit" onClick={() => p.onSelect(k.slug)} />
              <g transform={`scale(${ROOM_KIRO_SCALE})`}>
                <KiroCharacter name={k.name} slug={k.slug} persona={k.persona} state={p.station[k.slug].state} blinking={!!p.blinking[k.slug]} habit={habit?.id} habitT={habit?.t} selected={p.selected === k.slug} onClick={() => p.onSelect(k.slug)} />
              </g>
            </g>
          )
        }),
      )}
      {plan.rooms.flatMap((r) =>
        kirosIn(p.station, r.def.id).map((k, n) => {
          const bubble = bubbleFor(k.slug, p.bubbles, p.ambient)
          if (!bubble) return null
          const pt = cutawayKiroPoint(r, n)
          const bw = Math.min(240, plan.w - 20)
          const x = Math.min(plan.w - bw - 6, Math.max(6, pt.x - bw / 2))
          return (
            <foreignObject key={k.slug} x={x} y={Math.max(2, pt.y - 90 * ROOM_KIRO_SCALE - 94)} width={bw} height={90} style={{ pointerEvents: 'none' }}>
              <div className="bubble-wrap">
                {bubble.ambient ? <div className="bubble" data-ambient="true" aria-live="off">{bubble.text}</div> : <div className="bubble" role="status">{bubble.text}</div>}
              </div>
            </foreignObject>
          )
        }),
      )}
      {p.emergency && <rect x={3} y={3} width={plan.w - 6} height={plan.h - 6} rx={14} fill="none" stroke={PALETTE.emergency} strokeWidth={6} className="emergency-frame" pointerEvents="none" aria-hidden="true" />}
    </svg>
  )
}

/**
 * The CM tape and the program reel waiting at the desk, on their way in at the door, and the reports on the desk. Flat
 * icons, decoration only. Each carries the data attributes of the town travellers of the map.
 */
function Deliveries({ p, plan, door, at }: { p: CutawayProps; plan: PlanRoom[]; door: (r: PlanRoom) => { x: number; y: number }; at: (gx: number, gy: number, z: number) => { x: number; y: number } }) {
  const id = p.openBuilding
  const find = (k: RoomKey) => plan.find((r) => r.def.id === k)
  const place = (r: PlanRoom | undefined, gx: number, gy: number, z: number) => {
    if (!r) return null
    const q = at(gx, gy, z)
    return { x: r.ox - ORIGIN.x + q.x, y: r.oy - ORIGIN.y + q.y }
  }
  const atDoor = (r: PlanRoom | undefined) => {
    if (!r) return null
    const q = door(r)
    return { x: r.ox - ORIGIN.x + q.x, y: r.oy - ORIGIN.y + q.y - 8 }
  }
  const out: ReactNode[] = []
  const add = (key: string, tid: string, pt: { x: number; y: number } | null, node: (x: number, y: number) => ReactNode, moving = false) => {
    if (pt) out.push(<g key={key} data-traveller={tid} data-visible="true" aria-hidden="true" className={moving ? 'city-carry' : undefined}>{node(pt.x, pt.y)}</g>)
  }
  const agency = find('agency')
  const production = find('production')
  const programming = find('programming')
  const gateway = find('gateway')
  if (id === 'agency') {
    if (p.tape === 'desk') add('tape', 'tape', place(agency, 5.3, 2.8, 26), (x, y) => <TapeIcon x={x} y={y} s={0.9} />)
    if (p.report) add('rep', 'report-agency', place(agency, 4.3, 2.9, 26), (x, y) => <EnvelopeIcon x={x} y={y} color={PALETTE.reportAgency} />)
  }
  if (id === 'production') {
    if (p.reel === 'desk') add('reel', 'reel', place(production, 3.2, 2.6, 28), (x, y) => <ReelIcon x={x} y={y} s={0.9} />)
    if (p.programReport) add('rep', 'report-production', place(production, 1.6, 2.8, 26), (x, y) => <EnvelopeIcon x={x} y={y} color={PALETTE.reportProduction} />)
  }
  if (id === 'agency' && p.tape === 'transit') add('tape-t', 'tape', atDoor(agency), (x, y) => <TapeIcon x={x} y={y} s={0.9} />, true)
  if (id === 'production' && p.reel === 'transit') add('reel-t', 'reel', atDoor(production), (x, y) => <ReelIcon x={x} y={y} s={0.9} />, true)
  if (id === 'station') {
    if (p.tape === 'transit') add('tape-t', 'tape', atDoor(gateway), (x, y) => <TapeIcon x={x} y={y} s={0.9} />, true)
    if (p.reel === 'transit') add('reel-t', 'reel', place(gateway, 3.3, 0.9, 6), (x, y) => <ReelIcon x={x} y={y} s={0.9} />, true)
    if (p.report) add('rep-a', 'report-agency', place(programming, 4.7, 2.25, 24), (x, y) => <EnvelopeIcon x={x} y={y} color={PALETTE.reportAgency} />)
    if (p.programReport) add('rep-p', 'report-production', place(programming, 5.4, 2.25, 24), (x, y) => <EnvelopeIcon x={x} y={y} color={PALETTE.reportProduction} />)
  }
  return <g data-deliveries>{out}</g>
}
