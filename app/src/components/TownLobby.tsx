import { FLOOR_TILES, FRAME, LOBBY_CLOCK, LOBBY_HANDS, LOBBY_PLANT, LOBBY_STROKE, MAT, RECEPTION, TILE, TRIM_H } from '../town/lobby'
import { PALETTE } from '../town/palette'
import { center, clockRadius, handEnd } from '../town/posters'
import { C, L, R } from './townShapes'

const h = LOBBY_STROKE / 2

/** Reception and lobby details of the station ground floor. Static decoration: no text, fixed clock hands, no state, no events. */
export function TownLobby() {
  const c = PALETTE.lobby
  const f = FLOOR_TILES
  const m = center(LOBBY_CLOCK)
  const hour = handEnd(LOBBY_CLOCK, LOBBY_HANDS.hour)
  const minute = handEnd(LOBBY_CLOCK, LOBBY_HANDS.minute)
  const { x: px, y: py, w: pw, h: ph } = LOBBY_PLANT
  return (
    <g aria-hidden="true" pointerEvents="none">
      {R(f.x, f.y, f.w, f.h, c.tileLight)}
      {Array.from({ length: f.w / TILE / 2 }, (_, i) => R(f.x + i * TILE * 2, f.y, TILE, f.h, c.tileDark, undefined, undefined, undefined, i))}
      {R(MAT.x + h, MAT.y + h, MAT.w - 1, MAT.h - 1, c.mat, 2, c.matEdge, LOBBY_STROKE)}
      {R(RECEPTION.x + h, RECEPTION.y + h, RECEPTION.w - 1, RECEPTION.h - 1, c.desk, 2, PALETTE.outline, LOBBY_STROKE)}
      {R(RECEPTION.x + 1, RECEPTION.y + 1, RECEPTION.w - 2, TRIM_H, c.trim)}
      {R(px + 4, py + 14, pw - 8, ph - 14, c.pot, 2, PALETTE.outline, LOBBY_STROKE)}
      {C(px + pw / 2, py + 8, 7.5, c.leaf, PALETTE.outline, LOBBY_STROKE)}
      {R(FRAME.x + 1, FRAME.y + 1, FRAME.w - 2, FRAME.h - 2, c.picture, undefined, c.frame, 2)}
      {L(FRAME.x + 6, FRAME.y + FRAME.h - 6, FRAME.x + 14, FRAME.y + 10, c.frame, 1)}
      {L(FRAME.x + 14, FRAME.y + 10, FRAME.x + 22, FRAME.y + FRAME.h - 6, c.frame, 1)}
      {C(m.x, m.y, clockRadius(LOBBY_CLOCK) - 1, PALETTE.posters.clockFace, PALETTE.posters.clockRim, 2)}
      {L(m.x, m.y, hour.x, hour.y, PALETTE.posters.hand, 1.5, 'round')}
      {L(m.x, m.y, minute.x, minute.y, PALETTE.posters.hand, 1, 'round')}
    </g>
  )
}
