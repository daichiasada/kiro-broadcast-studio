import { BUILDINGS, ROOMS } from '../catalog'
import { ANTENNAS, GROUND_BENCH, GROUND_PARK, LAMP, LAMPS, SIGN_BOX, TREE, TREES, type Box, BUILDING_BOX, FLOOR_BOX, FLOOR_INSET, FLOOR_PLATE, FLOOR_SLAB, HOUSE_BOX, MAP_FONT, labelCard, type LabelRoom, RESIDENTIAL_BOX, STREETS, type FloorId, type HouseId, type TownBuildingId } from '../town/layout'
import { PALETTE } from '../town/palette'
import { C, G, L, R, RB } from './townShapes'
import { signText } from '../town/status'
import { STROKE } from '../town/style'
import { HOME_FLOOR_DY, homeLamp, homeSofa, houseWindow, tvParts } from '../town/homes'

/** The words on the signboard of the Broadcast Station (R16.1, Q1). Plain text only. */
export const STATION_SIGN = 'Kiro World Station'

const BUILDING_LABEL: Record<TownBuildingId, string> = {
  agency: 'Ad Agency',
  production: 'Production Company',
  station: 'Broadcast Station',
}
const ROOF_H = 30
/** The station name sits on a plain title plate in the roof band. */
const NAME_PLATE_W = 230
const FLOORS: FloorId[] = ['programming', 'gateway', 'infra']
const HOUSES: HouseId[] = ['home1', 'home2', 'home3']
const TV_TEXT = { show: 'SHOW', cm: 'CM', standby: 'STANDBY', news: 'NEWS' } as const
export type TvState = keyof typeof TV_TEXT

/** Streets, ground, trees, lamp posts and the park. All decorative. */
export function TownGround() {
  return (
    <g aria-hidden="true">
      {R(0, 180, 1200, 540, PALETTE.ground)}
      <rect x={GROUND_PARK.x} y={GROUND_PARK.y} width={GROUND_PARK.w} height={GROUND_PARK.h} rx="14" fill={PALETTE.tree} fillOpacity="0.35" />
      {RB(GROUND_BENCH, PALETTE.bench, 3, PALETTE.outline, STROKE)}
      {R(0, 656, 1200, 4, PALETTE.sidewalk)}
      {STREETS.map((s) => (
        <g key={s.id} data-street={s.id}>
          {RB(s.box, PALETTE.street)}
          <StreetMark b={s.box} />
        </g>
      ))}
      {TREES.map((t, i) => (
        <g key={i}>
          {R(t.x - TREE.trunkHalfW, t.y, 2 * TREE.trunkHalfW, TREE.trunkH, PALETTE.trunk)}
          {C(t.x, t.y + TREE.crownDy, TREE.crownR, PALETTE.tree, PALETTE.outline, STROKE)}
        </g>
      ))}
      {LAMPS.map((l, i) => (
        <g key={i}>
          {L(l.x, l.y, l.x, l.y - LAMP.poleH, PALETTE.outline, STROKE)}
          {C(l.x, l.y + LAMP.headDy, LAMP.headR, PALETTE.tvGlow.show, PALETTE.outline, STROKE)}
        </g>
      ))}
    </g>
  )
}

/** The dashed middle line of a street, along its long side. */
function StreetMark({ b }: { b: Box }) {
  const across = b.w > b.h
  const cx = b.x + b.w / 2
  const cy = b.y + b.h / 2
  return <line x1={across ? b.x : cx} y1={across ? cy : b.y} x2={across ? b.x + b.w : cx} y2={across ? cy : b.y + b.h} stroke={PALETTE.streetMark} strokeWidth="3" strokeDasharray="24 20" />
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
            {R(b.x + b.w / 2 - NAME_PLATE_W / 2, b.y + 3, NAME_PLATE_W, ROOF_H - 6, PALETTE.cardFill, 4, PALETTE.outline, 2)}
            <text data-station-sign x={b.x + b.w / 2} y={b.y + 22} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{STATION_SIGN}</text>
          </g>
          {FLOORS.map((f) => {
            const r = FLOOR_BOX[f]
            const room = ROOMS.find((x) => x.id === f)
            const g = FLOOR_INSET(r)
            return RB(g, room?.color, 6, PALETTE.outline, 1, f)
          })}
          <g aria-hidden="true">
            {Object.entries(FLOOR_SLAB).map(([k, s]) => RB(s, PALETTE.roof, undefined, PALETTE.outline, 1, k))}
          </g>
          <g aria-hidden="true">
            {FLOORS.map((f) => {
              const { box, text } = FLOOR_PLATE[f]
              return (
                <g key={f}>
                  {RB(box, PALETTE.cardFill, 4, PALETTE.outline, 1)}
                  <text x={box.x + box.w / 2} y={box.y + 21} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{text}</text>
                </g>
              )
            })}
          </g>
        </>
      ) : (
        <>
          <text data-facade={id} style={facadeStyle} x={b.x + b.w / 2} y={b.y + 26} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{name}</text>
          <rect x={b.x + 30} y={b.y + 40} width={b.w - 60} height={b.h - 56} rx="6" fill={PALETTE.interior.wall} stroke={PALETTE.outline} strokeWidth={STROKE} aria-hidden="true" />
        </>
      )}
      {open && <CutawayLabels id={id} />}
    </g>
  )
}

