import { BUILDINGS, ROOMS, type RoomId } from '../catalog'
import { ANTENNAS, type Box, BUILDING_BOX, FLOOR_BOX, HOUSE_BOX, MAP_FONT, MASTER_ROOM, RESIDENTIAL_BOX, STREETS, type FloorId, type HouseId, type TownBuildingId } from '../town/layout'
import { PALETTE } from '../town/palette'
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
      <rect x="0" y="180" width="1200" height="540" fill={PALETTE.ground} />
      <rect x="850" y="250" width="330" height="190" rx="14" fill={PALETTE.tree} fillOpacity="0.35" />
      <rect x="990" y="395" width="70" height="14" rx="3" fill={PALETTE.bench} />
      {STREETS.map((s) => (
        <g key={s.id} data-street={s.id}>
          <rect x={s.box.x} y={s.box.y} width={s.box.w} height={s.box.h} fill={PALETTE.street} />
          {s.box.w > s.box.h ? (
            <line x1={s.box.x} y1={s.box.y + s.box.h / 2} x2={s.box.x + s.box.w} y2={s.box.y + s.box.h / 2} stroke={PALETTE.streetMark} strokeWidth="3" strokeDasharray="24 20" />
          ) : (
            <line x1={s.box.x + s.box.w / 2} y1={s.box.y} x2={s.box.x + s.box.w / 2} y2={s.box.y + s.box.h} stroke={PALETTE.streetMark} strokeWidth="3" strokeDasharray="24 20" />
          )}
        </g>
      ))}
      {trees.map((t, i) => (
        <g key={i}>
          <rect x={t.x - 3} y={t.y} width="6" height="18" fill={PALETTE.trunk} />
          <circle cx={t.x} cy={t.y - 4} r="16" fill={PALETTE.tree} stroke={PALETTE.outline} strokeWidth="1" />
        </g>
      ))}
      {lamps.map((l, i) => (
        <g key={i}>
          <line x1={l.x} y1={l.y} x2={l.x} y2={l.y - 30} stroke={PALETTE.outline} strokeWidth="3" />
          <circle cx={l.x} cy={l.y - 33} r="5" fill={PALETTE.tvGlow.show} stroke={PALETTE.outline} strokeWidth="1" />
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
            <rect x={b.x} y={b.y} width={b.w} height={ROOF_H} rx="10" fill={PALETTE.roof} stroke={PALETTE.outline} strokeWidth="2" />
            <text data-station-sign x={b.x + b.w / 2} y={b.y + 22} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{STATION_SIGN}</text>
          </g>
          {FLOORS.map((f) => {
            const r = FLOOR_BOX[f]
            const room = ROOMS.find((x) => x.id === f)
            return <rect key={f} x={r.x + 8} y={r.y + 6} width={r.w - 16} height={r.h - 12} rx="6" fill={room?.color} stroke={PALETTE.outline} strokeWidth="1" />
          })}
          <MasterRoom />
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

/** Decorative master control room on the infra floor: monitor wall, control desk and "ON AIR" lamp. Not interactive. */
function MasterRoom() {
  const { monitorWall: w, desk: d, onAirLamp: l } = MASTER_ROOM
  const screenW = (w.w - 10) / 4
  return (
    <g data-master-room aria-hidden="true" pointerEvents="none">
      <rect x={w.x} y={w.y} width={w.w} height={w.h} rx="3" fill={PALETTE.text} stroke={PALETTE.outline} strokeWidth="1" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={w.x + 3 + i * (screenW + 1.3)} y={w.y + 4} width={screenW - 1} height={w.h - 8} rx="1" fill={PALETTE.window} />
      ))}
      <rect x={d.x} y={d.y} width={d.w} height={d.h} rx="4" fill={PALETTE.roof} stroke={PALETTE.outline} strokeWidth="1" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={i} x={d.x + 10 + i * 21} y={d.y + 6} width="14" height="6" rx="1" fill={PALETTE.towerBody} stroke={PALETTE.outline} strokeWidth="0.5" />
      ))}
      <rect className="master-lamp-glow" x={l.x - 3} y={l.y - 3} width={l.w + 6} height={l.h + 6} rx="8" fill="none" stroke={PALETTE.emergency} strokeWidth="2" />
      <rect x={l.x} y={l.y} width={l.w} height={l.h} rx="6" fill={PALETTE.emergency} stroke={PALETTE.outline} strokeWidth="1" />
      <text x={l.x + l.w / 2} y={l.y + 19} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.cardFill}>ON AIR</text>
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
            <line x1={tip.x - 10} y1={tip.y + 4} x2={tip.x + 10} y2={tip.y + 4} stroke={PALETTE.outline} strokeWidth="3" />
            <polygon points={`${h.x},${h.y + 34} ${h.x + h.w / 2},${h.y + 6} ${h.x + h.w},${h.y + 34}`} fill={PALETTE.roof} stroke={PALETTE.outline} strokeWidth="2" />
            <rect x={h.x} y={h.y + 34} width={h.w} height={h.h - 34} fill={PALETTE.house} stroke={PALETTE.outline} strokeWidth="2" />
            <rect x={h.x + 8} y={h.y + 40} width={h.w - 16} height="80" rx="4" fill={PALETTE.window} stroke={PALETTE.outline} strokeWidth="1" />
            <rect x={h.x + 12} y={h.y + 122} width={h.w - 24} height="24" rx="4" fill={PALETTE.tvGlow[tv]} stroke={PALETTE.outline} strokeWidth="1" />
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
      <rect x={x} y={y} width={w} height={h} rx="6" fill={PALETTE.cardFill} stroke={PALETTE.outline} strokeWidth="2" />
      <text x={x + w / 2} y={y + 23} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{signText(line)}</text>
    </g>
  )
}
