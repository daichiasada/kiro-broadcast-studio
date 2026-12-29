import { PALETTE } from '../town/palette'
import { MINI_CLOUDS, SKY_PROPS, TILE_STANDS, type SkyProp } from '../town/tileprops'

function SkyShape({ p }: { p: SkyProp }) {
  const c = PALETTE.tileProps
  const { x, y, w, h } = p.box
  const line = { stroke: PALETTE.outline, strokeWidth: 1 }
  if (p.kind === 'rack') {
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} rx="2" fill={c.body} {...line} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={x + 2} y={y + 3 + i * 6} width={w - 4} height="4" fill={c.slot} />
            <circle cx={x + w - 4} cy={y + 5 + i * 6} r="1" fill={c.led} />
          </g>
        ))}
      </g>
    )
  }
  const mx = x + w / 2
  return (
    <g>
      <line x1={mx} y1={y + h} x2={mx} y2={y + 2} {...line} strokeWidth="2" />
      <line x1={x} y1={y + 8} x2={x + w} y2={y + 8} {...line} />
      <line x1={x + 2} y1={y + 14} x2={x + w - 2} y2={y + 14} {...line} />
      <circle cx={mx} cy={y + 2} r="2" fill={c.led} {...line} />
    </g>
  )
}

/** Stands and cables under the service tiles, racks and antennas on the tile row, and mini clouds. Static decoration. */
export function TownTileProps() {
  const c = PALETTE.tileProps
  return (
    <g data-tile-props aria-hidden="true" pointerEvents="none">
      <g fill={PALETTE.cloud} stroke={PALETTE.outline} strokeWidth="1">
        {MINI_CLOUDS.map((m, i) => <ellipse key={i} cx={m.cx} cy={m.cy} rx={m.rx} ry={m.ry} />)}
      </g>
      {TILE_STANDS.map((s) => (
        <g key={s.tile} data-tile-stand={s.tile}>
          {s.cable && (
            <path
              d={`M${s.cable.x} ${s.cable.y + 1} Q${s.cable.x + s.cable.w / 2} ${s.cable.y + s.cable.h * 2 - 1} ${s.cable.x + s.cable.w} ${s.cable.y + 1}`}
              fill="none" stroke={c.cable} strokeWidth="1.5"
            />
          )}
          {s.feet.map((f, i) => <rect key={i} x={f.x} y={f.y} width={f.w} height={f.h} rx="1" fill={c.body} stroke={PALETTE.outline} strokeWidth="1" />)}
        </g>
      ))}
      {SKY_PROPS.map((p, i) => <SkyShape key={i} p={p} />)}
    </g>
  )
}
