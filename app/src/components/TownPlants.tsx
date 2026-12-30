import { PLANTS, potHeight } from '../town/plants'
import { PALETTE } from '../town/palette'
import { STROKE } from '../town/style'
import { C, R } from './townShapes'

/** A potted plant beside each company door. Static decoration: no state, no events, no animation. */
export function TownPlants() {
  const c = PALETTE.plants
  return (
    <g aria-hidden="true" pointerEvents="none">
      {PLANTS.map(({ box: b }, i) => {
        const ph = potHeight(b)
        return (
          <g key={i}>
            {C(b.x + b.w / 2, b.y + (b.h - ph) / 2 + 1, (b.h - ph) / 2, c.shrub, PALETTE.outline, STROKE)}
            {R(b.x + 1, b.y + b.h - ph, b.w - 2, ph, c.pot, 2, PALETTE.outline, STROKE)}
          </g>
        )
      })}
    </g>
  )
}
