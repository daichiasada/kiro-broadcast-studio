// Interior props of the ad agency and the production company.
// Decoration only, no behaviour. Pure data in SVG units of the town view box. Every prop sits inside the
// building window, clear of the Kiro hit boxes, the doors, the delivery points and the cutaway label card
// (interiors.test.ts checks it).
import { BUILDING_BOX, type Box } from './layout'

/** The glass area drawn inside the agency and the production company (see TownBuilding). */
export const interiorWindow = (id: 'agency' | 'production'): Box => {
  const b = BUILDING_BOX[id]
  return { x: b.x + 30, y: b.y + 40, w: b.w - 60, h: b.h - 56 }
}

export type PropKind = 'desk' | 'monitor' | 'board' | 'plant' | 'camera' | 'clapper'
export interface Prop { kind: PropKind; box: Box }

export const AGENCY_PROPS: Prop[] = [
  { kind: 'monitor', box: { x: 78, y: 366, w: 30, h: 18 } },
  { kind: 'desk', box: { x: 66, y: 384, w: 56, h: 30 } },
  { kind: 'board', box: { x: 186, y: 318, w: 48, h: 36 } },
  { kind: 'plant', box: { x: 196, y: 384, w: 30, h: 30 } },
]

export const PRODUCTION_PROPS: Prop[] = [
  { kind: 'monitor', box: { x: 70, y: 556, w: 22, h: 28 } },
  { kind: 'monitor', box: { x: 96, y: 556, w: 22, h: 28 } },
  { kind: 'desk', box: { x: 66, y: 584, w: 56, h: 30 } },
  { kind: 'camera', box: { x: 188, y: 544, w: 44, h: 30 } },
  { kind: 'clapper', box: { x: 190, y: 588, w: 40, h: 26 } },
]

export const INTERIOR_PROPS: Record<'agency' | 'production', Prop[]> = { agency: AGENCY_PROPS, production: PRODUCTION_PROPS }
