// Street-level extras (decoration only, no behaviour, no timers): a fire hydrant, a mailbox, a row of bollards, a trail
// of paw prints, manhole covers, puddles and tactile kerb ramps. Pure data in SVG units of the town view box. Each box is
// the drawn extent including stroke widths: the component draws every shape inside it, inset by half the stroke.
// Hydrant, mailbox, bollards and paw prints stand on free grass. Manholes and puddles lie on the main street away from
// the crosswalks, the lamps and the cross streets. The ramps sit on the grass at the end of each lower crosswalk.
// streetside.test.ts checks all of it against the buildings, the Kiro hit boxes and every other decoration.
import type { Box } from './layout'

export type StreetsideKind = 'hydrant' | 'mailbox' | 'bollard' | 'paw' | 'manhole' | 'puddle' | 'ramp'
export interface StreetsideItem { kind: StreetsideKind; box: Box }

export const STREETSIDE_STROKE = 1

const at = (kind: StreetsideKind, x: number, y: number, w: number, h: number): StreetsideItem => ({ kind, box: { x, y, w, h } })

export const STREETSIDE_ITEMS: StreetsideItem[] = [
  at('hydrant', 1040, 454, 10, 14),
  at('mailbox', 1172, 342, 14, 18),
  ...[864, 876, 888].map((x) => at('bollard', x, 478, 6, 10)),
  ...[[1036, 266], [1050, 272], [1064, 266], [1078, 272]].map(([x, y]) => at('paw', x, y, 8, 8)),
  ...[190, 620, 1060].map((cx) => at('manhole', cx - 8, 675, 16, 10)),
  at('puddle', 545, 686, 30, 8),
  at('puddle', 1135, 676, 30, 8),
  at('ramp', 444, 651, 28, 5),
  at('ramp', 904, 651, 28, 5),
]

/** Every box of the street-level extras, for overlap checks. */
export const streetsideBoxes = (): { id: string; box: Box }[] => STREETSIDE_ITEMS.map((p, i) => ({ id: `${p.kind}${i}`, box: p.box }))
