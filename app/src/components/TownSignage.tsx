import { BAND_ITEMS, POLE_ITEMS, type SignageItem } from '../town/signage'
import { PALETTE } from '../town/palette'
import { C, L, P, R } from './townShapes'

function Item({ s }: { s: SignageItem }) {
  const c = PALETTE.signage
  const { x, y, w, h } = s.box
  const mx = x + w / 2
  switch (s.kind) {
    case 'lamp':
      return C(mx, y + h / 2, h / 2, c.lamp, PALETTE.outline, 1)
    case 'grille':
      return (
        <g>
          {R(x, y, w, h, c.body, 1, PALETTE.outline, 1)}
          {[3, 6, 9].map((d) => L(x + 2, y + d, x + w - 2, y + d, c.slot, 1, undefined, d))}
        </g>
      )
    case 'horn':
      return (
        <g>
          {R(x, y + 3, 4, h - 6, c.body, undefined, PALETTE.outline, 1)}
          {P(`M${x + 4} ${y + 3} L${x + w} ${y} L${x + w} ${y + h} L${x + 4} ${y + h - 3} Z`, c.body, PALETTE.outline, 1)}
        </g>
      )
    case 'dishPole':
      return (
        <g>
          {L(mx, y + h, mx, y + 10, PALETTE.outline, 2)}
          {P(`M${x} ${y + 2} A${w / 2} 10 0 0 0 ${x + w} ${y + 2} Z`, c.dish, PALETTE.outline, 1)}
          {C(mx, y + 10, 1.5, c.lamp)}
        </g>
      )
    default:
      return (
        <g>
          {L(mx, y + h, mx, y + 4, PALETTE.outline, 2)}
          {L(x, y + 12, x + w, y + 12, PALETTE.outline, 1)}
          {L(x + 2, y + 19, x + w - 2, y + 19, PALETTE.outline, 1)}
          {C(mx, y + 3, 3, c.beacon, PALETTE.outline, 1)}
        </g>
      )
  }
}

/** Lights, vents and a loudspeaker on the station roof band, plus a dish pole and an antenna mast. Static decoration. */
export function TownSignage() {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {[...BAND_ITEMS, ...POLE_ITEMS].map((s, i) => <Item key={i} s={s} />)}
    </g>
  )
}
