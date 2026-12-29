import { BUILDINGS, ROOMS, type RoomId } from '../catalog'
import { ANTENNAS, type Box, BREAK_CORNER, BUILDING_BOX, FLOOR_BOX, FLOOR_INSET, FLOOR_PLATE, FLOOR_SLAB, HOUSE_BOX, MAP_FONT, MASTER_ROOM, RESIDENTIAL_BOX, STREETS, type FloorId, type HouseId, type TownBuildingId } from '../town/layout'
import { PALETTE } from '../town/palette'
import { C, G, L, R } from './townShapes'
import { signText } from '../town/status'

/** The words on the signboard of the Broadcast Station (R16.1, Q1). Plain text only. */
export const STATION_SIGN = 'Kiro World Station'

const BUILDING_LABEL: Record<TownBuildingId, string> = {
  agency: 'Ad Agency',
  production: 'Production Company',
  station: 'Broadcast Station',
}
const ROOF_H = 30
const FLOORS: FloorId[] = ['programming', 'gateway', 'infra']
const HOUSES: HouseId[] = ['home1', 'home2', 'home3']
const TV_TEXT = { show: 'SHOW', cm: 'CM', standby: 'STANDBY', news: 'NEWS' } as const
export type TvState = keyof typeof TV_TEXT

/** Streets, ground, trees, lamp posts and the park. All decorative. */
export function TownGround() {
  const trees = [
    { x: 880, y: 330 }, { x: 960, y: 395 }, { x: 1040, y: 320 }, { x: 1150, y: 390 }, { x: 1120, y: 290 },
    { x: 810, y: 260 }, { x: 810, y: 460 }, { x: 310, y: 250 },
  ]
  const lamps = [{ x: 330, y: 655 }, { x: 560, y: 655 }, { x: 790, y: 655 }, { x: 1010, y: 655 }, { x: 100, y: 655 }]
  return (
    <g aria-hidden="true">
      {R(0, 180, 1200, 540, PALETTE.ground)}
      <rect x="850" y="250" width="330" height="190" rx="14" fill={PALETTE.tree} fillOpacity="0.35" />
      {R(990, 395, 70, 14, PALETTE.bench, 3)}
      {STREETS.map((s) => (
        <g key={s.id} data-street={s.id}>
          {R(s.box.x, s.box.y, s.box.w, s.box.h, PALETTE.street)}
          {s.box.w > s.box.h ? (
            <line x1={s.box.x} y1={s.box.y + s.box.h / 2} x2={s.box.x + s.box.w} y2={s.box.y + s.box.h / 2} stroke={PALETTE.streetMark} strokeWidth="3" strokeDasharray="24 20" />
          ) : (
            <line x1={s.box.x + s.box.w / 2} y1={s.box.y} x2={s.box.x + s.box.w / 2} y2={s.box.y + s.box.h} stroke={PALETTE.streetMark} strokeWidth="3" strokeDasharray="24 20" />
          )}
        </g>
      ))}
      {trees.map((t, i) => (
        <g key={i}>
          {R(t.x - 3, t.y, 6, 18, PALETTE.trunk)}
          {C(t.x, t.y - 4, 16, PALETTE.tree, PALETTE.outline, 1)}
        </g>
      ))}
      {lamps.map((l, i) => (
        <g key={i}>
          {L(l.x, l.y, l.x, l.y - 30, PALETTE.outline, 3)}
          {C(l.x, l.y - 33, 5, PALETTE.tvGlow.show, PALETTE.outline, 1)}
        </g>
      ))}
    </g>
  )
}

interface BuildingProps {
  id: TownBuildingId
  selected: string | null
  /** True while this building's cutaway is open (R16.10). */
  open?: boolean
  onSelect: (id: string) => void
}

