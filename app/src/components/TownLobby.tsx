import { COUNTER_TOP, DOOR_SIGN, GATEWAY_DOOR, RECEPTION } from '../town/lobby'
import { PALETTE } from '../town/palette'
import { RADIUS, STROKE, inset } from '../town/style'
import { C, R, RB } from './townShapes'

/** The gateway lobby of the 2F station floor: reception counter, gateway door and the sign above it. Static decoration: no text, no state, no events. */
export function TownLobby() {
  const c = PALETTE.interior
  const r = inset(RECEPTION, STROKE / 2)
  const d = inset(GATEWAY_DOOR, STROKE / 2)
  const s = inset(DOOR_SIGN, STROKE / 2)
  return (
    <g aria-hidden="true" pointerEvents="none">
      {RB(r, c.desk, RADIUS, PALETTE.outline, STROKE)}
      {R(r.x + 1, r.y + 1, r.w - 2, COUNTER_TOP, c.wall)}
      {RB(d, PALETTE.facade.door, RADIUS, PALETTE.outline, STROKE)}
      {C(d.x + d.w - 6, d.y + d.h / 2, 2, PALETTE.facade.knob)}
      {RB(s, PALETTE.cardFill, RADIUS, PALETTE.outline, STROKE)}
      {R(s.x + 5, s.y + 3, s.w - 10, 4, c.noteAlt)}
    </g>
  )
}
