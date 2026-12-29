import { PALETTE } from '../town/palette'
import { STROKE } from '../town/style'
import { STREET_TREES } from '../town/street'
import { E, R } from './townShapes'

/** Two street trees at the left edge. Decoration only: no state, no events. */
export function TownStreet() {
  return (
    <g aria-hidden="true">
      {STREET_TREES.map((t, i) => (
        <g key={i}>
          {R(t.x + t.w / 2 - 2, t.y + 18, 4, t.h - 18, PALETTE.trunk)}
          {E(t.x + t.w / 2, t.y + 12, t.w / 2, 12, PALETTE.tree, PALETTE.outline, STROKE)}
        </g>
      ))}
    </g>
  )
}
