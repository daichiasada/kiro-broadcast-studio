import { PALETTE } from '../town/palette'
import { ROOM_ITEMS, ROOM_STROKE, type RoomItem } from '../town/roomdetail'
import { P, R } from './townShapes'

const h = ROOM_STROKE / 2

function Shape({ it, n }: { it: RoomItem; n: number }) {
  const c = PALETTE.roomDetail
  const o = PALETTE.outline
  const { x, y, w, h: ht } = it.box
  switch (it.kind) {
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
  }
}

/** A shelf and a picture frame in each home. Static decoration: no text, no state, no events. */
export function TownRoomDetail() {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {Object.entries(ROOM_ITEMS).map(([k, items], n) => (
        <g key={k}>{items.map((p, i) => <Shape key={i} it={p} n={n} />)}</g>
      ))}
    </g>
  )
}
