import { FACADES, houseAwning, type Awning, type FacadeWindow } from '../town/facades'
import { HOUSE_BOX, type HouseId, type TownBuildingId } from '../town/layout'
import { PALETTE } from '../town/palette'
import { STROKE } from '../town/style'
import { C, L, R, RB } from './townShapes'

const HOUSE_IDS = Object.keys(HOUSE_BOX) as HouseId[]
const BUILDING_IDS = Object.keys(FACADES) as TownBuildingId[]

function AwningShape({ a }: { a: Awning }) {
  const { x, y, w, h } = a.box
  const sw = w / a.stripes
  return (
    <g>
      {Array.from({ length: a.stripes }, (_, i) => R(x + i * sw, y, sw, h, i % 2 === 0 ? PALETTE.facade.awning : PALETTE.facade.awningAlt, undefined, undefined, undefined, i))}
      {R(x, y, w, h, 'none', undefined, PALETTE.outline, STROKE)}
    </g>
  )
}

function WindowShape({ win }: { win: FacadeWindow }) {
  const { x, y, w, h } = win.box
  return (
    <g>
      {R(x + 1, y + 1, w - 2, h - 2, PALETTE.window, undefined, PALETTE.facade.frame, STROKE)}
      {L(x + w / 2, y + 1, x + w / 2, y + h - 1, PALETTE.outline, 1)}
      {L(x + 1, y + h / 2, x + w - 1, y + h / 2, PALETTE.outline, 1)}
    </g>
  )
}

/**
 * Entrance awnings, doors and windows on the building facades, and an awning over each house window.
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
              {RB(d, PALETTE.facade.door, 2, PALETTE.outline, STROKE)}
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
