// Street trees of the town (decoration only, no behaviour, no timers). Pure data in SVG units of the town view box.
// Two small trees stand on the grass strip at the left edge of the view, one beside each company building, clear of
// the buildings, the streets, the lamps, the facades and the other decoration (street.test.ts checks it).
import type { Box } from './layout'

/** Street trees on the left edge of the view, beside the two company buildings. */
export const TREE_W = 24
export const TREE_H = 34
export const STREET_TREES: Box[] = [300, 520].map((y) => ({ x: 3, y, w: TREE_W, h: TREE_H }))

/** Every box of the street details, for overlap checks. */
export function streetBoxes(): { id: string; box: Box }[] {
  return STREET_TREES.map((b, i) => ({ id: `tree${i}`, box: b }))
}
