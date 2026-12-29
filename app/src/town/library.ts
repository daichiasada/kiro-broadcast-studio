// Tape and program libraries of the station cutaway (decoration only, no behaviour, no timers). Pure data in SVG units
// of the town view box. A shelf holds a row of colourful spines (CM tapes and program cases), a board is a rundown or
// schedule board and a wall is the monitor wall of the master control room (1F). Each box is the full drawn extent,
// strokes included (shapes are drawn inset by half the stroke). They stand in free floor space of their own floor,
// clear of the Kiro hit boxes, the visit points, the delivery shelves, the label cards, the plates and every other
// decoration (library.test.ts checks it).
import type { Box } from './layout'

export const LIBRARY_STROKE = 1

export type LibraryKind = 'shelf' | 'board' | 'wall'
export interface LibraryItem { kind: LibraryKind; box: Box; /** Rows of a shelf, rows of a board, screens per row of a wall. */ rows: number }
export type LibraryFloor = 'programming' | 'gateway' | 'infra'

const it = (kind: LibraryKind, rows: number, x: number, y: number, w: number, h: number): LibraryItem => ({ kind, rows, box: { x, y, w, h } })

export const LIBRARY_ITEMS: Record<LibraryFloor, LibraryItem[]> = {
  programming: [it('shelf', 2, 664, 322, 70, 30), it('board', 3, 364, 310, 30, 34)],
  gateway: [it('shelf', 1, 380, 438, 150, 16), it('shelf', 3, 508, 462, 66, 44)],
  infra: [it('wall', 2, 632, 572, 46, 36), it('board', 3, 570, 578, 18, 22)],
}

/** Every box of the library items, for overlap checks. */
export const libraryBoxes = (): { id: string; box: Box }[] =>
  (Object.keys(LIBRARY_ITEMS) as LibraryFloor[]).flatMap((f) => LIBRARY_ITEMS[f].map((p, i) => ({ id: `${f}-${p.kind}${i}`, box: p.box })))
