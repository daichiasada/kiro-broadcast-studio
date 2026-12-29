import { BRIDGE, BRIDGE_PLANKS, FOUNTAIN, LILY_PADS, PARK_BENCH, POND, POND_RIM, REEDS, REED_STALK_STROKE, RIPPLES, reedParts } from '../town/park'
import { PALETTE } from '../town/palette'
import { C, E, L, P, R } from './townShapes'

/** A pond with a bridge, lily pads and ripples, a fountain, reeds and a second bench. Static decoration: no state, no events. */
export function TownPark() {
  const c = PALETTE.park
  const pcx = POND.x + POND.w / 2
  const pcy = POND.y + POND.h / 2
  const fcx = FOUNTAIN.x + FOUNTAIN.w / 2
  const fcy = FOUNTAIN.y + FOUNTAIN.h / 2
  const plank = BRIDGE.w / BRIDGE_PLANKS
  return (
    <g aria-hidden="true" pointerEvents="none">
      {E(pcx, pcy, POND.w / 2, POND.h / 2, c.water, c.rim, POND_RIM)}
      {E(pcx, pcy, POND.w / 2 - POND_RIM / 2, POND.h / 2 - POND_RIM / 2, 'none', c.waterDark, 1)}
      {RIPPLES.map((r, i) => P(`M${r.x} ${r.y + r.h / 2} Q${r.x + r.w / 4} ${r.y} ${r.x + r.w / 2} ${r.y + r.h / 2} T${r.x + r.w} ${r.y + r.h / 2}`, 'none', c.jet, 1.5, i))}
      {LILY_PADS.map((p, i) => (
        <g key={i}>
          {E(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2, c.pad, PALETTE.outline, 1)}
          {C(p.x + p.w / 2 + 2, p.y + p.h / 2 - 1, 1.5, c.jet)}
        </g>
      ))}
      {R(BRIDGE.x, BRIDGE.y, BRIDGE.w, BRIDGE.h, c.wood, 1, PALETTE.outline, 1)}
      {Array.from({ length: BRIDGE_PLANKS - 1 }, (_, i) => L(BRIDGE.x + plank * (i + 1), BRIDGE.y, BRIDGE.x + plank * (i + 1), BRIDGE.y + BRIDGE.h, c.woodDark, 1, undefined, i))}
      {L(BRIDGE.x, BRIDGE.y + 2, BRIDGE.x + BRIDGE.w, BRIDGE.y + 2, c.woodDark, 1.5)}
      {L(BRIDGE.x, BRIDGE.y + BRIDGE.h - 2, BRIDGE.x + BRIDGE.w, BRIDGE.y + BRIDGE.h - 2, c.woodDark, 1.5)}
      {REEDS.map((r, i) => {
        const { heads, stalks } = reedParts(r)
        return (
          <g key={i}>
            {stalks.map((st, n) => (
              <g key={n}>
                {L(st.x + st.w / 2, st.y, st.x + st.w / 2, st.y + st.h, c.reed, REED_STALK_STROKE)}
                {R(heads[n].x, heads[n].y, heads[n].w, heads[n].h, c.reedHead, 1.5)}
              </g>
            ))}
          </g>
        )
      })}
      {C(fcx, fcy, FOUNTAIN.w / 2, c.stone, c.stoneDark, 3)}
      {C(fcx, fcy, FOUNTAIN.w / 2 - 5, c.water, PALETTE.outline, 1)}
      {L(fcx, fcy, fcx, fcy - 10, c.stoneDark, 3)}
      {P(`M${fcx} ${fcy - 10} Q${fcx - 8} ${fcy - 12} ${fcx - 10} ${fcy - 2} M${fcx} ${fcy - 10} Q${fcx + 8} ${fcy - 12} ${fcx + 10} ${fcy - 2}`, 'none', c.jet, 1.5)}
      {R(PARK_BENCH.x, PARK_BENCH.y, PARK_BENCH.w, 5, PALETTE.bench, 2, PALETTE.outline, 1)}
      {R(PARK_BENCH.x, PARK_BENCH.y + 7, PARK_BENCH.w, 4, PALETTE.bench, 2, PALETTE.outline, 1)}
      {L(PARK_BENCH.x + 4, PARK_BENCH.y + 11, PARK_BENCH.x + 4, PARK_BENCH.y + 14, PALETTE.outline, 2)}
      {L(PARK_BENCH.x + PARK_BENCH.w - 4, PARK_BENCH.y + 11, PARK_BENCH.x + PARK_BENCH.w - 4, PARK_BENCH.y + 14, PALETTE.outline, 2)}
    </g>
  )
}
