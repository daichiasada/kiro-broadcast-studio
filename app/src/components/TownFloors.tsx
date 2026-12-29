import { FLOOR_ITEMS, FLOOR_STROKE, type FloorItem } from '../town/floors'
import { PALETTE } from '../town/palette'
import { G, L, P, R } from './townShapes'

const h = FLOOR_STROKE / 2

function ItemShape({ it }: { it: FloorItem }) {
  const c = PALETTE.floors
  const o = PALETTE.outline
  const { x, y, w, h: ht } = it.box
  switch (it.kind) {
    case 'cooler':
      return (
        <g>
          {R(x + 3, y + h, w - 6, 14, c.cooler, 5, o, FLOOR_STROKE)}
          {R(x + h, y + 16, w - 1, ht - 16.5, c.coolerBody, 2, o, FLOOR_STROKE)}
          {R(x + 5, y + 22, 3, 3, o)}
        </g>
      )
    case 'bin':
      return (
        <g>
          {R(x + h, y + h, w - 1, ht - 1, c.bin, 2, o, FLOOR_STROKE)}
          {L(x + h, y + 5, x + w - h, y + 5, o, FLOOR_STROKE)}
        </g>
      )
    case 'lamp':
      return (
        <g>
          {L(x + w / 2, y + 12, x + w / 2, y + ht - 3, o, 2)}
          {G(`${x + 3},${y + 1} ${x + w - 3},${y + 1} ${x + w - 1},${y + 12} ${x + 1},${y + 12}`, c.lampShade, o, FLOOR_STROKE)}
          {R(x + 2, y + ht - 3, w - 4, 3, o)}
        </g>
      )
    case 'mat':
      return (
        <g>
          {R(x + h, y + h, w - 1, ht - 1, c.mat, 2, c.matEdge, FLOOR_STROKE)}
          {L(x + 5, y + ht / 2, x + w - 5, y + ht / 2, c.matEdge, FLOOR_STROKE)}
        </g>
      )
    case 'pinboard':
      return (
        <g>
          {R(x + h, y + h, w - 1, ht - 1, c.board, 2, o, FLOOR_STROKE)}
          {R(x + 5, y + 4, 12, Math.min(10, ht - 8), c.note)}
          {R(x + 21, y + 4, 12, Math.min(10, ht - 8), c.noteAlt)}
        </g>
      )
    case 'strip':
      return R(x + h, y + h, w - 1, ht - 1, c.strip, 2, o, FLOOR_STROKE)
    case 'cable':
      return P(`M${x + 1} ${y + ht / 2} Q${x + w * 0.25} ${y + ht - 1} ${x + w * 0.5} ${y + ht / 2} T${x + w - 1} ${y + ht / 2}`, 'none', c.cable, 2)
    case 'art':
      return (
        <g>
          {R(x + h, y + h, w - 1, ht - 1, c.artBg, 2, o, FLOOR_STROKE)}
          {G(`${x + 3},${y + ht - 3} ${x + w / 2 - 1},${y + 6} ${x + w - 3},${y + ht - 3}`, c.artHill)}
        </g>
      )
  }
}

/** Per-floor details of the cutaway views (agency, production company, station 2F and 3F). Static decoration: no text, no state, no events. */
export function TownFloors() {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {Object.values(FLOOR_ITEMS).flatMap((items) => items.map((it, i) => <ItemShape key={`${it.box.x},${it.box.y},${i}`} it={it} />))}
    </g>
  )
}
