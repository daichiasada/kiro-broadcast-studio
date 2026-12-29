import { PALETTE } from '../town/palette'
import { STROKE } from '../town/style'
import { C, E, L, R, RB } from './townShapes'
import { ROOF_PROPS, SKY_CLOUDS, SUN, chimneyBox, type RoofProp } from '../town/roofs'
import { HOUSE_BOX, type HouseId } from '../town/layout'

const HOUSE_IDS = Object.keys(HOUSE_BOX) as HouseId[]

function RoofShape({ p }: { p: RoofProp }) {
  const c = PALETTE.roofSky
  const { x, y, w, h } = p.box
  switch (p.kind) {
    case 'vent':
      return (
        <g>
          {R(x + 2, y + 4, w - 4, h - 4, c.unit, undefined, PALETTE.outline, STROKE)}
          {R(x, y, w, 5, c.unitDark, 2, PALETTE.outline, STROKE)}
        </g>
      )
    case 'dish':
      return (
        <g>
          {L(x + w / 2, y + h, x + w / 2, y + h - 8, PALETTE.outline, STROKE)}
          {E(x + w / 2, y + h / 2 - 2, w / 2, h / 2 - 4, c.dish, PALETTE.outline, STROKE)}
                  </g>
      )
  }
}

/** A vent or a dish on each roof, and a chimney on each house. Decoration only: no state, no events. */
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
            {RB(b, PALETTE.roofSky.chimney, undefined, PALETTE.outline, STROKE)}
            {R(b.x - 2, b.y - 3, b.w + 4, 4, PALETTE.roofSky.unitDark, 1, PALETTE.outline, STROKE)}
          </g>
        )
      })}
    </g>
  )
}

/** Small clouds and a sun in the sky band. Static, drawn behind the service tiles and the Engineer Kiro. */
export function TownSkyDetails() {
  return (
    <g aria-hidden="true">
      <g fill={PALETTE.cloud}>
        {SKY_CLOUDS.map((c, i) => E(c.cx, c.cy, c.rx, c.ry, undefined, undefined, undefined, i))}
      </g>
      {C(SUN.cx, SUN.cy, SUN.r, PALETTE.roofSky.sun)}
    </g>
  )
}
