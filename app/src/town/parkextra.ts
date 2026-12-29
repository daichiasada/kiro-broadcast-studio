// More park details (decoration only, no behaviour, no timers, nothing moves): a paving ring round the fountain, lotus
// flowers on the pond, a winding footpath, a picnic blanket, stones, stumps and a blank signpost. Pure data in SVG units
// of the town view box. Every box is the drawn extent, strokes included. The footpath and the paving ring are ground-level:
// TownParkGround draws them right after the ground, under the trees and the other park items. Everything else is drawn
// by TownParkExtra on top. parkextra.test.ts checks all of it against the park, the buildings and every other decoration.
import { bx, type Box } from './layout'
import { FOUNTAIN } from './park'

/** Paving ring round the fountain: a circle of this radius about the fountain centre (stroke included). */
export const RING_R = 24
export const RING_CENTER = { x: FOUNTAIN.x + FOUNTAIN.w / 2, y: FOUNTAIN.y + FOUNTAIN.h / 2 }
/** The ring's bounding box. The fountain stands inside it, so overlap checks use the four strips around the fountain. */
export const RING: Box = bx(RING_CENTER.x - RING_R, RING_CENTER.y - RING_R, 2 * RING_R, 2 * RING_R)
export const ringStrips = (): Box[] => {
  const f = FOUNTAIN
  return [
    bx(RING.x, RING.y, RING.w, f.y - RING.y),
    bx(RING.x, f.y + f.h, RING.w, RING.y + RING.h - f.y - f.h),
    bx(RING.x, f.y, f.x - RING.x, f.h),
    bx(f.x + f.w, f.y, RING.x + RING.w - f.x - f.w, f.h),
  ]
}

/** Lotus flowers: a pad with a pink flower, on the water of the pond. */
export const LOTUS: Box[] = [bx(984, 282, 8, 8), bx(998, 312, 8, 8), bx(950, 274, 8, 8)]

/** The footpath is a stroked curve of this width through these points, leaving the paving ring and ending at the bench. */
export const PATH_W = 6
export const PATH_POINTS: [number, number][] = [[1053, 348], [1040, 356], [1024, 352], [1008, 362], [1000, 376], [992, 388]]
/** One box per segment, grown by half the stroke width (round caps reach that far). */
export const pathSegments = (): Box[] =>
  PATH_POINTS.slice(1).map(([x, y], i) => {
    const [px, py] = PATH_POINTS[i]
    const h = PATH_W / 2
    return bx(Math.min(x, px) - h, Math.min(y, py) - h, Math.abs(x - px) + PATH_W, Math.abs(y - py) + PATH_W)
  })

export const BLANKET: Box = bx(1076, 384, 36, 24)
/** Stones (a pebble pair each) and tree stumps on the grass. */
export const STONES: Box[] = [bx(950, 342, 12, 7), bx(1000, 342, 10, 6), bx(1148, 322, 12, 7)]
export const STUMPS: Box[] = [bx(886, 350, 12, 12), bx(1124, 336, 12, 12)]
/** A signpost with two blank boards: no text. */
export const SIGNPOST: Box = bx(1116, 382, 14, 24)

/** Boxes lying on the grass above the ground layer. */
export function parkExtraSolidBoxes(): { id: string; box: Box }[] {
  return [
    ...LOTUS.map((b, i) => ({ id: `lotus${i}`, box: b })),
    { id: 'blanket', box: BLANKET },
    ...STONES.map((b, i) => ({ id: `stone${i}`, box: b })),
    ...STUMPS.map((b, i) => ({ id: `stump${i}`, box: b })),
    { id: 'signpost', box: SIGNPOST },
  ]
}

/** Ground-level boxes: the paving ring (as strips round the fountain) and the footpath segments. */
export function parkExtraGroundBoxes(): { id: string; box: Box }[] {
  return [...ringStrips().map((b, i) => ({ id: `ring${i}`, box: b })), ...pathSegments().map((b, i) => ({ id: `path${i}`, box: b }))]
}

/** Every box of the park extras, for overlap checks. */
export const parkExtraBoxes = (): { id: string; box: Box }[] => [...parkExtraGroundBoxes(), ...parkExtraSolidBoxes()]
