// Rooftop extras (decoration only, no behaviour, no timers): solar panels, a planter garden, a skylight and a bird perch.
// Pure data in SVG units of the town view box. Each box is the drawn extent including stroke widths: the component
// draws every shape inside it, inset by half the stroke. They stand in free roof space, clear of the existing roof
// props, the flower beds, the radio tower, the On air sign and the Kiro hit boxes (rooftop.test.ts checks it).
import type { Box, TownBuildingId } from './layout'

export type RooftopKind = 'solar' | 'planter' | 'skylight' | 'perch'
export interface RooftopItem { kind: RooftopKind; building: TownBuildingId; box: Box }

export const ROOFTOP_STROKE = 1

export const ROOFTOP_ITEMS: RooftopItem[] = [
  { kind: 'solar', building: 'agency', box: { x: 132, y: 234, w: 54, h: 16 } },
  { kind: 'planter', building: 'agency', box: { x: 238, y: 232, w: 28, h: 18 } },
  { kind: 'skylight', building: 'production', box: { x: 150, y: 464, w: 30, h: 6 } },
  { kind: 'perch', building: 'station', box: { x: 526, y: 212, w: 20, h: 18 } },
]

/** Every box of the rooftop extras, for overlap checks. */
export const rooftopBoxes = (): { id: string; box: Box }[] => ROOFTOP_ITEMS.map((p, i) => ({ id: `${p.building}-${p.kind}${i}`, box: p.box }))
