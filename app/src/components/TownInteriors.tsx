import { INTERIOR_PROPS, type Prop } from '../town/interiors'
import { PALETTE } from '../town/palette'
import { C, G, L, R } from './townShapes'

function PropShape({ p }: { p: Prop }) {
  const c = PALETTE.interior
  const { x, y, w, h } = p.box
  switch (p.kind) {
    case 'desk':
      return R(x, y, w, h, c.desk, 3, PALETTE.outline, 1)
    case 'monitor':
      return R(x, y, w, h, c.screen, 2, c.screenGlow, 1)
    case 'board':
      return (
        <g>
          {R(x, y, w, h, c.board, 3, PALETTE.outline, 1)}
          {R(x + 6, y + 6, 16, 12, c.note)}
          {R(x + 26, y + 10, 16, 12, c.noteAlt)}
        </g>
      )
    case 'plant':
      return (
        <g>
          {R(x + 8, y + 18, w - 16, h - 18, c.pot, 2, PALETTE.outline, 1)}
          {C(x + w / 2, y + 10, 10, c.leaf, PALETTE.outline, 1)}
        </g>
      )
    case 'camera':
      return (
        <g>
          {R(x, y, w - 10, h - 8, c.camera, 3, PALETTE.outline, 1)}
          {G(`${x + w - 10},${y + 6} ${x + w},${y} ${x + w},${y + h - 10} ${x + w - 10},${y + h - 14}`, c.camera, PALETTE.outline, 1)}
          {L(x + 18, y + h - 8, x + 12, y + h, PALETTE.outline, 1)}
          {L(x + 18, y + h - 8, x + 24, y + h, PALETTE.outline, 1)}
        </g>
      )
    case 'clapper':
      return (
        <g>
          {R(x, y + 8, w, h - 8, c.clapper, 2, PALETTE.outline, 1)}
          {R(x, y, w, 8, c.clapperTop, undefined, PALETTE.outline, 1)}
        </g>
      )
  }
}

/** Interior props of the agency and the production company. Decoration only: no state, no events. */
export function TownInteriors() {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {(Object.keys(INTERIOR_PROPS) as (keyof typeof INTERIOR_PROPS)[]).map((id) => (
        <g key={id}>
          {INTERIOR_PROPS[id].map((p, i) => <PropShape key={i} p={p} />)}
        </g>
      ))}
    </g>
  )
}
