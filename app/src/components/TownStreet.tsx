import { PALETTE } from '../town/palette'
import { BUS_STOP, FENCES, STREET_BENCHES, STREET_TREES, TRASH_CANS } from '../town/street'

const line = { stroke: PALETTE.outline, strokeWidth: 1 }

/** Bus stop, benches, trash cans, short fences and street trees. Decoration only: no state, no events. */
export function TownStreet() {
  const c = PALETTE.streetProps
  const { shelter, roof, bench, sign, signPlate } = BUS_STOP
  return (
    <g data-street-details aria-hidden="true">
      <g data-bus-stop>
        <rect x={shelter.x + 2} y={roof.y + roof.h} width="4" height={shelter.h - roof.h} fill={c.metal} />
        <rect x={shelter.x + shelter.w - 6} y={roof.y + roof.h} width="4" height={shelter.h - roof.h} fill={c.metal} />
        <rect x={shelter.x + 6} y={roof.y + roof.h} width={shelter.w - 12} height={shelter.h - roof.h - 8} fill={c.glass} fillOpacity="0.6" />
        <rect x={roof.x} y={roof.y} width={roof.w} height={roof.h} rx="2" fill={c.roof} {...line} />
        <rect x={bench.x} y={bench.y} width={bench.w} height={bench.h} rx="2" fill={PALETTE.bench} {...line} />
        <rect x={sign.x + sign.w / 2 - 1.5} y={sign.y} width="3" height={sign.h} fill={c.metal} />
        <rect x={signPlate.x} y={signPlate.y} width={signPlate.w} height={signPlate.h} rx="3" fill={c.signPlate} {...line} />
        <circle cx={signPlate.x + signPlate.w / 2} cy={signPlate.y + signPlate.h / 2} r="3" fill={PALETTE.cardFill} />
      </g>
      {STREET_BENCHES.map((b, i) => (
        <g key={i} data-street-bench={i}>
          <rect x={b.x} y={b.y} width={b.w} height="5" rx="2" fill={PALETTE.bench} {...line} />
          <rect x={b.x} y={b.y + 7} width={b.w} height="4" rx="2" fill={PALETTE.bench} {...line} />
          <rect x={b.x + 4} y={b.y + 11} width="3" height={b.h - 11} fill={c.metal} />
          <rect x={b.x + b.w - 7} y={b.y + 11} width="3" height={b.h - 11} fill={c.metal} />
        </g>
      ))}
      {TRASH_CANS.map((b, i) => (
        <g key={i} data-trash-can={i}>
          <rect x={b.x} y={b.y + 3} width={b.w} height={b.h - 3} rx="2" fill={c.can} {...line} />
          <rect x={b.x - 1} y={b.y} width={b.w + 2} height="4" rx="2" fill={c.metal} {...line} />
        </g>
      ))}
      {FENCES.map((f, i) => (
        <g key={i} data-fence={i}>
          <rect x={f.box.x} y={f.box.y + 3} width={f.box.w} height="2" fill={c.fence} />
          <rect x={f.box.x} y={f.box.y + 8} width={f.box.w} height="2" fill={c.fence} />
          {Array.from({ length: f.posts }, (_, n) => (
            <rect key={n} x={f.box.x + ((f.box.w - 4) / (f.posts - 1)) * n} y={f.box.y} width="4" height={f.box.h} fill={c.fence} {...line} />
          ))}
        </g>
      ))}
      {STREET_TREES.map((t, i) => (
        <g key={i} data-street-tree={i}>
          <rect x={t.x + t.w / 2 - 2} y={t.y + 18} width="4" height={t.h - 18} fill={PALETTE.trunk} />
          <ellipse cx={t.x + t.w / 2} cy={t.y + 12} rx={t.w / 2} ry="12" fill={PALETTE.tree} {...line} />
        </g>
      ))}
    </g>
  )
}
