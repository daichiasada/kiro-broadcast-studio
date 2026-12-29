import { FACADES, houseAwning, type Awning, type FacadeWindow } from '../town/facades'
import { HOUSE_BOX, type HouseId, type TownBuildingId } from '../town/layout'
import { PALETTE } from '../town/palette'
import { C, L, P, R } from './townShapes'

const HOUSE_IDS = Object.keys(HOUSE_BOX) as HouseId[]
const BUILDING_IDS = Object.keys(FACADES) as TownBuildingId[]

function AwningShape({ a }: { a: Awning }) {
  const { x, y, w, h } = a.box
  const sw = w / a.stripes
  return (
    <g>
      {Array.from({ length: a.stripes }, (_, i) => R(x + i * sw, y, sw, h, i % 2 === 0 ? PALETTE.facade.awning : PALETTE.facade.awningAlt, undefined, undefined, undefined, i))}
      {R(x, y, w, h, 'none', undefined, PALETTE.outline, 1)}
    </g>
  )
}

function WindowShape({ win }: { win: FacadeWindow }) {
  const { x, y, w, h } = win.box
  const c = PALETTE.facade
  switch (win.kind) {
    case 'round':
      return (
        <g>
          {C(x + w / 2, y + h / 2, Math.min(w, h) / 2, PALETTE.window, c.frame, 2)}
          {L(x + w / 2, y, x + w / 2, y + h, PALETTE.outline, 1)}
        </g>
      )
    case 'arch':
      return (
        <g>
          {P(`M${x} ${y + h} V${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} V${y + h} Z`, PALETTE.window, c.frame, 2)}
          {L(x + w / 2, y, x + w / 2, y + h, PALETTE.outline, 1)}
        </g>
      )
    case 'shutter':
      return (
        <g>
          {R(x + 4, y, w - 8, h, PALETTE.window, undefined, c.frame, 1)}
          {R(x, y, 4, h, c.shutter, undefined, PALETTE.outline, 1)}
          {R(x + w - 4, y, 4, h, c.shutter, undefined, PALETTE.outline, 1)}
        </g>
      )
    case 'square':
      return (
        <g>
          {R(x, y, w, h, PALETTE.window, undefined, c.frame, 2)}
          {L(x + w / 2, y, x + w / 2, y + h, PALETTE.outline, 1)}
          {L(x, y + h / 2, x + w, y + h / 2, PALETTE.outline, 1)}
        </g>
      )
  }
}

/**
 * Entrance awnings, doors and windows of other shapes on the building facades, and an awning over each house window.
 * Decoration only: static, no state, no events. A building that is open (cutaway) shows none, like its facade text.
 */
export function TownFacades({ openBuilding = null }: { openBuilding?: TownBuildingId | null }) {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {BUILDING_IDS.filter((id) => id !== openBuilding).map((id) => (
        <g key={id}>
          {FACADES[id].windows.map((win, i) => <WindowShape key={i} win={win} />)}
          {FACADES[id].doors.map((d, i) => (
            <g key={i}>
              {R(d.x, d.y, d.w, d.h, PALETTE.facade.door, 2, PALETTE.outline, 1)}
              {C(d.x + d.w - 5, d.y + d.h / 2, 1.8, PALETTE.facade.knob)}
            </g>
          ))}
          {FACADES[id].awnings.map((a, i) => <AwningShape key={i} a={a} />)}
        </g>
      ))}
      {HOUSE_IDS.map((id) => <AwningShape key={id} a={houseAwning(id)} />)}
    </g>
  )
}