/** Floor and room labels with their IT layer. They exist only while the building is open (R16.10). */
function CutawayLabels({ id }: { id: TownBuildingId }) {
  const rooms: LabelRoom[] = id === 'station' ? FLOORS : [id]
  return (
    <g data-cutaway={id} aria-hidden="false">
      {rooms.map((room) => {
        const r = ROOMS.find((x) => x.id === room)
        if (!r) return null
        const card = labelCard(room)
        return (
          <g key={room} data-floor={room}>
            <rect x={card.x} y={card.y} width={card.w} height={card.h} rx="6" fill={PALETTE.cardFill} fillOpacity="0.9" stroke={PALETTE.outline} strokeWidth="1" />
            <text x={card.x + 8} y={card.y + 17} fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.text}>{r.name}</text>
            <text x={card.x + 8} y={card.y + 35} fontSize={MAP_FONT} fill={PALETTE.text}>{`Layer: ${r.layer}`}</text>
          </g>
        )
      })}
    </g>
  )
}

/** The three viewer houses: window, sofa, lamp, TV on a stand with its state in words, roof antenna. Kiros are drawn on top. */
export function TownHouses({ tv }: { tv: TvState }) {
  return (
    <>
      <rect x={RESIDENTIAL_BOX.x} y={RESIDENTIAL_BOX.y} width={RESIDENTIAL_BOX.w} height={RESIDENTIAL_BOX.h} rx="10" fill={PALETTE.sidewalk} fillOpacity="0.5" aria-hidden="true" />
      {HOUSES.map((id) => {
        const h = HOUSE_BOX[id]
        const tip = ANTENNAS[id]
        const w = houseWindow(id)
        const t = tvParts(id)
        const s = homeSofa(id)
        const l = homeLamp(id)
        const c = PALETTE.homeRoom
        return (
          <g key={id} data-house={id} aria-hidden="true">
            <line data-antenna={id} x1={h.x + h.w / 2} y1={h.y + 20} x2={tip.x} y2={tip.y} stroke={PALETTE.outline} strokeWidth="3" />
            {L(tip.x - 10, tip.y + 4, tip.x + 10, tip.y + 4, PALETTE.outline, 3)}
            {G(`${h.x},${h.y + 34} ${h.x + h.w / 2},${h.y + 6} ${h.x + h.w},${h.y + 34}`, PALETTE.roof, PALETTE.outline, 2)}
            {R(h.x, h.y + 34, h.w, h.h - 34, PALETTE.house, undefined, PALETTE.outline, 2)}
            {R(w.x, w.y, w.w, w.h, PALETTE.window, 4, PALETTE.outline, 1)}
            {R(w.x + 1, h.y + HOME_FLOOR_DY, w.w - 2, 1, c.floor)}
            {R(l.pole.x, l.pole.y, l.pole.w, l.pole.h, c.lampPole)}
            {R(l.shade.x, l.shade.y, l.shade.w, l.shade.h, c.lampShade, 2, PALETTE.outline, 1)}
            {R(s.back.x, s.back.y, s.back.w, s.back.h, c.sofa, 3, PALETTE.outline, 1)}
            {R(s.seat.x, s.seat.y, s.seat.w, s.seat.h, c.sofaDark, 2, PALETTE.outline, 1)}
            {R(s.armL.x, s.armL.y, s.armL.w, s.armL.h, c.sofa, 3, PALETTE.outline, 1)}
            {R(s.armR.x, s.armR.y, s.armR.w, s.armR.h, c.sofa, 3, PALETTE.outline, 1)}
            {R(s.back.x + 4, s.back.y + 3, 8, 8, c.cushion, 2)}
            <g data-tv={id}>
              {R(t.base.x, t.base.y, t.base.w, t.base.h, c.stand, 1, PALETTE.outline, 1)}
              {R(t.stand.x, t.stand.y, t.stand.w, t.stand.h, c.stand, undefined, PALETTE.outline, 1)}
              {R(t.body.x, t.body.y, t.body.w, t.body.h, c.bezel, 4, PALETTE.outline, 1)}
              {R(t.screen.x, t.screen.y, t.screen.w, t.screen.h, PALETTE.tvGlow[tv], 2)}
              <text x={t.screen.x + t.screen.w / 2} y={t.screen.y + t.screen.h / 2 + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill={PALETTE.text}>{TV_TEXT[tv]}</text>
            </g>
          </g>
        )
      })}
    </>
  )
}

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
