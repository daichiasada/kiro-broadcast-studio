// Rooftop extras (decoration only, no behaviour, no timers): solar panels, a planter garden, a skylight and a bird perch.
// Pure data in SVG units of the town view box. Each box is the drawn extent including stroke widths: the component
// draws every shape inside it, inset by half the stroke. They stand in free roof space, clear of the existing roof
// props, the flower beds, the radio tower, the On air sign and the Kiro hit boxes (rooftop.test.ts checks it).
import { bx, type Box, type TownBuildingId } from './layout'

export type RooftopKind = 'solar' | 'planter' | 'skylight' | 'perch'
export interface RooftopItem { kind: RooftopKind; building: TownBuildingId; box: Box }

export const ROOFTOP_STROKE = 1

export const ROOFTOP_ITEMS: RooftopItem[] = [
  { kind: 'solar', building: 'agency', box: bx(132, 234, 54, 16) },
  { kind: 'planter', building: 'agency', box: bx(238, 232, 28, 18) },
  { kind: 'skylight', building: 'production', box: bx(150, 464, 30, 6) },
  { kind: 'perch', building: 'station', box: bx(526, 212, 20, 18) },
]

/** Every box of the rooftop extras, for overlap checks. */
export const rooftopBoxes = (): { id: string; box: Box }[] => ROOFTOP_ITEMS.map((p, i) => ({ id: `${p.building}-${p.kind}${i}`, box: p.box }))
