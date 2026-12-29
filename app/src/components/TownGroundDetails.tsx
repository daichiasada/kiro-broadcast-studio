import { PALETTE } from '../town/palette'
import { C, E, P, R } from './townShapes'
import { FOOTPATHS, GRAVEL, KERBS, PEBBLES, PEBBLE_R, SPECKLES, TUFTS } from '../town/ground'

// Blades and dots are merged into one path each, so the whole layer stays a few dozen elements.
const tuftPath = TUFTS.map((t) => `M${t.x + 1} ${t.y + t.h}L${t.x + 3} ${t.y}M${t.x + t.w / 2} ${t.y + t.h}L${t.x + t.w / 2} ${t.y + 2}M${t.x + t.w - 1} ${t.y + t.h}L${t.x + t.w - 3} ${t.y}`).join('')
const speckPath = SPECKLES.map((s) => `M${s.x} ${s.y + 1}h1.6v1.6h-1.6zM${s.x + 5} ${s.y + 2.4}h1.6v1.6h-1.6zM${s.x + 2} ${s.y + 4}h1.6v1.6h-1.6z`).join('')

/** Grass tufts and speckles, stone-slab footpaths, gravel patches and kerb lines. Decoration only: no state, no events. */
export function TownGroundDetails() {
  const c = PALETTE.groundDetails
  return (
    <g aria-hidden="true">
      <path d={tuftPath} fill="none" stroke={c.tuft} strokeWidth="1.5" strokeLinecap="round" />
      {P(speckPath, c.speck)}
      {FOOTPATHS.map((p) => (
        <g key={p.id}>
          {p.slabs.map((s, i) => R(s.x, s.y, s.w, s.h, c.slab, 2, c.slabEdge, 1, i))}
        </g>
      ))}
      {GRAVEL.map((g, i) => (
        <g key={i}>
          {E(g.x + g.w / 2, g.y + g.h / 2, g.w / 2, g.h / 2, c.gravel)}
          {PEBBLES.map(([fx, fy], n) => C(g.x + g.w * fx, g.y + g.h * fy, PEBBLE_R, c.pebble, undefined, undefined, n))}
        </g>
      ))}
      {KERBS.map((k, i) => R(k.x, k.y, k.w, k.h, c.kerb, undefined, undefined, undefined, i))}
    </g>
  )
}
