import { PALETTE } from '../town/palette'
import { ROOM_ITEMS, ROOM_STROKE, type RoomItem } from '../town/roomdetail'
import { C, L, P, R } from './townShapes'

const h = ROOM_STROKE / 2

function Shape({ it, n }: { it: RoomItem; n: number }) {
  const c = PALETTE.roomDetail
  const o = PALETTE.outline
  const { x, y, w, h: ht } = it.box
  switch (it.kind) {
    case 'rug':
      return (
        <g>
          {R(x + h, y + h, w - 1, ht - 1, c.rug[n % 3], 3, c.rugEdge, ROOM_STROKE)}
          {L(x + 5, y + ht / 2, x + w - 5, y + ht / 2, c.rugEdge, ROOM_STROKE)}
        </g>
      )
    case 'shelf':
      return (
        <g>
          {[0, 1, 2, 3].map((i) => R(x + 1 + i * 5, y + 1 + (i % 2), 4, 4 - (i % 2), c.books[(i + n) % 4], undefined, undefined, undefined, i))}
          {R(x, y + ht - 3, w, 3, c.shelf, undefined, o, ROOM_STROKE)}
        </g>
      )
    case 'frame':
      return (
        <g>
          {R(x + h, y + h, w - 1, ht - 1, c.picture, 1, c.frame, 2)}
          {P(`M${x + 3} ${y + ht - 3}L${x + w / 2} ${y + 4}L${x + w - 3} ${y + ht - 3}Z`, c.hill)}
        </g>
      )
    case 'sillPlant':
      return (
        <g>
          {R(x, y + ht - 3, w, 3, c.sill, undefined, o, ROOM_STROKE)}
          {R(x + 4, y + ht - 9, w - 8, 6, c.pot, 1, o, ROOM_STROKE)}
          {C(x + w / 2, y + 6, 5.5, c.leaf, o, ROOM_STROKE)}
          {L(x + w / 2, y + 11, x + w / 2, y + ht - 9, c.leaf, 1.5)}
        </g>
      )
    case 'whiteboard':
      return (
        <g>
          {R(x + h, y + h, w - 1, ht - 1, c.white, 2, o, ROOM_STROKE)}
          {P(`M${x + 5} ${y + ht / 2 - 1}h${w * 0.4}M${x + 5} ${y + ht / 2 + 3}h${w * 0.25}`, 'none', c.inkBlue, 1.2)}
          {L(x + w - 14, y + 4, x + w - 5, y + ht - 6, c.inkRed, 1.2)}
          {R(x + 4, y + ht - 3.5, w - 8, 2, c.shelf)}
        </g>
      )
    case 'mood':
      return (
        <g>
          {R(x + h, y + h, w - 1, ht - 1, c.cork, 2, o, ROOM_STROKE)}
          {[0, 1, 2].map((i) => (
            <g key={i}>
              {R(x + 4 + i * 15, y + 4 + (i % 2) * 4, 11, 11, c.paper[i], undefined, undefined, undefined)}
              {C(x + 9.5 + i * 15, y + 5.5 + (i % 2) * 4, 1.5, c.pin[i])}
            </g>
          ))}
        </g>
      )
    case 'case':
      return (
        <g>
          {R(x + h, y + h, w - 1, ht - 1, c.caseBody, 2, o, ROOM_STROKE)}
          {L(x + 2, y + ht * 0.4, x + w - 2, y + ht * 0.4, c.caseTrim, 1.5)}
          {R(x + w / 2 - 2, y + ht * 0.4 - 1.5, 4, 3, c.caseTrim)}
        </g>
      )
    case 'coffee':
      return (
        <g>
          {R(x + h, y + h, w - 1, ht - 1 - (ht > 16 ? 6 : 0), c.machine, 2, o, ROOM_STROKE)}
          {R(x + 3, y + 4, w - 6, 4, c.coffee)}
          {R(x + w / 2 - 3, y + ht - 8, 6, 6, c.cup, 1, o, ROOM_STROKE)}
        </g>
      )
    case 'cable':
      return P(w > ht ? `M${x + 1} ${y + ht / 2}Q${x + w * 0.25} ${y + ht} ${x + w * 0.5} ${y + ht / 2}T${x + w - 1} ${y + ht / 2}` : `M${x + w / 2} ${y + 1}Q${x + w} ${y + ht * 0.25} ${x + w / 2} ${y + ht * 0.5}T${x + w / 2} ${y + ht - 1}`, 'none', c.cable, 1.5)
  }
}

/** Rugs, shelves, frames and plants of the homes; whiteboards, cases, coffee corners and cables of the companies. Static decoration: no text, no state, no events. */
export function TownRoomDetail() {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {Object.entries(ROOM_ITEMS).map(([k, items], n) => (
        <g key={k}>{items.map((p, i) => <Shape key={i} it={p} n={n} />)}</g>
      ))}
    </g>
  )
}
