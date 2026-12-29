// Road and pavement texture (decoration only, no behaviour, no timers): hairline cracks, tyre marks, drain grates,
// stop lines, turn arrows and gutter lines on the streets, and tile joints on the pavement strip along the bottom.
// Pure data in SVG units of the town view box. Each box is the drawn extent including stroke widths; the component
// draws every shape inside it. Marks lie inside one street (the main street keeps out of the cross streets), clear
// of the centre dashes, the crosswalks, the manholes, the puddles, the lamps and each other. Cross street marks sit
// off the door spots where Kiros stand. roadtexture.test.ts checks all of it. The component draws them at low opacity
// right above the road base, so everything else in the town covers them.
import type { Box } from './layout'

export type RoadKind = 'crack' | 'tyre' | 'grate' | 'stop' | 'arrow' | 'gutter' | 'joint'
export type Dir = 'u' | 'd' | 'l' | 'r'
export interface RoadItem { kind: RoadKind; box: Box; dir?: Dir }

/** Opacity of each kind of mark. Paint and gutters read stronger than stains so the lines stay legible. */
export const ROAD_OPACITY: Record<RoadKind, number> = { crack: 0.35, tyre: 0.2, grate: 0.55, stop: 0.5, arrow: 0.45, gutter: 0.4, joint: 0.5 }

/** The pavement strip under the main street: it starts below the kerb and ends at the bottom of the view. */
export const PAVEMENT: Box = { x: 0, y: 703, w: 1200, h: 17 }
export const PAVEMENT_OPACITY = 0.45
/** Joints between pavement slabs: one seam along the strip, and cross joints in the gaps between the props. */
export const SEAM_Y = 718
export const JOINT_Y = 705
export const JOINT_H = 12
export const JOINT_XS = [6, 18, 162, 210, 246, 294, 330, 378, 414, 462, 498, 750, 774, 834, 918, 1170, 1194]

const at = (kind: RoadKind, x: number, y: number, w: number, h: number, dir?: Dir): RoadItem => ({ kind, box: { x, y, w, h }, dir })

/** Gutter line runs on the street side of both kerbs, broken at the cross streets and the crosswalks. */
const GUTTER_RUNS: [number, number][] = [[2, 286], [334, 436], [480, 786], [834, 896], [940, 1196]]

export const ROAD_ITEMS: RoadItem[] = [
  ...[660, 698.5].flatMap((y) => GUTTER_RUNS.map(([a, b]) => at('gutter', a, y, b - a, 1.5))),
  // Cracks: the main street has two lanes (y 662 to 677 and 683 to 698), the cross streets one lane each side of the dashes.
  at('crack', 70, 664, 18, 7), at('crack', 500, 663, 18, 7), at('crack', 700, 665, 18, 7), at('crack', 980, 664, 18, 7),
  at('crack', 230, 688, 16, 8), at('crack', 586, 687, 16, 8), at('crack', 1100, 688, 16, 8),
  at('crack', 314, 300, 8, 16), at('crack', 298, 462, 8, 16), at('crack', 800, 320, 8, 16), at('crack', 816, 470, 8, 16),
  // Tyre marks: a pair of lines along a lane.
  at('tyre', 110, 666, 44, 7), at('tyre', 560, 667, 44, 7), at('tyre', 1090, 666, 44, 7),
  at('tyre', 340, 687, 44, 7), at('tyre', 700, 687, 44, 7), at('tyre', 1000, 686, 44, 7),
  at('tyre', 295, 340, 7, 44), at('tyre', 317, 346, 7, 44), at('tyre', 817, 250, 7, 44), at('tyre', 795, 400, 7, 44),
  // Drain grates beside the kerbs.
  at('grate', 40, 662, 10, 6), at('grate', 640, 662, 10, 6), at('grate', 250, 692, 10, 6), at('grate', 390, 692, 10, 6),
  at('grate', 500, 692, 10, 6), at('grate', 760, 692, 10, 6), at('grate', 960, 692, 10, 6), at('grate', 1170, 692, 10, 6),
  // Stop lines before the crosswalks (main street, then the cross streets).
  at('stop', 480, 662, 3, 15), at('stop', 433, 683, 3, 15), at('stop', 940, 662, 3, 15), at('stop', 893, 683, 3, 15),
  at('stop', 294, 512, 14, 3), at('stop', 314, 548, 14, 3), at('stop', 794, 512, 14, 3), at('stop', 814, 548, 14, 3),
  // Arrows: straight on, one per lane direction.
  at('arrow', 296, 570, 8, 16, 'd'), at('arrow', 316, 490, 8, 16, 'u'), at('arrow', 796, 570, 8, 16, 'd'), at('arrow', 816, 490, 8, 16, 'u'),
  at('arrow', 720, 666, 16, 8, 'l'), at('arrow', 1160, 666, 16, 8, 'l'), at('arrow', 660, 687, 16, 8, 'r'), at('arrow', 120, 687, 16, 8, 'r'),
  // Pavement joints.
  ...JOINT_XS.map((x) => at('joint', x, JOINT_Y, 1, JOINT_H)),
  at('joint', 0, SEAM_Y, 1200, 1),
]

/** Corner points of an arrow polygon inside its box: shaft and head as (along, across) fractions. */
export const ARROW_SHAPE: [number, number][] = [[0, 0.35], [0.5, 0.35], [0.5, 0], [1, 0.5], [0.5, 1], [0.5, 0.65], [0, 0.65]]
/** SVG points of an arrow, pointing the way `dir` says. */
export function arrowPoints({ x, y, w, h }: Box, dir: Dir): string {
  return ARROW_SHAPE.map(([t, s]) => {
    const px = dir === 'r' ? t : dir === 'l' ? 1 - t : s
    const py = dir === 'd' ? t : dir === 'u' ? 1 - t : s
    return `${x + px * w},${y + py * h}`
  }).join(' ')
}

/** Hairline crack: a zigzag along the long side of its box, inset by half the stroke. */
export const CRACK_W = 0.8
export const CRACK_SHAPE: [number, number][] = [[0, 0.6], [0.3, 0.15], [0.5, 0.7], [0.75, 0.3], [1, 0.5]]
export function crackPath({ x, y, w, h }: Box): string {
  const i = CRACK_W / 2
  const vertical = h > w
  return CRACK_SHAPE.map(([t, s], n) => {
    const a = (vertical ? h : w) - 2 * i
    const c = (vertical ? w : h) - 2 * i
    const px = vertical ? x + i + s * c : x + i + t * a
    const py = vertical ? y + i + t * a : y + i + s * c
    return `${n ? 'L' : 'M'}${px} ${py}`
  }).join('')
}

/** Tyre marks: two lines along the long side of the box, inset by half the stroke. */
export const TYRE_W = 1.4
export function tyrePath({ x, y, w, h }: Box): string {
  const i = TYRE_W / 2
  return h > w ? `M${x + i} ${y}v${h}M${x + w - i} ${y}v${h}` : `M${x} ${y + i}h${w}M${x} ${y + h - i}h${w}`
}

/** Every box of the road texture, for overlap checks. */
export const roadTextureBoxes = (): { id: string; box: Box }[] => ROAD_ITEMS.map((p, i) => ({ id: `${p.kind}${i}`, box: p.box }))
