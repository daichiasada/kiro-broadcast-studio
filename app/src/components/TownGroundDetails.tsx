import { PALETTE } from '../town/palette'
import { FOOTPATHS, GRAVEL, KERBS, PEBBLES, PEBBLE_R, SPECKLES, TUFTS } from '../town/ground'

// Blades and dots are merged into one path each, so the whole layer stays a few dozen elements.
const tuftPath = TUFTS.map((t) => `M${t.x + 1} ${t.y + t.h}L${t.x + 3} ${t.y}M${t.x + t.w / 2} ${t.y + t.h}L${t.x + t.w / 2} ${t.y + 2}M${t.x + t.w - 1} ${t.y + t.h}L${t.x + t.w - 3} ${t.y}`).join('')
const speckPath = SPECKLES.map((s) => `M${s.x} ${s.y + 1}h1.6v1.6h-1.6zM${s.x + 5} ${s.y + 2.4}h1.6v1.6h-1.6zM${s.x + 2} ${s.y + 4}h1.6v1.6h-1.6z`).join('')

/** Grass tufts and speckles, stone-slab footpaths, gravel patches and kerb lines. Decoration only: no state, no events. */
export function TownGroundDetails() {
  const c = PALETTE.groundDetails
  return (
    <g data-ground-details aria-hidden="true">
      <path d={tuftPath} fill="none" stroke={c.tuft} strokeWidth="1.5" strokeLinecap="round" />
      <path d={speckPath} fill={c.speck} />
      {FOOTPATHS.map((p) => (
        <g key={p.id} data-footpath={p.id}>
          {p.slabs.map((s, i) => (
            <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx="2" fill={c.slab} stroke={c.slabEdge} strokeWidth="1" />
          ))}
        </g>
      ))}
      {GRAVEL.map((g, i) => (
        <g key={i} data-gravel={i}>
          <ellipse cx={g.x + g.w / 2} cy={g.y + g.h / 2} rx={g.w / 2} ry={g.h / 2} fill={c.gravel} />
          {PEBBLES.map(([fx, fy], n) => (
            <circle key={n} cx={g.x + g.w * fx} cy={g.y + g.h * fy} r={PEBBLE_R} fill={c.pebble} />
          ))}
        </g>
      ))}
      {KERBS.map((k, i) => (
        <rect key={i} data-kerb={i} x={k.x} y={k.y} width={k.w} height={k.h} fill={c.kerb} />
      ))}
    </g>
  )
}
