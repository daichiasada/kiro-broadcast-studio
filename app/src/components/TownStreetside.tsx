import { PALETTE } from '../town/palette'
import { C, E, L, R } from './townShapes'
import { STREETSIDE_ITEMS, type StreetsideItem } from '../town/streetside'

const O = PALETTE.outline

// Each shape stays inside its item box (the 1 unit strokes are inset by half a unit).
function part({ kind, box: { x, y, w, h } }: StreetsideItem, c: typeof PALETTE.streetside) {
  switch (kind) {
    case 'hydrant':
      return [R(x + 2.5, y + 4.5, 5, h - 5, c.hydrant, 1, O, 1, 0), E(x + 5, y + 4.5, 3.5, 3.5, c.hydrant, O, 1, 1), R(x + 0.5, y + 7, 9, 2.5, c.hydrantCap, 1, O, 1, 2)]
    case 'mailbox':
      return [R(x + 6, y + 10, 2, h - 10, c.post, undefined, undefined, undefined, 0), R(x + 0.5, y + 0.5, w - 1, 11, c.mail, 4, O, 1, 1), L(x + 3, y + 5, x + w - 3, y + 5, O, 1, 'round', 2)]
    case 'bollard':
      return [R(x + 0.5, y + 0.5, w - 1, h - 1, c.bollard, 2, O, 1, 0), R(x + 1, y + 2.5, w - 2, 1.5, c.bollardBand, undefined, undefined, undefined, 1)]
    case 'paw':
      return [E(x + 4, y + 5.5, 2.5, 2, c.paw, undefined, undefined, 0), ...[1.2, 4, 6.8].map((dx, n) => C(x + dx, y + (n === 1 ? 1.2 : 2.2), 1.1, c.paw, undefined, undefined, n + 1))]
    case 'manhole':
      return [E(x + w / 2, y + h / 2, w / 2 - 0.5, h / 2 - 0.5, c.cover, c.coverEdge, 1, 0), L(x + 3, y + h / 2, x + w - 3, y + h / 2, c.coverEdge, 1, undefined, 1), L(x + w / 2, y + 2, x + w / 2, y + h - 2, c.coverEdge, 1, undefined, 2)]
    case 'puddle':
      return [E(x + w / 2, y + h / 2, w / 2, h / 2, c.puddle), L(x + w * 0.25, y + h / 2 - 1, x + w * 0.6, y + h / 2 - 1, c.shine, 1.2, 'round', 1)]
    default:
      return [R(x, y, w, h, c.ramp, 1, O, 1, 0), ...Array.from({ length: 6 }, (_, n) => C(x + 4 + n * 4, y + h / 2, 0.9, c.rampDot, undefined, undefined, n + 1))]
  }
}

/** Fire hydrant, mailbox, bollards, paw prints, manhole covers, puddle reflections and tactile kerb ramps. Decoration only: no state, no events. */
export function TownStreetside() {
  const c = PALETTE.streetside
  return (
    <g aria-hidden="true" pointerEvents="none">
      {STREETSIDE_ITEMS.map((p, i) => <g key={i}>{part(p, c)}</g>)}
    </g>
  )
}
