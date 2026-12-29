// Pond corner of the park right of the station (decoration only, no behaviour, no timers, no flowing water).
// Pure data in SVG units of the town view box. Everything lies on free grass inside the park area, clear of the
// existing trees and bench, the Homes sign and the houses (park.test.ts checks it).
import { bx, type Box } from './layout'

/** The light green park area drawn by TownGround. */
export const PARK_AREA: Box = bx(850, 250, 330, 190)

/** The pond is an ellipse filling this box; its lighter rim is a wider stroke of the same ellipse. */
export const POND: Box = bx(908, 270, 104, 66)
/** Stroke width of the rim. The stroke is centred on the ellipse edge, so it reaches half this width past POND. */
export const POND_RIM = 5
/** The pond as drawn: POND grown by half the rim stroke on every side. Overlap checks use this box. */
export const POND_DRAWN: Box = { x: POND.x - POND_RIM / 2, y: POND.y - POND_RIM / 2, w: POND.w + POND_RIM, h: POND.h + POND_RIM }

/** A wooden bridge across the middle of the pond. It lies inside the pond box, on the water. */
export const BRIDGE: Box = bx(912, 297, 96, 12)
export const BRIDGE_PLANKS = 12

/** Two lily pads on the water, clear of the bridge. */
export const LILY_PADS: Box[] = [
  bx(934, 278, 12, 8),
  bx(978, 316, 14, 8),
]

/** A bench below the pond, facing it. The other bench is GROUND_BENCH in layout.ts. */
export const PARK_BENCH: Box = bx(904, 352, 44, 14)

/** The sand path: from the kerb of the east street straight to the west end of the bridge. */
export const PATH: Box = bx(830, 300, 74, 6)

/** Boxes that stand on the grass. The bridge and pads lie on the pond and are checked against it separately. */
export function parkSolidBoxes(): { id: string; box: Box }[] {
  return [
    { id: 'pond', box: POND_DRAWN },
    { id: 'path', box: PATH },
    { id: 'bench', box: PARK_BENCH },
  ]
}

/** Every box of the park details, for overlap checks. */
export function parkBoxes(): { id: string; box: Box }[] {
  return [
    ...parkSolidBoxes(),
    { id: 'bridge', box: BRIDGE },
    ...LILY_PADS.map((b, i) => ({ id: `pad${i}`, box: b })),
  ]
}
