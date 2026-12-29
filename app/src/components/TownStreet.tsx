import { PALETTE } from '../town/palette'
import { C, E, R } from './townShapes'
import { BUS_STOP, FENCES, STREET_BENCHES, STREET_TREES, TRASH_CANS } from '../town/street'


/** Bus stop, benches, trash cans, short fences and street trees. Decoration only: no state, no events. */
export function TownStreet() {
  const c = PALETTE.streetProps
  const { shelter, roof, bench, sign, signPlate } = BUS_STOP
  return (
    <g aria-hidden="true">
      <g>
        {R(shelter.x + 2, roof.y + roof.h, 4, shelter.h - roof.h, c.metal)}
        {R(shelter.x + shelter.w - 6, roof.y + roof.h, 4, shelter.h - roof.h, c.metal)}
        <rect x={shelter.x + 6} y={roof.y + roof.h} width={shelter.w - 12} height={shelter.h - roof.h - 8} fill={c.glass} fillOpacity="0.6" />
        {R(roof.x, roof.y, roof.w, roof.h, c.roof, 2, PALETTE.outline, 1)}
        {R(bench.x, bench.y, bench.w, bench.h, PALETTE.bench, 2, PALETTE.outline, 1)}
        {R(sign.x + sign.w / 2 - 1.5, sign.y, 3, sign.h, c.metal)}
        {R(signPlate.x, signPlate.y, signPlate.w, signPlate.h, c.signPlate, 3, PALETTE.outline, 1)}
        {C(signPlate.x + signPlate.w / 2, signPlate.y + signPlate.h / 2, 3, PALETTE.cardFill)}
      </g>
      {STREET_BENCHES.map((b, i) => (
        <g key={i}>
          {R(b.x, b.y, b.w, 5, PALETTE.bench, 2, PALETTE.outline, 1)}
          {R(b.x, b.y + 7, b.w, 4, PALETTE.bench, 2, PALETTE.outline, 1)}
          {R(b.x + 4, b.y + 11, 3, b.h - 11, c.metal)}
          {R(b.x + b.w - 7, b.y + 11, 3, b.h - 11, c.metal)}
        </g>
      ))}
      {TRASH_CANS.map((b, i) => (
        <g key={i}>
          {R(b.x, b.y + 3, b.w, b.h - 3, c.can, 2, PALETTE.outline, 1)}
          {R(b.x - 1, b.y, b.w + 2, 4, c.metal, 2, PALETTE.outline, 1)}
        </g>
      ))}
      {FENCES.map((f, i) => (
        <g key={i}>
          {R(f.box.x, f.box.y + 3, f.box.w, 2, c.fence)}
          {R(f.box.x, f.box.y + 8, f.box.w, 2, c.fence)}
          {Array.from({ length: f.posts }, (_, n) => R(f.box.x + ((f.box.w - 4) / (f.posts - 1)) * n, f.box.y, 4, f.box.h, c.fence, undefined, PALETTE.outline, 1, n))}
        </g>
      ))}
      {STREET_TREES.map((t, i) => (
        <g key={i}>
          {R(t.x + t.w / 2 - 2, t.y + 18, 4, t.h - 18, PALETTE.trunk)}
          {E(t.x + t.w / 2, t.y + 12, t.w / 2, 12, PALETTE.tree, PALETTE.outline, 1)}
        </g>
      ))}
    </g>
  )
}
