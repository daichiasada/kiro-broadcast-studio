// Signage and antenna details around the Kiro World Station (decoration only, no behaviour, no timers).
// Pure data in SVG units of the town view box. Band items sit in the station roof band (y 230 to 260) between the
// round lights and the sign text, two pole items stand beside the roof corners. signage.test.ts checks that nothing
// touches a Kiro, the tower, the On air sign, the glass floors or another decoration.
import type { Box } from './layout'

export type SignageKind = 'lamp' | 'grille' | 'horn' | 'dishPole' | 'mast'
export interface SignageItem { kind: SignageKind; box: Box }

/** Row of three warm lights left of the name text, a vent grille and a loudspeaker horn right of it. */
export const BAND_ITEMS: SignageItem[] = [
  { kind: 'lamp', box: { x: 408, y: 241, w: 10, h: 10 } },
  { kind: 'lamp', box: { x: 424, y: 241, w: 10, h: 10 } },
  { kind: 'lamp', box: { x: 440, y: 241, w: 10, h: 10 } },
  { kind: 'grille', box: { x: 672, y: 240, w: 24, h: 12 } },
  { kind: 'horn', box: { x: 704, y: 240, w: 14, h: 12 } },
]

/** A pole with a small dish left of the station roof, and a mast with a beacon right of the On air sign. */
export const POLE_ITEMS: SignageItem[] = [
  { kind: 'dishPole', box: { x: 332, y: 204, w: 16, h: 26 } },
  { kind: 'mast', box: { x: 820, y: 200, w: 14, h: 28 } },
]

/** Every box of the signage, for overlap checks. */
export function signageBoxes(): { id: string; box: Box }[] {
  return [...BAND_ITEMS, ...POLE_ITEMS].map((s, i) => ({ id: `${s.kind}${i}`, box: s.box }))
}