/** A building facade as one button. Kiros, shelves and bubbles are drawn on top of it, not inside it. */
export function TownBuilding({ id, selected, open = false, onSelect }: BuildingProps) {
  const b = BUILDING_BOX[id]
  const name = BUILDINGS.find((x) => x.id === id)?.name ?? BUILDING_LABEL[id]
  const pick = () => onSelect(`bld:${id}`)
  const isSel = selected === `bld:${id}`
  const fill = PALETTE.building[id]
  const facadeStyle = { opacity: open ? 0 : 1, transition: 'opacity 300ms ease-in-out' }
  return (
    <g
      data-building={id}
      role="button"
      tabIndex={0}
      aria-label={`${BUILDING_LABEL[id]}, open the inside view`}
      aria-expanded={open}
      className="town-building"
      onClick={pick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          pick()
        }
      }}
    >
      <rect className="town-building-outline" x={b.x} y={b.y} width={b.w} height={b.h} rx="10" fill={fill} stroke={isSel ? PALETTE.focus : PALETTE.outline} strokeWidth={isSel ? 5 : 3} />
      {id === 'station' ? (
        <>
          <g data-facade={id} style={facadeStyle}>
            {R(b.x, b.y, b.w, ROOF_H, PALETTE.roof, 10, PALETTE.outline, 2)}
            <text data-station-sign x={b.x + b.w / 2} y={b.y + 22} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{STATION_SIGN}</text>
          </g>
          {FLOORS.map((f) => {
            const r = FLOOR_BOX[f]
            const room = ROOMS.find((x) => x.id === f)
            const g = FLOOR_INSET(r)
            return R(g.x, g.y, g.w, g.h, room?.color, 6, PALETTE.outline, 1, f)
          })}
          <g aria-hidden="true">
            {Object.entries(FLOOR_SLAB).map(([k, s]) => R(s.x, s.y, s.w, s.h, PALETTE.roof, undefined, PALETTE.outline, 1, k))}
          </g>
          <g aria-hidden="true">
            {FLOORS.map((f) => {
              const { box, text } = FLOOR_PLATE[f]
              return (
                <g key={f}>
                  {R(box.x, box.y, box.w, box.h, PALETTE.cardFill, 4, PALETTE.outline, 1)}
                  <text x={box.x + box.w / 2} y={box.y + 21} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{text}</text>
                </g>
              )
            })}
          </g>
          <MasterRoom />
          <BreakCorner />
        </>
      ) : (
        <>
          <text data-facade={id} style={facadeStyle} x={b.x + b.w / 2} y={b.y + 26} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{name}</text>
          <rect x={b.x + 30} y={b.y + 40} width={b.w - 60} height={b.h - 56} rx="6" fill={PALETTE.window} stroke={PALETTE.outline} strokeWidth="1" aria-hidden="true" />
        </>
      )}
      {open && <CutawayLabels id={id} />}
    </g>
  )
}

/** Floor and room labels with their IT layer. They exist only while the building is open (R16.10). */
function CutawayLabels({ id }: { id: TownBuildingId }) {
  const rooms: { room: RoomId; box: Box }[] =
    id === 'station' ? FLOORS.map((f) => ({ room: f, box: FLOOR_BOX[f] })) : [{ room: id, box: BUILDING_BOX[id] }]
  return (
    <g data-cutaway={id} aria-hidden="false">
      {rooms.map(({ room, box }) => {
        const r = ROOMS.find((x) => x.id === room)
        if (!r) return null
        return (
          <g key={room} data-floor={room}>
            <rect x={box.x + 12} y={box.y + 10} width={id === 'station' ? 260 : 210} height="46" rx="6" fill={PALETTE.cardFill} fillOpacity="0.9" stroke={PALETTE.outline} strokeWidth="1" />
            <text x={box.x + 20} y={box.y + 30} fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{r.name}</text>
            <text x={box.x + 20} y={box.y + 50} fontSize={MAP_FONT} fill={PALETTE.text}>{`Layer: ${r.layer}`}</text>
          </g>
        )
      })}
    </g>
  )
}

/** The three viewer houses: window, TV with its state in words, roof antenna. Kiros are drawn on top. */
export function TownHouses({ tv }: { tv: TvState }) {
  return (
    <>
      <rect x={RESIDENTIAL_BOX.x} y={RESIDENTIAL_BOX.y} width={RESIDENTIAL_BOX.w} height={RESIDENTIAL_BOX.h} rx="10" fill={PALETTE.sidewalk} fillOpacity="0.5" aria-hidden="true" />
      {HOUSES.map((id) => {
        const h = HOUSE_BOX[id]
        const tip = ANTENNAS[id]
        return (
          <g key={id} data-house={id} aria-hidden="true">
            <line data-antenna={id} x1={h.x + h.w / 2} y1={h.y + 20} x2={tip.x} y2={tip.y} stroke={PALETTE.outline} strokeWidth="3" />
            {L(tip.x - 10, tip.y + 4, tip.x + 10, tip.y + 4, PALETTE.outline, 3)}
            {G(`${h.x},${h.y + 34} ${h.x + h.w / 2},${h.y + 6} ${h.x + h.w},${h.y + 34}`, PALETTE.roof, PALETTE.outline, 2)}
            {R(h.x, h.y + 34, h.w, h.h - 34, PALETTE.house, undefined, PALETTE.outline, 2)}
            {R(h.x + 8, h.y + 40, h.w - 16, 80, PALETTE.window, 4, PALETTE.outline, 1)}
            {R(h.x + 12, h.y + 122, h.w - 24, 24, PALETTE.tvGlow[tv], 4, PALETTE.outline, 1)}
            <text x={h.x + h.w / 2} y={h.y + 139} textAnchor="middle" fontSize="17" fontWeight="700" fill={PALETTE.text}>{TV_TEXT[tv]}</text>
          </g>
        )
      })}
    </>
  )
}

