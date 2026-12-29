import { BLOOM_R, PLANTS, bedDots, potHeight, shrubBlob, SHRUB_BLOBS, type Plant } from '../town/plants'
import { PALETTE } from '../town/palette'
import { C, L, R } from './townShapes'

/** One bed, hedge, planter or shrub. TownGarden draws its beds, hedges and planters the same way. */
export const drawPlant = (p: Plant, k: number) => {
    const c = PALETTE.plants
    const bloom = (i: number) => c.blooms[i % c.blooms.length]
    const { x, y, w, h } = p.box
    if (p.kind === 'bed') {
      return (
        <g key={k}>
          {R(x, y, w, h, c.soil, 3, c.soilEdge, 1)}
          {bedDots(p.box).map((d, i) => C(d.x, d.y, BLOOM_R, bloom((p.tone ?? 0) + i), undefined, undefined, i))}
        </g>
      )
    }
    if (p.kind === 'hedge') {
      return (
        <g key={k}>
          {R(x, y, w, h, c.hedge, Math.min(w, h) / 2.5, c.hedgeEdge, 1.5)}
          {R(x + 2, y + 2, Math.max(w - 4, 0), Math.min(3, h / 3), c.hedgeLight, 1.5)}
        </g>
      )
    }
    if (p.kind === 'planter') {
      const ph = potHeight(p.box)
      return (
        <g key={k}>
          {L(x + w / 2, y + h - ph, x + w / 2, y + 3, c.stem, 1.5, 'round')}
          {C(x + w / 2, y + 3, Math.min(BLOOM_R + 0.5, w / 2), bloom(p.tone ?? 0))}
          <polygon points={`${x},${y + h - ph} ${x + w},${y + h - ph} ${x + w - 1.5},${y + h} ${x + 1.5},${y + h}`} fill={c.pot} stroke={c.potEdge} strokeWidth="1" strokeLinejoin="round" />
        </g>
      )
    }
    return (
      <g key={k}>
        {SHRUB_BLOBS.map((b, i) => {
          const s = shrubBlob(p.box, b)
          return C(s.cx, s.cy, s.r, i === 2 ? c.shrubLight : c.shrub, c.hedgeEdge, 1, i)
        })}
      </g>
    )
}

/** Flower beds, low hedges, planters and shrubs. Static decoration: no state, no events, no animation. */
export function TownPlants() {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {PLANTS.map(drawPlant)}
    </g>
  )
}
