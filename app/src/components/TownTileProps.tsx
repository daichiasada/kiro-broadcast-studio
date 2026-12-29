import { PALETTE } from '../town/palette'
import { C, E, L, R } from './townShapes'
import { MINI_CLOUDS, SKY_PROPS, TILE_STANDS, type SkyProp } from '../town/tileprops'

function SkyShape({ p }: { p: SkyProp }) {
  const c = PALETTE.tileProps
  const { x, y, w, h } = p.box
  if (p.kind === 'rack') {
    return (
      <g>
        {R(x, y, w, h, c.body, 2, PALETTE.outline, 1)}
        {[0, 1, 2].map((i) => (
          <g key={i}>
            {R(x + 2, y + 3 + i * 6, w - 4, 4, c.slot)}
            {C(x + w - 4, y + 5 + i * 6, 1, c.led)}
          </g>
        ))}
      </g>
    )
  }
  const mx = x + w / 2
  return (
    <g>
      {L(mx, y + h, mx, y + 2, PALETTE.outline, 2)}
      {L(x, y + 8, x + w, y + 8, PALETTE.outline, 1)}
      {L(x + 2, y + 14, x + w - 2, y + 14, PALETTE.outline, 1)}
      {C(mx, y + 2, 2, c.led, PALETTE.outline, 1)}
    </g>
  )
}

/** Stands and cables under the service tiles, racks and antennas on the tile row, and mini clouds. Static decoration. */
export function TownTileProps() {
  const c = PALETTE.tileProps
  return (
    <g aria-hidden="true" pointerEvents="none">
      <g fill={PALETTE.cloud} stroke={PALETTE.outline} strokeWidth="1">
        {MINI_CLOUDS.map((m, i) => E(m.cx, m.cy, m.rx, m.ry, undefined, undefined, undefined, i))}
      </g>
      {TILE_STANDS.map((s) => (
        <g key={s.tile}>
          {s.cable && (
            <path
              d={`M${s.cable.x} ${s.cable.y + 1} Q${s.cable.x + s.cable.w / 2} ${s.cable.y + s.cable.h * 2 - 1} ${s.cable.x + s.cable.w} ${s.cable.y + 1}`}
              fill="none" stroke={c.cable} strokeWidth="1.5"
            />
          )}
          {s.feet.map((f, i) => R(f.x, f.y, f.w, f.h, c.body, 1, PALETTE.outline, 1, i))}
        </g>
      ))}
      {SKY_PROPS.map((p, i) => <SkyShape key={i} p={p} />)}
    </g>
  )
}
