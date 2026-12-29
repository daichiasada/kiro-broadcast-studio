import { PIPE_POINTS, POLES_D, WIRES_D } from '../town/lines'
import { PALETTE } from '../town/palette'

/** Utility poles with sagging wires, and a short pipe run. Static decoration: no state, no events, no animation. */
export function TownLines() {
  const c = PALETTE.lines
  return (
    <g data-lines aria-hidden="true" pointerEvents="none">
      <path d={WIRES_D} fill="none" stroke={c.wire} />
      <path d={POLES_D} fill={c.pole} />
      <polyline points={PIPE_POINTS} fill="none" stroke={c.pipe} strokeWidth="3" strokeLinejoin="round" />
    </g>
  )
}
