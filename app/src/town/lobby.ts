// The gateway lobby on the 2F station floor (decoration only, no behaviour, no timers): a reception counter and the
// gateway door with its sign. Pure data in SVG units of the town view box. The counter and the door stand on the floor
// band, the sign hangs on the wall above the door. Each box is the full drawn extent, strokes included. They stand on free
// floor, clear of the Kiro hit boxes, the visit points, the floor label card and plate, the break corner and the other
// decorations (lobby.test.ts checks it).
import { bx, type Box } from './layout'

export const RECEPTION: Box = bx(466, 488, 100, 22)
/** Height of the lighter top edge of the counter. */
export const COUNTER_TOP = 6
export const GATEWAY_DOOR: Box = bx(628, 468, 26, 44)
export const DOOR_SIGN: Box = bx(628, 456, 26, 12)
/** A wall clock on the 3F wall, right of the floor plate and above the program shelf. TownStation draws it. */
export const WALL_CLOCK: Box = bx(704, 306, 36, 36)

/** Every box of the lobby items, for overlap checks. */
export function lobbyBoxes(): { id: string; box: Box }[] {
  return [{ id: 'reception', box: RECEPTION }, { id: 'door', box: GATEWAY_DOOR }, { id: 'door-sign', box: DOOR_SIGN }]
}

/** The box of the 3F wall clock, for overlap checks. */
export const wallClockBoxes = (): { id: string; box: Box }[] => [{ id: 'wall-clock', box: WALL_CLOCK }]
