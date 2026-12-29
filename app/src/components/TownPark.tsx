import { BRIDGE, BRIDGE_PLANKS, FOUNTAIN, LILY_PADS, PARK_BENCH, POND, REEDS, RIPPLES } from '../town/park'
import { PALETTE } from '../town/palette'

/** A pond with a bridge, lily pads and ripples, a fountain, reeds and a second bench. Static decoration: no state, no events. */
export function TownPark() {
  const c = PALETTE.park
  const line = { stroke: PALETTE.outline, strokeWidth: 1 }
  const pcx = POND.x + POND.w / 2
  const pcy = POND.y + POND.h / 2
  const fcx = FOUNTAIN.x + FOUNTAIN.w / 2
  const fcy = FOUNTAIN.y + FOUNTAIN.h / 2
  const plank = BRIDGE.w / BRIDGE_PLANKS
  return (
    <g data-park aria-hidden="true" pointerEvents="none">
      <ellipse cx={pcx} cy={pcy} rx={POND.w / 2} ry={POND.h / 2} fill={c.water} stroke={c.rim} strokeWidth="5" />
      <ellipse cx={pcx} cy={pcy} rx={POND.w / 2 - 2.5} ry={POND.h / 2 - 2.5} fill="none" stroke={c.waterDark} strokeWidth="1" />
      {RIPPLES.map((r, i) => (
        <path key={i} d={`M${r.x} ${r.y + r.h / 2} Q${r.x + r.w / 4} ${r.y} ${r.x + r.w / 2} ${r.y + r.h / 2} T${r.x + r.w} ${r.y + r.h / 2}`} fill="none" stroke={c.jet} strokeWidth="1.5" />
      ))}
      {LILY_PADS.map((p, i) => (
        <g key={i}>
          <ellipse cx={p.x + p.w / 2} cy={p.y + p.h / 2} rx={p.w / 2} ry={p.h / 2} fill={c.pad} {...line} />
          <circle cx={p.x + p.w / 2 + 2} cy={p.y + p.h / 2 - 1} r="1.5" fill={c.jet} />
        </g>
      ))}
      <rect x={BRIDGE.x} y={BRIDGE.y} width={BRIDGE.w} height={BRIDGE.h} rx="1" fill={c.wood} {...line} />
      {Array.from({ length: BRIDGE_PLANKS - 1 }, (_, i) => (
        <line key={i} x1={BRIDGE.x + plank * (i + 1)} y1={BRIDGE.y} x2={BRIDGE.x + plank * (i + 1)} y2={BRIDGE.y + BRIDGE.h} stroke={c.woodDark} strokeWidth="1" />
      ))}
      <line x1={BRIDGE.x} y1={BRIDGE.y + 2} x2={BRIDGE.x + BRIDGE.w} y2={BRIDGE.y + 2} stroke={c.woodDark} strokeWidth="1.5" />
      <line x1={BRIDGE.x} y1={BRIDGE.y + BRIDGE.h - 2} x2={BRIDGE.x + BRIDGE.w} y2={BRIDGE.y + BRIDGE.h - 2} stroke={c.woodDark} strokeWidth="1.5" />
      {REEDS.map((r, i) => (
        <g key={i}>
          {[0.2, 0.5, 0.8].map((f, n) => (
            <g key={n}>
              <line x1={r.x + r.w * f} y1={r.y + r.h} x2={r.x + r.w * f} y2={r.y + 6 * n} stroke={c.reed} strokeWidth="1.5" />
              <rect x={r.x + r.w * f - 1.5} y={r.y + 6 * n} width="3" height="6" rx="1.5" fill={c.reedHead} />
            </g>
          ))}
        </g>
      ))}
      <circle cx={fcx} cy={fcy} r={FOUNTAIN.w / 2} fill={c.stone} stroke={c.stoneDark} strokeWidth="3" />
      <circle cx={fcx} cy={fcy} r={FOUNTAIN.w / 2 - 5} fill={c.water} {...line} />
      <line x1={fcx} y1={fcy} x2={fcx} y2={fcy - 10} stroke={c.stoneDark} strokeWidth="3" />
      <path d={`M${fcx} ${fcy - 10} Q${fcx - 8} ${fcy - 12} ${fcx - 10} ${fcy - 2} M${fcx} ${fcy - 10} Q${fcx + 8} ${fcy - 12} ${fcx + 10} ${fcy - 2}`} fill="none" stroke={c.jet} strokeWidth="1.5" />
      <rect x={PARK_BENCH.x} y={PARK_BENCH.y} width={PARK_BENCH.w} height="5" rx="2" fill={PALETTE.bench} {...line} />
      <rect x={PARK_BENCH.x} y={PARK_BENCH.y + 7} width={PARK_BENCH.w} height="4" rx="2" fill={PALETTE.bench} {...line} />
      <line x1={PARK_BENCH.x + 4} y1={PARK_BENCH.y + 11} x2={PARK_BENCH.x + 4} y2={PARK_BENCH.y + 14} {...line} strokeWidth="2" />
      <line x1={PARK_BENCH.x + PARK_BENCH.w - 4} y1={PARK_BENCH.y + 11} x2={PARK_BENCH.x + PARK_BENCH.w - 4} y2={PARK_BENCH.y + 14} {...line} strokeWidth="2" />
    </g>
  )
}
