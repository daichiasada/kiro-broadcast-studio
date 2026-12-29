import { ROOFTOP_ITEMS, type RooftopItem } from '../town/rooftop'
import { PALETTE } from '../town/palette'
import { C, G, L, P, R } from './townShapes'

function Item({ p }: { p: RooftopItem }) {
  const c = PALETTE.rooftop
  const o = PALETTE.outline
  // Shapes are inset by 1 so the 1-unit strokes stay inside the box.
  const x = p.box.x + 1, y = p.box.y + 1, w = p.box.w - 2, h = p.box.h - 2
  switch (p.kind) {
    case 'solar':
      return (
        <g>
          {L(x + 8, y + h, x + 8, y + h - 3, o, 1)}
          {L(x + w - 8, y + h, x + w - 8, y + h - 3, o, 1)}
          {G(`${x + 4},${y + h - 3} ${x + w - 4},${y + h - 3} ${x + w},${y} ${x},${y}`, c.panel, o, 1)}
          {L(x + w / 3, y, x + w / 3 - 1, y + h - 3, c.panelLine, 1)}
          {L(x + (2 * w) / 3, y, x + (2 * w) / 3 + 1, y + h - 3, c.panelLine, 1)}
        </g>
      )
    case 'planter':
      return (
        <g>
          {C(x + 6, y + 5, 4, c.leaf, o, 1)}
          {C(x + w / 2, y + 3, 4, c.leafLight, o, 1)}
          {C(x + w - 6, y + 5, 4, c.leaf, o, 1)}
          {R(x, y + 8, w, h - 8, c.planter, 1, o, 1)}
        </g>
      )
    case 'skylight':
      return (
        <g>
          {G(`${x},${y + h} ${x + 3},${y} ${x + w - 3},${y} ${x + w},${y + h}`, c.glass, o, 1)}
          {L(x + w / 2, y, x + w / 2, y + h, o, 1)}
        </g>
      )
    case 'perch':
      return (
        <g>
          {L(x + 2, y + h, x + 2, y + 7, o, 1)}
          {L(x + 2, y + 7, x + w - 1, y + 7, c.wood, 2)}
          {P(`M${x + 8} ${y + 7} q0 -6 5 -6 q5 0 5 6 z`, c.bird, o, 1)}
          {C(x + 13, y + 2, 0.8, o)}
        </g>
      )
  }
}

/** Solar panels, a planter garden, a skylight and a bird perch on the roofs. Static: no state, no events, no animation. */
export function TownRooftop() {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {ROOFTOP_ITEMS.map((p, i) => <Item key={i} p={p} />)}
    </g>
  )
}
