import { LIBRARY_ITEMS, LIBRARY_STROKE, type LibraryItem } from '../town/library'
import { PALETTE } from '../town/palette'
import { L, R } from './townShapes'

const h = LIBRARY_STROKE / 2

function part({ kind, rows, box: { x, y, w, h: ht } }: LibraryItem, c: typeof PALETTE.library) {
  const o = PALETTE.outline
  const rh = (ht - 1) / rows
  const row = (r: number) => y + h + r * rh
  if (kind === 'shelf') {
    return [
      R(x + h, y + h, w - 1, ht - 1, c.wood, 2, o, LIBRARY_STROKE, 'f'),
      ...Array.from({ length: rows }, (_, r) => Array.from({ length: Math.floor((w - 4) / 5) }, (_, i) => {
        const sh = rh - 4 - ((i * 3 + r) % 3)
        return R(x + 2 + i * 5, row(r) + rh - 2 - sh, 4, sh, c.spines[(i + r * 2) % c.spines.length], undefined, undefined, undefined, `${r}-${i}`)
      })),
    ]
  }
  if (kind === 'board') {
    return [
      R(x + h, y + h, w - 1, ht - 1, c.board, 2, o, LIBRARY_STROKE, 'f'),
      ...Array.from({ length: rows }, (_, r) => R(x + 3, row(r) + 3, w - 6 - (r % 2) * 4, rh - 5, c.spines[(r * 2 + 1) % c.spines.length], undefined, undefined, undefined, r)),
    ]
  }
  return [
    R(x + h, y + h, w - 1, ht - 1, c.frame, 2, o, LIBRARY_STROKE, 'f'),
    ...Array.from({ length: rows * 3 }, (_, i) => R(x + 3 + (i % 3) * ((w - 4) / 3), row(Math.floor(i / 3)) + 2, (w - 4) / 3 - 2, rh - 3, c.glow[i % c.glow.length], undefined, undefined, undefined, i)),
    L(x + 3, y + ht - 1.5, x + w - 3, y + ht - 1.5, c.led, 1, undefined, 'l'),
  ]
}

/** CM tape and program case shelves, rundown boards and the master control monitor wall. Static decoration: no text, no state, no events. */
export function TownLibrary() {
  const c = PALETTE.library
  return (
    <g aria-hidden="true" pointerEvents="none">
      {Object.values(LIBRARY_ITEMS).flat().map((p, i) => <g key={i}>{part(p, c)}</g>)}
    </g>
  )
}
