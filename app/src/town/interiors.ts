// Interior props of the ad agency and the production company (decoration only, no behaviour).
// The agency is a studio-like office: drafting table with a lamp, mood board, sketch rack, a camera on a tripod and a
// desk with two monitors. The production company is an editing bay: a console with two timeline monitors, a tape rack
// and a reel rack on the wall, a camera rig and a clapper. They share no furniture.
// Pure data in SVG units of the town view box. Each room has a back wall band above a floor band; wall items hang on
// the wall band, floor items stand in the floor band (their bottom edge is inside it). Every prop sits inside the
// building window, clear of the Kiro hit boxes, the doors, the delivery points and the cutaway label card
// (interiors.test.ts checks it).
import { bx, BUILDING_BOX, type Box } from './layout'

export type InteriorId = 'agency' | 'production'

/** The glass area drawn inside the agency and the production company (see TownBuilding). */
export const interiorWindow = (id: InteriorId): Box => {
  const b = BUILDING_BOX[id]
  return { x: b.x + 30, y: b.y + 40, w: b.w - 60, h: b.h - 56 }
}

/** Where the floor band starts, as a y value: a Kiro's feet (spot y + 27) stand in the band. */
const FLOOR_Y: Record<InteriorId, number> = { agency: 362, production: 576 }

/** The floor band: the lower part of the glass. */
export const interiorFloor = (id: InteriorId): Box => {
  const w = interiorWindow(id)
  return bx(w.x, FLOOR_Y[id], w.w, w.y + w.h - FLOOR_Y[id])
}

export type PropKind = 'desk' | 'monitor' | 'moodBoard' | 'sketchRack' | 'drafting' | 'camera' | 'clapper' | 'tapeRack' | 'reelRack'
export interface Prop { kind: PropKind; box: Box }

export const AGENCY_PROPS: Prop[] = [
  { kind: 'moodBoard', box: bx(66, 302, 50, 34) },
  { kind: 'sketchRack', box: bx(184, 302, 48, 32) },
  { kind: 'drafting', box: bx(66, 386, 54, 34) },
  { kind: 'camera', box: bx(138, 384, 30, 36) },
  { kind: 'monitor', box: bx(178, 384, 18, 14) },
  { kind: 'monitor', box: bx(206, 384, 18, 14) },
  { kind: 'desk', box: bx(176, 398, 56, 22) },
]

export const PRODUCTION_PROPS: Prop[] = [
  { kind: 'tapeRack', box: bx(66, 520, 56, 32) },
  { kind: 'reelRack', box: bx(176, 520, 56, 32) },
  { kind: 'monitor', box: bx(68, 584, 24, 14) },
  { kind: 'monitor', box: bx(96, 584, 24, 14) },
  { kind: 'desk', box: bx(66, 598, 56, 22) },
  { kind: 'clapper', box: bx(132, 600, 30, 20) },
  { kind: 'camera', box: bx(180, 580, 48, 40) },
]

export const INTERIOR_PROPS: Record<InteriorId, Prop[]> = { agency: AGENCY_PROPS, production: PRODUCTION_PROPS }
