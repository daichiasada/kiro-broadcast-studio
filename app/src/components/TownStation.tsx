import { BREAK_CORNER, MAP_FONT, MASTER_ROOM, PLANNING_BOARD, floorBand, type FloorId } from '../town/layout'
import { WALL_CLOCK } from '../town/lobby'
import { PALETTE } from '../town/palette'
import { RADIUS, SLOT_RADIUS, STROKE, inset, sofa } from '../town/style'
import { C, L, P, R, RB } from './townShapes'

const FLOORS: FloorId[] = ['programming', 'gateway', 'infra']
const BOTTOM_R = 5

/** The floor band of a station floor: flat floor colour with rounded bottom corners, and a line where it meets the wall. */
function FloorBand({ f }: { f: FloorId }) {
  const b = floorBand(f)
  const x = b.x + 1
  const w = b.w - 2
  const bottom = b.y + b.h - 1
  return (
    <g>
      {P(`M${x} ${b.y}H${x + w}V${bottom - BOTTOM_R}Q${x + w} ${bottom} ${x + w - BOTTOM_R} ${bottom}H${x + BOTTOM_R}Q${x} ${bottom} ${x} ${bottom - BOTTOM_R}Z`, PALETTE.interior.floor)}
      {L(x, b.y, x + w, b.y, PALETTE.outline, STROKE)}
    </g>
  )
}

/** A prop body: filled, outlined, drawn inside its box. */
const S = (b: Parameters<typeof inset>[0], fill: string, rx: number = RADIUS) => RB(inset(b, STROKE / 2), fill, rx, PALETTE.outline, STROKE)

/**
 * The station rooms behind the Kiros: floor bands, the planning board on the programming floor, the master control
 * room (monitor row, headset hook, console desk, rack, ON AIR lamp) and the break corner of the gateway floor.
 * Wall items hang above the floor band, floor items stand in it. Static decoration: no state, no events.
 */
export function TownStation() {
  const c = PALETTE.interior
  const m = MASTER_ROOM
  const board = PLANNING_BOARD
  const { desk, monitors, lamp, rack, hook } = m
  const sf = sofa(BREAK_CORNER.sofa.x, BREAK_CORNER.sofa.y + BREAK_CORNER.sofa.h)
  const { table, coffee } = BREAK_CORNER
  return (
    <g aria-hidden="true" pointerEvents="none">
      {FLOORS.map((f) => <FloorBand key={f} f={f} />)}

      {S(board, PALETTE.cardFill)}
      {R(board.x + 6, board.y + 6, 14, 10, c.note, 1)}
      {R(board.x + 26, board.y + 6, 14, 10, c.noteAlt, 1)}
      {R(board.x + 14, board.y + 20, 18, 10, c.board, 1)}

      {C(WALL_CLOCK.x + 18, WALL_CLOCK.y + 18, 17, PALETTE.cardFill, PALETTE.outline, STROKE)}
      {L(WALL_CLOCK.x + 18, WALL_CLOCK.y + 18, WALL_CLOCK.x + 18, WALL_CLOCK.y + 8, PALETTE.text, 2)}
      {L(WALL_CLOCK.x + 18, WALL_CLOCK.y + 18, WALL_CLOCK.x + 25, WALL_CLOCK.y + 22, PALETTE.text, 2)}

      {S(monitors, c.rack)}
      {[0, 1, 2].map((i) => R(monitors.x + 2 + i * 14, monitors.y + 2, 12, monitors.h - 4, c.screen, SLOT_RADIUS, c.screenGlow, 1, i))}
      {R(hook.x + 5, hook.y, 4, 3, PALETTE.outline)}
      {P(`M${hook.x + 2} ${hook.y + 14}V${hook.y + 8}Q${hook.x + 2} ${hook.y + 3} ${hook.x + 7} ${hook.y + 3}Q${hook.x + 12} ${hook.y + 3} ${hook.x + 12} ${hook.y + 8}V${hook.y + 14}`, 'none', c.camera, STROKE)}
      {R(hook.x, hook.y + 10, 5, 6, c.screen, 1)}
      {R(hook.x + 9, hook.y + 10, 5, 6, c.screen, 1)}
      {RB(lamp, PALETTE.masterRoom.lampOn, 6, PALETTE.outline, STROKE)}
      <text x={lamp.x + lamp.w / 2} y={lamp.y + 20} textAnchor="middle" fontSize={MAP_FONT} fontWeight="700" fill={PALETTE.masterRoom.lampText}>ON AIR</text>
      {S(desk, c.desk)}
      {R(desk.x + 8, desk.y + 7, desk.w - 16, 8, c.screen, SLOT_RADIUS)}
      {S(rack, c.rack)}
      {[0, 1, 2].map((i) => R(rack.x + 5, rack.y + 5 + i * 13, rack.w - 10, 9, c.screen, SLOT_RADIUS, undefined, undefined, i))}

      {S(sf.armL, c.sofa)}
      {S(sf.armR, c.sofa)}
      {S(sf.back, c.sofa)}
      {S(sf.seat, c.sofa)}
      {S({ ...table, h: 5 }, c.desk)}
      {R(table.x + table.w / 2 - 2, table.y + 5, 4, table.h - 5, PALETTE.outline)}
      {S(coffee, c.camera)}
      {R(coffee.x + 7, coffee.y + 8, coffee.w - 14, 12, c.screen, SLOT_RADIUS, c.screenGlow, 1)}
      {C(coffee.x + coffee.w / 2, coffee.y + coffee.h - 12, 5, PALETTE.cardFill, PALETTE.outline, STROKE)}
    </g>
  )
}
