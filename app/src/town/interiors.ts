// Interior props of the ad agency and the production company.
// Decoration only, no behaviour. Pure data in SVG units of the town view box. Every prop sits inside the
// building window, clear of the Kiro hit boxes, the doors, the delivery points and the cutaway label card
// (interiors.test.ts checks it).
import { bx, BUILDING_BOX, type Box } from './layout'

/** The glass area drawn inside the agency and the production company (see TownBuilding). */
export const interiorWindow = (id: 'agency' | 'production'): Box => {
  const b = BUILDING_BOX[id]
  return { x: b.x + 30, y: b.y + 40, w: b.w - 60, h: b.h - 56 }
}

export type PropKind = 'desk' | 'monitor' | 'board' | 'plant' | 'camera' | 'clapper'
export interface Prop { kind: PropKind; box: Box }

export const AGENCY_PROPS: Prop[] = [
  { kind: 'monitor', box: bx(78, 366, 30, 18) },
  { kind: 'desk', box: bx(66, 384, 56, 30) },
  { kind: 'board', box: bx(186, 318, 48, 36) },
  { kind: 'plant', box: bx(196, 384, 30, 30) },
]

export const PRODUCTION_PROPS: Prop[] = [
  { kind: 'monitor', box: bx(70, 556, 22, 28) },
  { kind: 'monitor', box: bx(96, 556, 22, 28) },
  { kind: 'desk', box: bx(66, 584, 56, 30) },
  { kind: 'camera', box: bx(188, 544, 44, 30) },
  { kind: 'clapper', box: bx(190, 588, 40, 26) },
]

export const INTERIOR_PROPS: Record<'agency' | 'production', Prop[]> = { agency: AGENCY_PROPS, production: PRODUCTION_PROPS }
