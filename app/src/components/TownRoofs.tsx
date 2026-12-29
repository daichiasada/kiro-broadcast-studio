import { PALETTE } from '../town/palette'
import { C, E, G, L, P, R } from './townShapes'
import { BIRDS, ROOF_PROPS, SKY_CLOUDS, SUN, chimneyBox, type RoofProp } from '../town/roofs'
import { HOUSE_BOX, type HouseId } from '../town/layout'

const HOUSE_IDS = Object.keys(HOUSE_BOX) as HouseId[]

function RoofShape({ p }: { p: RoofProp }) {
  const c = PALETTE.roofSky
  const { x, y, w, h } = p.box
  switch (p.kind) {
    case 'ac':
      return (
        <g>
          {R(x, y, w, h, c.unit, 2, PALETTE.outline, 1)}
          {C(x + w / 2, y + h / 2, Math.min(w, h) / 2 - 3, c.unitDark, PALETTE.outline, 1)}
        </g>
      )
    case 'vent':
      return (
        <g>
          {R(x + 2, y + 4, w - 4, h - 4, c.unit, undefined, PALETTE.outline, 1)}
          {R(x, y, w, 5, c.unitDark, 2, PALETTE.outline, 1)}
        </g>
      )
    case 'tank':
      return (
        <g>
          {L(x + 6, y + h - 6, x + 3, y + h, PALETTE.outline, 1)}
          {L(x + w - 6, y + h - 6, x + w - 3, y + h, PALETTE.outline, 1)}
          {R(x, y + 4, w, h - 10, c.tank, 5, PALETTE.outline, 1)}
          {G(`${x},${y + 6} ${x + w / 2},${y} ${x + w},${y + 6}`, c.unitDark, PALETTE.outline, 1)}
        </g>
      )
    case 'dish':
      return (
        <g>
          {L(x + w / 2, y + h, x + w / 2, y + h - 8, PALETTE.outline, 3)}
          {E(x + w / 2, y + h / 2 - 2, w / 2, h / 2 - 4, c.dish, PALETTE.outline, 1)}
          {C(x + w - 4, y + 4, 2, c.unitDark)}
        </g>
      )
  }
}

/** Air conditioners, vents, water tanks and dishes on the roofs, and a chimney on each house. Decoration only: no state, no events. */
export function TownRoofDetails() {
  return (
    <g aria-hidden="true">
      {(Object.keys(ROOF_PROPS) as (keyof typeof ROOF_PROPS)[]).map((id) => (
        <g key={id}>
          {ROOF_PROPS[id].map((p, i) => <RoofShape key={i} p={p} />)}
        </g>
      ))}
      {HOUSE_IDS.map((id) => {
        const b = chimneyBox(id)
        return (
          <g key={id}>
            {R(b.x, b.y, b.w, b.h, PALETTE.roofSky.chimney, undefined, PALETTE.outline, 1)}
            {R(b.x - 2, b.y - 3, b.w + 4, 4, PALETTE.roofSky.unitDark, 1, PALETTE.outline, 1)}
          </g>
        )
      })}
    </g>
  )
}

/** Small clouds, a sun and birds in the sky band. Static, drawn behind the service tiles and the Engineer Kiro. */
export function TownSkyDetails() {
  return (
    <g aria-hidden="true">
      <g fill={PALETTE.cloud} stroke={PALETTE.outline} strokeWidth="1">
        {SKY_CLOUDS.map((c, i) => E(c.cx, c.cy, c.rx, c.ry, undefined, undefined, undefined, i))}
      </g>
      {C(SUN.cx, SUN.cy, SUN.r, PALETTE.roofSky.sun, PALETTE.outline, 1)}
      {BIRDS.map((b, i) => P(`M${b.x} ${b.y + b.h} q${b.w / 4} ${-b.h * 2} ${b.w / 2} 0 q${b.w / 4} ${-b.h * 2} ${b.w / 2} 0`, 'none', PALETTE.outline, 2, i))}
    </g>
  )
}