/** Where the "On air" sign hangs: above the station roof, right of the tower base. */
const SIGN_BOX = { x: 585, y: 190, w: 230, h: 34 }

/**
 * The "On air" sign above the TV station (R16.17). It only displays the on-air state in words and is a button that
 * brings the On-air dock into view. It does not host, move or replace the player.
 */
export function OnAirSign({ line, onWatch }: { line: string; onWatch: () => void }) {
  const { x, y, w, h } = SIGN_BOX
  return (
    <g
      data-onair-sign
      role="button"
      tabIndex={0}
      aria-label={`${line}. Watch the broadcast`}
      className="town-sign"
      onClick={onWatch}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onWatch()
        }
      }}
    >
      {R(x, y, w, h, PALETTE.cardFill, 6, PALETTE.outline, 2)}
      <text x={x + w / 2} y={y + 23} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{signText(line)}</text>
    </g>
  )
}

/** Master control room on the infra floor: control desk, monitor wall, ON AIR lamp. Static decoration. */
function MasterRoom() {
  const { desk, monitors, lamp } = MASTER_ROOM
  const c = PALETTE.masterRoom
  const screenH = (monitors.h - 8) / 3
  return (
    <g aria-hidden="true">
      {R(monitors.x, monitors.y, monitors.w, monitors.h, c.deskEdge, 4)}
      {[0, 1, 2].map((i) => R(monitors.x + 4, monitors.y + 4 + i * screenH, monitors.w - 8, screenH - 4, c.screen, 2, c.screenGlow, 1, i))}
      {R(desk.x, desk.y, desk.w, desk.h, c.desk, 4, c.deskEdge, 2)}
      {[0, 1, 2, 3, 4].map((i) => R(desk.x + 8 + i * 16, desk.y + 8, 10, 6, c.deskEdge, 1, undefined, undefined, i))}
      {R(lamp.x, lamp.y, lamp.w, lamp.h, c.lampOn, 6, c.deskEdge, 2)}
      <text x={lamp.x + lamp.w / 2} y={lamp.y + 20} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={c.lampText}>ON AIR</text>
    </g>
  )
}

/** Break corner on the gateway floor: sofa, coffee machine, plant. Static decoration. */
function BreakCorner() {
  const { sofa, coffee, plant } = BREAK_CORNER
  const c = PALETTE.breakCorner
  return (
    <g aria-hidden="true">
      {R(sofa.x, sofa.y, sofa.w, 12, c.sofaDark, 4)}
      {R(sofa.x, sofa.y + 10, sofa.w, sofa.h - 10, c.sofa, 4, c.sofaDark, 1)}
      {R(sofa.x - 2, sofa.y + 6, 8, sofa.h - 6, c.sofaDark, 3)}
      {R(coffee.x, coffee.y, coffee.w, coffee.h, c.machine, 4, c.machineDark, 2)}
      {R(coffee.x + 6, coffee.y + 8, 22, 14, c.machineDark, 2)}
      {C(coffee.x + 24, coffee.y + 30, 3, c.lamp)}
      {R(coffee.x + 8, coffee.y + coffee.h - 14, 10, 9, c.cup, 2, c.machineDark, 1)}
      {R(plant.x + 1, plant.y + plant.h - 10, plant.w - 2, 10, c.pot, 2)}
      {C(plant.x + plant.w / 2, plant.y + 6, 6, c.leaf)}
      {C(plant.x + 2, plant.y + 12, 4, c.leaf)}
      {C(plant.x + plant.w - 2, plant.y + 12, 4, c.leaf)}
    </g>
  )
}
