import { PALETTE } from '../town/palette'
import { BIRDS, ROOF_PROPS, SKY_CLOUDS, SUN, chimneyBox, type RoofProp } from '../town/roofs'
import { HOUSE_BOX, type HouseId } from '../town/layout'

const HOUSE_IDS = Object.keys(HOUSE_BOX) as HouseId[]

function RoofShape({ p }: { p: RoofProp }) {
  const c = PALETTE.roofSky
  const { x, y, w, h } = p.box
  const line = { stroke: PALETTE.outline, strokeWidth: 1 }
  switch (p.kind) {
    case 'ac':
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx="2" fill={c.unit} {...line} />
          <circle cx={x + w / 2} cy={y + h / 2} r={Math.min(w, h) / 2 - 3} fill={c.unitDark} {...line} />
        </g>
      )
    case 'vent':
      return (
        <g>
          <rect x={x + 2} y={y + 4} width={w - 4} height={h - 4} fill={c.unit} {...line} />
          <rect x={x} y={y} width={w} height="5" rx="2" fill={c.unitDark} {...line} />
        </g>
      )
    case 'tank':
      return (
        <g>
          <line x1={x + 6} y1={y + h - 6} x2={x + 3} y2={y + h} {...line} />
          <line x1={x + w - 6} y1={y + h - 6} x2={x + w - 3} y2={y + h} {...line} />
          <rect x={x} y={y + 4} width={w} height={h - 10} rx="5" fill={c.tank} {...line} />
          <polygon points={`${x},${y + 6} ${x + w / 2},${y} ${x + w},${y + 6}`} fill={c.unitDark} {...line} />
        </g>
      )
    case 'dish':
      return (
        <g>
          <line x1={x + w / 2} y1={y + h} x2={x + w / 2} y2={y + h - 8} {...line} strokeWidth="3" />
          <ellipse cx={x + w / 2} cy={y + h / 2 - 2} rx={w / 2} ry={h / 2 - 4} fill={c.dish} {...line} />
          <circle cx={x + w - 4} cy={y + 4} r="2" fill={c.unitDark} />
        </g>
      )
  }
}

/** Air conditioners, vents, water tanks and dishes on the roofs, and a chimney on each house. Decoration only: no state, no events. */
export function TownRoofDetails() {
  return (
    <g data-roof-details aria-hidden="true">
      {(Object.keys(ROOF_PROPS) as (keyof typeof ROOF_PROPS)[]).map((id) => (
        <g key={id} data-roof-props={id}>
          {ROOF_PROPS[id].map((p, i) => <RoofShape key={i} p={p} />)}
        </g>
      ))}
      {HOUSE_IDS.map((id) => {
        const b = chimneyBox(id)
        return (
          <g key={id} data-chimney={id}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={PALETTE.roofSky.chimney} stroke={PALETTE.outline} strokeWidth="1" />
            <rect x={b.x - 2} y={b.y - 3} width={b.w + 4} height="4" rx="1" fill={PALETTE.roofSky.unitDark} stroke={PALETTE.outline} strokeWidth="1" />
          </g>
        )
      })}
    </g>
  )
}

/** Small clouds, a sun and birds in the sky band. Static, drawn behind the service tiles and the Engineer Kiro. */
export function TownSkyDetails() {
  return (
    <g data-sky-details aria-hidden="true">
      <g fill={PALETTE.cloud} stroke={PALETTE.outline} strokeWidth="1">
        {SKY_CLOUDS.map((c, i) => <ellipse key={i} cx={c.cx} cy={c.cy} rx={c.rx} ry={c.ry} />)}
      </g>
      <circle cx={SUN.cx} cy={SUN.cy} r={SUN.r} fill={PALETTE.roofSky.sun} stroke={PALETTE.outline} strokeWidth="1" />
      {BIRDS.map((b, i) => (
        <path key={i} d={`M${b.x} ${b.y + b.h} q${b.w / 4} ${-b.h * 2} ${b.w / 2} 0 q${b.w / 4} ${-b.h * 2} ${b.w / 2} 0`} fill="none" stroke={PALETTE.outline} strokeWidth="2" />
      ))}
    </g>
  )
}
