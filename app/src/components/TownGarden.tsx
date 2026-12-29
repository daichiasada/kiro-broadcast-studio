import { GARDEN, LEAF_R, ivyLeaves } from '../town/garden'
import { PALETTE } from '../town/palette'
import { C, L } from './townShapes'
import { drawPlant } from './TownPlants'

/** Ivy on the outer walls, door planters, front gardens and hedge segments. Static decoration: no state, no events, no animation. */
export function TownGarden() {
  const c = PALETTE.garden
  return (
    <g aria-hidden="true" pointerEvents="none">
      {GARDEN.map((g, k) => {
        if (g.kind !== 'ivy') return drawPlant({ kind: g.kind, box: g.box, tone: g.tone }, k)
        const { x, y, w, h } = g.box
        return (
          <g key={k}>
            {L(x + w / 2, y, x + w / 2, y + h, c.vine, 1.5, 'round')}
            {ivyLeaves(g.box).map((p, i) => C(p.x, p.y, LEAF_R, i % 2 ? c.leafLight : c.leaf, c.vine, 0.6, i))}
          </g>
        )
      })}
    </g>
  )
}
