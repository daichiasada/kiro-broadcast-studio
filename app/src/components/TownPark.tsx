import { BRIDGE, BRIDGE_PLANKS, LILY_PADS, PARK_BENCH, PATH, POND, POND_RIM } from '../town/park'
import { PALETTE } from '../town/palette'
import { STROKE } from '../town/style'
import { E, L, R, RB } from './townShapes'

/** A sand path from the street to a pond with a bridge, two lily pads and a bench. Static decoration: no state, no events. */
export function TownPark() {
  const c = PALETTE.park
  const pcx = POND.x + POND.w / 2
  const pcy = POND.y + POND.h / 2
  const plank = BRIDGE.w / BRIDGE_PLANKS
  return (
    <g aria-hidden="true" pointerEvents="none">
      {RB(PATH, PALETTE.parkExtra.path)}
      {E(pcx, pcy, POND.w / 2, POND.h / 2, c.water, c.rim, POND_RIM)}
      {LILY_PADS.map((p, i) => E(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2, c.pad, undefined, undefined, i))}
      {RB(BRIDGE, c.wood, 1, PALETTE.outline, STROKE)}
      {Array.from({ length: BRIDGE_PLANKS - 1 }, (_, i) => L(BRIDGE.x + plank * (i + 1), BRIDGE.y + 1, BRIDGE.x + plank * (i + 1), BRIDGE.y + BRIDGE.h - 1, c.woodDark, 1, undefined, i))}
      {R(PARK_BENCH.x, PARK_BENCH.y, PARK_BENCH.w, 5, PALETTE.bench, 2, PALETTE.outline, STROKE)}
      {R(PARK_BENCH.x, PARK_BENCH.y + 7, PARK_BENCH.w, 4, PALETTE.bench, 2, PALETTE.outline, STROKE)}
    </g>
  )
}
