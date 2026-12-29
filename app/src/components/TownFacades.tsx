import { FACADES, houseAwning, type Awning, type FacadeWindow } from '../town/facades'
import { HOUSE_BOX, type HouseId, type TownBuildingId } from '../town/layout'
import { PALETTE } from '../town/palette'

const HOUSE_IDS = Object.keys(HOUSE_BOX) as HouseId[]
const BUILDING_IDS = Object.keys(FACADES) as TownBuildingId[]
const line = { stroke: PALETTE.outline, strokeWidth: 1 }

function AwningShape({ a }: { a: Awning }) {
  const { x, y, w, h } = a.box
  const sw = w / a.stripes
  return (
    <g>
      {Array.from({ length: a.stripes }, (_, i) => (
        <rect key={i} x={x + i * sw} y={y} width={sw} height={h} fill={i % 2 === 0 ? PALETTE.facade.awning : PALETTE.facade.awningAlt} />
      ))}
      <rect x={x} y={y} width={w} height={h} fill="none" {...line} />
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
          <circle cx={x + w / 2} cy={y + h / 2} r={Math.min(w, h) / 2} fill={PALETTE.window} stroke={c.frame} strokeWidth="2" />
          <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} {...line} />
        </g>
      )
    case 'arch':
      return (
        <g>
          <path d={`M${x} ${y + h} V${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} V${y + h} Z`} fill={PALETTE.window} stroke={c.frame} strokeWidth="2" />
          <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} {...line} />
        </g>
      )
    case 'shutter':
      return (
        <g>
          <rect x={x + 4} y={y} width={w - 8} height={h} fill={PALETTE.window} stroke={c.frame} strokeWidth="1" />
          <rect x={x} y={y} width="4" height={h} fill={c.shutter} {...line} />
          <rect x={x + w - 4} y={y} width="4" height={h} fill={c.shutter} {...line} />
        </g>
      )
    case 'square':
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} fill={PALETTE.window} stroke={c.frame} strokeWidth="2" />
          <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} {...line} />
          <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} {...line} />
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
    <g data-facade-details aria-hidden="true" pointerEvents="none">
      {BUILDING_IDS.filter((id) => id !== openBuilding).map((id) => (
        <g key={id} data-facade-details-of={id}>
          {FACADES[id].windows.map((win, i) => <WindowShape key={i} win={win} />)}
          {FACADES[id].doors.map((d, i) => (
            <g key={i}>
              <rect x={d.x} y={d.y} width={d.w} height={d.h} rx="2" fill={PALETTE.facade.door} {...line} />
              <circle cx={d.x + d.w - 5} cy={d.y + d.h / 2} r="1.8" fill={PALETTE.facade.knob} />
            </g>
          ))}
          {FACADES[id].awnings.map((a, i) => <AwningShape key={i} a={a} />)}
        </g>
      ))}
      {HOUSE_IDS.map((id) => <g key={id} data-facade-details-of={id}><AwningShape a={houseAwning(id)} /></g>)}
    </g>
  )
}
