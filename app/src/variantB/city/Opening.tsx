import type { RoomId } from '../../catalog'
import { ROOM } from '../kiro'
import { frontPlate, pts } from './draw'
import { APERTURES, iso } from './grid'
import { ROOM_DEFS } from './rooms'

/** Height of the floor strip of an opening, in map units. The Kiros stand on it (grid.ts standPoint lifts them by about 8). */
const FLOOR_STRIP = 14

/**
 * The room behind a cut in the front wall of a building (R12): a lit back wall, the floor with its edge line, a shadow under
 * the lintel and a shadow on the left jamb. The Kiros are drawn later, on top, standing on the floor strip.
 */
export function Opening({ room }: { room: RoomId }) {
  const a = APERTURES[room]
  const t = ROOM.theme[room === 'cloud' ? 'cloud' : ROOM_DEFS[room].theme]
  const plate = (gx0: number, gx1: number, z0: number, z1: number) => pts(frontPlate(gx0, gx1, a.gy, z0, z1))
  const edge0 = iso(a.gx0, a.gy, a.z0 + FLOOR_STRIP)
  const edge1 = iso(a.gx1, a.gy, a.z0 + FLOOR_STRIP)
  return (
    <g data-room-opening={room} aria-hidden="true">
      <polygon points={plate(a.gx0, a.gx1, a.z0, a.z1)} fill={t.back} stroke={t.trim} strokeWidth={1.5} strokeLinejoin="round" />
      <polygon points={plate(a.gx0, a.gx1, a.z0, a.z0 + FLOOR_STRIP)} fill={t.floor} />
      <line x1={edge0.x} y1={edge0.y} x2={edge1.x} y2={edge1.y} stroke={t.floorAlt} strokeWidth={2} />
      <polygon points={plate(a.gx0, a.gx1, a.z1 - 6, a.z1)} fill={ROOM.ink} opacity={0.5} />
      <polygon points={plate(a.gx0, a.gx0 + 0.1, a.z0, a.z1)} fill={ROOM.ink} opacity={0.35} />
    </g>
  )
}
