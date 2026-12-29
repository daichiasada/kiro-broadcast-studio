import { PIPE_POINTS, POLES_D, WIRES_D } from '../town/lines'
import { PALETTE } from '../town/palette'
import { P } from './townShapes'

/** Utility poles with sagging wires, and a short pipe run. Static decoration: no state, no events, no animation. */
export function TownLines() {
  const c = PALETTE.lines
  return (
    <g aria-hidden="true" pointerEvents="none">
      {P(WIRES_D, 'none', c.wire)}
      {P(POLES_D, c.pole)}
      <polyline points={PIPE_POINTS} fill="none" stroke={c.pipe} strokeWidth="3" strokeLinejoin="round" />
    </g>
  )
}
