import { INTERIOR_PROPS, type Prop } from '../town/interiors'
import { PALETTE } from '../town/palette'

function PropShape({ p }: { p: Prop }) {
  const c = PALETTE.interior
  const { x, y, w, h } = p.box
  const line = { stroke: PALETTE.outline, strokeWidth: 1 }
  switch (p.kind) {
    case 'desk':
      return <rect x={x} y={y} width={w} height={h} rx="3" fill={c.desk} {...line} />
    case 'monitor':
      return <rect x={x} y={y} width={w} height={h} rx="2" fill={c.screen} stroke={c.screenGlow} strokeWidth="1" />
    case 'board':
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx="3" fill={c.board} {...line} />
          <rect x={x + 6} y={y + 6} width="16" height="12" fill={c.note} />
          <rect x={x + 26} y={y + 10} width="16" height="12" fill={c.noteAlt} />
        </g>
      )
    case 'plant':
      return (
        <g>
          <rect x={x + 8} y={y + 18} width={w - 16} height={h - 18} rx="2" fill={c.pot} {...line} />
          <circle cx={x + w / 2} cy={y + 10} r="10" fill={c.leaf} {...line} />
        </g>
      )
    case 'camera':
      return (
        <g>
          <rect x={x} y={y} width={w - 10} height={h - 8} rx="3" fill={c.camera} {...line} />
          <polygon points={`${x + w - 10},${y + 6} ${x + w},${y} ${x + w},${y + h - 10} ${x + w - 10},${y + h - 14}`} fill={c.camera} {...line} />
          <line x1={x + 18} y1={y + h - 8} x2={x + 12} y2={y + h} {...line} />
          <line x1={x + 18} y1={y + h - 8} x2={x + 24} y2={y + h} {...line} />
        </g>
      )
    case 'clapper':
      return (
        <g>
          <rect x={x} y={y + 8} width={w} height={h - 8} rx="2" fill={c.clapper} {...line} />
          <rect x={x} y={y} width={w} height="8" fill={c.clapperTop} {...line} />
        </g>
      )
  }
}

/** Interior props of the agency and the production company. Decoration only: no state, no events. */
export function TownInteriors() {
  return (
    <g data-interiors aria-hidden="true" pointerEvents="none">
      {(Object.keys(INTERIOR_PROPS) as (keyof typeof INTERIOR_PROPS)[]).map((id) => (
        <g key={id} data-interior={id}>
          {INTERIOR_PROPS[id].map((p, i) => <PropShape key={i} p={p} />)}
        </g>
      ))}
    </g>
  )
}
