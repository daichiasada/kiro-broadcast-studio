import { PALETTE } from '../town/palette'
import { CRACK_W, PAVEMENT, PAVEMENT_OPACITY, ROAD_ITEMS, ROAD_OPACITY, TYRE_W, arrowPoints, crackPath, tyrePath, type RoadKind } from '../town/roadtexture'
import { G, P, R, RB } from './townShapes'

const c = PALETTE.roadTexture
const of = (kind: RoadKind) => ROAD_ITEMS.filter((p) => p.kind === kind)
const op = (kind: RoadKind) => ({ opacity: ROAD_OPACITY[kind] })

/**
 * Cracks, tyre marks, drain grates, stop lines, turn arrows and gutter lines on the streets, and tile joints on the pavement strip.
 * Drawn right above the road base and under everything else. Low opacity, decoration only: no state, no events.
 */
export function TownRoadTexture() {
  return (
    <g aria-hidden="true" pointerEvents="none">
      <g opacity={PAVEMENT_OPACITY}>{RB(PAVEMENT, c.pavement)}</g>
      <g {...op('joint')}>{of('joint').map(({ box: b }, i) => R(b.x, b.y, b.w, b.h, c.joint, undefined, undefined, undefined, i))}</g>
      <g {...op('gutter')}>{of('gutter').map(({ box: b }, i) => R(b.x, b.y, b.w, b.h, c.gutter, undefined, undefined, undefined, i))}</g>
      <g {...op('crack')}>{P(of('crack').map((p) => crackPath(p.box)).join(''), 'none', c.crack, CRACK_W)}</g>
      <g {...op('tyre')}>{P(of('tyre').map((p) => tyrePath(p.box)).join(''), 'none', c.tyre, TYRE_W)}</g>
      <g {...op('grate')}>
        {of('grate').map(({ box: b }, i) => (
          <g key={i}>
            {R(b.x, b.y, b.w, b.h, c.grate)}
            {[2.5, 5, 7.5].map((dx) => R(b.x + dx, b.y + 1, 1, b.h - 2, c.grateBar, undefined, undefined, undefined, dx))}
          </g>
        ))}
      </g>
      <g {...op('stop')}>{of('stop').map(({ box: b }, i) => R(b.x, b.y, b.w, b.h, c.paint, undefined, undefined, undefined, i))}</g>
      <g {...op('arrow')}>{of('arrow').map((p, i) => G(arrowPoints(p.box, p.dir!), c.paint, undefined, undefined, i))}</g>
    </g>
  )
}
