import { BAND_ITEMS, POLE_ITEMS, type SignageItem } from '../town/signage'
import { PALETTE } from '../town/palette'

function Item({ s }: { s: SignageItem }) {
  const c = PALETTE.signage
  const { x, y, w, h } = s.box
  const line = { stroke: PALETTE.outline, strokeWidth: 1 }
  const mx = x + w / 2
  switch (s.kind) {
    case 'lamp':
      return <circle cx={mx} cy={y + h / 2} r={h / 2} fill={c.lamp} {...line} />
    case 'grille':
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx="1" fill={c.body} {...line} />
          {[3, 6, 9].map((d) => <line key={d} x1={x + 2} y1={y + d} x2={x + w - 2} y2={y + d} stroke={c.slot} strokeWidth="1" />)}
        </g>
      )
    case 'horn':
      return (
        <g>
          <rect x={x} y={y + 3} width="4" height={h - 6} fill={c.body} {...line} />
          <path d={`M${x + 4} ${y + 3} L${x + w} ${y} L${x + w} ${y + h} L${x + 4} ${y + h - 3} Z`} fill={c.body} {...line} />
        </g>
      )
    case 'dishPole':
      return (
        <g>
          <line x1={mx} y1={y + h} x2={mx} y2={y + 10} {...line} strokeWidth="2" />
          <path d={`M${x} ${y + 2} A${w / 2} 10 0 0 0 ${x + w} ${y + 2} Z`} fill={c.dish} {...line} />
          <circle cx={mx} cy={y + 10} r="1.5" fill={c.lamp} />
        </g>
      )
    default:
      return (
        <g>
          <line x1={mx} y1={y + h} x2={mx} y2={y + 4} {...line} strokeWidth="2" />
          <line x1={x} y1={y + 12} x2={x + w} y2={y + 12} {...line} />
          <line x1={x + 2} y1={y + 19} x2={x + w - 2} y2={y + 19} {...line} />
          <circle cx={mx} cy={y + 3} r="3" fill={c.beacon} {...line} />
        </g>
      )
  }
}

/** Lights, vents and a loudspeaker on the station roof band, plus a dish pole and an antenna mast. Static decoration. */
export function TownSignage() {
  return (
    <g data-signage aria-hidden="true" pointerEvents="none">
      {[...BAND_ITEMS, ...POLE_ITEMS].map((s, i) => <Item key={i} s={s} />)}
    </g>
  )
}
