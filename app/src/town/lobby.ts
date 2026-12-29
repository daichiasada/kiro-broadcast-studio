// Reception and lobby details on the ground (1F) floor of the station (decoration only, no behaviour, no timers).
// Pure data in SVG units of the town view box: a welcome mat inside the entrance, a checker floor strip, a reception
// desk with an edge trim, a lobby plant, a framed picture and a wall clock that shows a fixed time. Each box is the
// full drawn extent, strokes included (shapes are drawn inset by half the stroke). They stand on free floor, clear
// of the Ops and Master control Kiro hit boxes, the visit points, the floor label card and plate, the master room
// props and the other enrichments (lobby.test.ts checks it).
import { bx, type Box } from './layout'

export const LOBBY_STROKE = 1
export const MAT: Box = bx(390, 632, 26, 10)
export const FLOOR_TILES: Box = bx(424, 636, 192, 8)
/** Side of one checker square. Squares alternate, starting dark. */
export const TILE = 8
export const RECEPTION: Box = bx(500, 616, 80, 18)
/** Height of the trim band along the top edge of the reception desk. */
export const TRIM_H = 4
export const LOBBY_PLANT: Box = bx(592, 610, 20, 26)
export const FRAME: Box = bx(452, 584, 36, 24)
export const LOBBY_CLOCK: Box = bx(552, 584, 14, 14)
/** Fixed hands of the lobby clock: degrees clockwise from 12 o'clock, fraction of the radius. */
export const LOBBY_HANDS = { hour: { angle: 90, len: 0.5 }, minute: { angle: 0, len: 0.75 } }

/** Every box of the lobby items, for overlap checks. */
export function lobbyBoxes(): { id: string; box: Box }[] {
  return [
    { id: 'mat', box: MAT }, { id: 'tiles', box: FLOOR_TILES }, { id: 'reception', box: RECEPTION },
    { id: 'plant', box: LOBBY_PLANT }, { id: 'frame', box: FRAME }, { id: 'clock', box: LOBBY_CLOCK },
  ]
}
