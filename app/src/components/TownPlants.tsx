import { BLOOM_R, PLANTS, bedDots, potHeight, shrubBlob, SHRUB_BLOBS, type Plant } from '../town/plants'
import { PALETTE } from '../town/palette'

/** Flower beds, low hedges, planters and shrubs. Static decoration: no state, no events, no animation. */
export function TownPlants() {
  const c = PALETTE.plants
  const bloom = (i: number) => c.blooms[i % c.blooms.length]
  const draw = (p: Plant) => {
    const { x, y, w, h } = p.box
    if (p.kind === 'bed') {
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx="3" fill={c.soil} stroke={c.soilEdge} strokeWidth="1" />
          {bedDots(p.box).map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={BLOOM_R} fill={bloom((p.tone ?? 0) + i)} />)}
        </g>
      )
    }
    if (p.kind === 'hedge') {
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) / 2.5} fill={c.hedge} stroke={c.hedgeEdge} strokeWidth="1.5" />
          <rect x={x + 2} y={y + 2} width={Math.max(w - 4, 0)} height={Math.min(3, h / 3)} rx="1.5" fill={c.hedgeLight} />
        </g>
      )
    }
    if (p.kind === 'planter') {
      const ph = potHeight(p.box)
      return (
        <g>
          <line x1={x + w / 2} y1={y + h - ph} x2={x + w / 2} y2={y + 3} stroke={c.stem} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx={x + w / 2} cy={y + 3} r={Math.min(BLOOM_R + 0.5, w / 2)} fill={bloom(p.tone ?? 0)} />
          <polygon points={`${x},${y + h - ph} ${x + w},${y + h - ph} ${x + w - 1.5},${y + h} ${x + 1.5},${y + h}`} fill={c.pot} stroke={c.potEdge} strokeWidth="1" strokeLinejoin="round" />
        </g>
      )
    }
    return (
      <g>
        {SHRUB_BLOBS.map((b, i) => {
          const s = shrubBlob(p.box, b)
          return <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={i === 2 ? c.shrubLight : c.shrub} stroke={c.hedgeEdge} strokeWidth="1" />
        })}
      </g>
    )
  }
  return (
    <g data-plants aria-hidden="true" pointerEvents="none">
      {PLANTS.map((p, i) => <g key={i}>{draw(p)}</g>)}
    </g>
  )
}
