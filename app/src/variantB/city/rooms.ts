import type { RoomId } from '../../catalog'
import type { TownBuildingId } from '../../town/layout'
import type { MatId, RoomTheme, ZoneId } from '../kiro'
import { TILE_H, TILE_W, type Pt } from './grid'

/**
 * Rooms of the B cutaway (R11, R12). Pure data in tile units, drawn by room.tsx and CityCutaway.tsx. Nothing here reads
 * variant A. A room is an isometric box in the projection of the map: the floor is `w` tiles along +gx and `d` tiles
 * along +gy, the two back walls stand on the lines gy = 0 (back wall, runs along gx) and gx = 0 (left wall, runs along gy),
 * and the near sides are open so the room is cut away. The cloud has no room box: its Kiro stands on the cloud deck.
 */
export type RoomKey = Exclude<RoomId, 'cloud'>
export type CutawayId = TownBuildingId | 'home1' | 'home2' | 'home3'

export type PieceKind = 'desk' | 'monitor' | 'shelf' | 'sofa' | 'tv' | 'plant' | 'lamp' | 'rug' | 'counter' | 'cabinet' | 'tripod' | 'clapper' | 'machine'
/** One piece of furniture on the floor: a footprint in tiles, a height above `z`, and a material. */
export interface Piece {
  kind: PieceKind
  gx: number
  gy: number
  gw: number
  gd: number
  /** Height of the body in map units; each kind has a default. */
  h?: number
  z?: number
  mat?: MatId
  /** A shelf holds the waiting CM tapes (`cm`), program reels (`program`) or only decoration (`plain`). */
  holds?: 'cm' | 'program' | 'reels' | 'plain'
  /** Number of slots of a shelf. */
  slots?: number
}

export type WallKind = 'window' | 'door' | 'board' | 'screens' | 'lamp'
/** A flat item on a wall: `u0` to `u1` along the wall (tiles), `z0` to `z1` above the floor (map units). */
export interface WallItem { kind: WallKind; wall: 'back' | 'left'; u0: number; u1: number; z0: number; z1: number }

export interface RoomDef {
  id: RoomKey
  /** Floor size in tiles along +gx and +gy, and the wall height in map units. */
  w: number
  d: number
  h: number
  theme: RoomTheme
  /** The room name and its layer, as in A (catalog.ts is the source of the words). */
  pieces: Piece[]
  wall: WallItem[]
  /** Where Kiros stand: floor points in tiles, the first spot is the main one. Every spot is clear of every piece. */
  spots: [number, number][]
  /** Where the door lets deliveries in: a floor point in front of the door. */
  doorSpot: [number, number]
}

/** Kiros in a cutaway are drawn at this scale (R12.2: A uses 0.6). */
export const ROOM_KIRO_SCALE = 0.58
/** Thickness of the floor slab under a room, in map units. */
export const SLAB_T = 10

const win = (wall: 'back' | 'left', u0: number, u1: number, z0 = 34, z1 = 68): WallItem => ({ kind: 'window', wall, u0, u1, z0, z1 })
const door = (wall: 'back' | 'left', u0: number, u1: number, z1 = 68): WallItem => ({ kind: 'door', wall, u0, u1, z0: 0, z1 })
const board = (wall: 'back' | 'left', u0: number, u1: number, z0 = 34, z1 = 66): WallItem => ({ kind: 'board', wall, u0, u1, z0, z1 })
const p = (kind: PieceKind, gx: number, gy: number, gw: number, gd: number, o: Partial<Piece> = {}): Piece => ({ kind, gx, gy, gw, gd, ...o })
const monitorsOn = (gx: number, gy: number, z: number, n: number): Piece[] => Array.from({ length: n }, (_, i) => p('monitor', gx + i * 0.7, gy, 0.6, 0.3, { z }))

const programming: RoomDef = {
  id: 'programming', w: 6, d: 3, h: 80, theme: 'broadcast',
  pieces: [
    p('shelf', 0.2, 0, 2.1, 0.5, { h: 54, mat: 'slate', holds: 'cm', slots: 5 }),
    p('shelf', 3.5, 0, 2.4, 0.5, { h: 54, mat: 'slate', holds: 'program', slots: 6 }),
    p('desk', 4.3, 1.6, 1.5, 0.8, { mat: 'pale' }),
    ...monitorsOn(4.5, 1.7, 22, 2),
  ],
  wall: [door('back', 2.45, 3.3, 64), win('left', 0.4, 1.4, 32, 64), board('left', 1.7, 2.6, 30, 62)],
  spots: [[1.6, 1.9], [2.8, 1.5], [3.2, 2.4], [1.0, 2.5], [2.3, 2.5], [4.0, 0.9]],
  doorSpot: [2.9, 0.7],
}

const gateway: RoomDef = {
  id: 'gateway', w: 6, d: 3, h: 80, theme: 'cloud',
  pieces: [
    p('rug', 3.6, 1.2, 1.9, 1.5),
    p('counter', 0.2, 0.2, 0.7, 1.5, { mat: 'pale' }),
    p('machine', 0.3, 0.4, 0.4, 0.4, { z: 28, mat: 'slate' }),
    p('sofa', 3.6, 0.1, 1.9, 0.8, { mat: 'violet' }),
    p('desk', 4.1, 1.5, 0.9, 0.6, { h: 12, mat: 'pale' }),
    p('plant', 5.3, 2.3, 0.4, 0.4),
  ],
  wall: [win('back', 0.9, 2.0, 38, 70), door('back', 2.3, 3.2, 64), win('back', 3.6, 5.5, 44, 72), board('left', 0.5, 1.4, 30, 62), door('left', 1.8, 2.7, 64)],
  spots: [[1.9, 1.9], [2.8, 1.4], [3.0, 2.4], [1.3, 2.5], [4.4, 2.5], [2.4, 0.8]],
  doorSpot: [2.7, 0.7],
}

const infra: RoomDef = {
  id: 'infra', w: 6, d: 3, h: 80, theme: 'production',
  pieces: [
    p('cabinet', 0.1, 1.5, 0.7, 0.5, { h: 62, mat: 'slate' }),
    p('cabinet', 0.1, 2.1, 0.7, 0.5, { h: 62, mat: 'slate' }),
    p('desk', 1.6, 0.9, 3.2, 0.7, { mat: 'blue' }),
    ...monitorsOn(2.0, 1.0, 22, 2),
    ...monitorsOn(3.7, 1.0, 22, 2),
    p('plant', 5.4, 2.3, 0.4, 0.4),
  ],
  wall: [{ kind: 'screens', wall: 'back', u0: 0.4, u1: 4.4, z0: 36, z1: 74 }, { kind: 'lamp', wall: 'back', u0: 4.7, u1: 5.8, z0: 48, z1: 70 }, door('left', 0.4, 1.3, 64)],
  spots: [[2.0, 2.2], [3.4, 2.3], [4.7, 2.3], [2.8, 2.8], [4.2, 2.8], [1.3, 2.8]],
  doorSpot: [0.9, 0.8],
}

const agency: RoomDef = {
  id: 'agency', w: 6, d: 4, h: 100, theme: 'agency',
  pieces: [
    p('desk', 0.4, 1.9, 1.2, 0.8, { h: 26, mat: 'pale' }),
    p('lamp', 0.5, 1.95, 0.2, 0.2, { z: 26, h: 20 }),
    p('shelf', 2.4, 0, 1.5, 0.5, { h: 50, mat: 'slate', holds: 'plain', slots: 4 }),
    p('cabinet', 5.1, 0.2, 0.7, 1.0, { h: 40, mat: 'slate' }),
    p('desk', 4.0, 2.4, 1.6, 0.8, { mat: 'pale' }),
    ...monitorsOn(4.2, 2.5, 22, 2),
    p('tripod', 0.9, 3.3, 0.5, 0.5),
  ],
  wall: [board('back', 0.4, 1.8, 46, 92), win('back', 2.1, 3.9, 50, 92), board('back', 4.2, 5.7, 46, 92), door('left', 0.6, 1.5, 76), win('left', 2.1, 3.4, 46, 84)],
  spots: [[2.4, 2.3], [2.6, 3.1], [3.2, 1.4], [2.3, 1.2], [3.4, 3.2], [1.6, 1.0]],
  doorSpot: [0.8, 1.1],
}

const production: RoomDef = {
  id: 'production', w: 6, d: 4, h: 100, theme: 'production',
  pieces: [
    p('shelf', 0.3, 0, 1.7, 0.5, { h: 56, mat: 'slate', holds: 'plain', slots: 4 }),
    p('shelf', 2.3, 0, 1.7, 0.5, { h: 56, mat: 'slate', holds: 'reels', slots: 4 }),
    p('desk', 1.3, 2.1, 2.3, 0.8, { mat: 'blue' }),
    ...monitorsOn(1.6, 2.2, 22, 2),
    p('tripod', 4.6, 2.6, 0.5, 0.5),
    p('clapper', 4.8, 1.2, 0.6, 0.4, { z: 0 }),
  ],
  wall: [win('back', 4.4, 5.7, 48, 90), door('left', 0.6, 1.5, 76), board('left', 2.0, 3.3, 46, 88)],
  spots: [[2.4, 3.3], [1.2, 3.3], [3.8, 3.3], [3.9, 1.5], [2.6, 1.3], [1.0, 1.4]],
  doorSpot: [0.8, 1.1],
}

const home = (id: 'home1' | 'home2' | 'home3'): RoomDef => ({
  id, w: 5, d: 4, h: 96, theme: 'residential',
  pieces: [
    p('rug', 1.2, 1.5, 2.6, 1.8),
    p('sofa', 1.4, 0.1, 2.0, 0.9, { mat: 'pink' }),
    p('tv', 0.1, 1.4, 0.5, 1.4),
    p('lamp', 0.5, 0.4, 0.25, 0.25, { h: 56 }),
    p('plant', 4.3, 3.4, 0.4, 0.4),
  ],
  wall: [win('back', 1.5, 3.5, 44, 86), board('back', 0.35, 1.2, 44, 70), door('back', 3.8, 4.7, 72), win('left', 0.6, 1.2, 44, 80)],
  spots: [[2.6, 2.4], [3.6, 2.2], [1.9, 3.2], [3.2, 3.2], [3.9, 1.6], [2.4, 1.5]],
  doorSpot: [4.2, 0.8],
})

export const ROOM_DEFS: Record<RoomKey, RoomDef> = {
  programming, gateway, infra, agency, production, home1: home('home1'), home2: home('home2'), home3: home('home3'),
}

/** The rooms of each cutaway, top floor first. */
export const CUTAWAY_ROOMS: Record<CutawayId, RoomKey[]> = {
  station: ['programming', 'gateway', 'infra'],
  agency: ['agency'],
  production: ['production'],
  home1: ['home1'],
  home2: ['home2'],
  home3: ['home3'],
}
/** Floor numbers of the station, shown in front of the room name. */
export const FLOOR_NO: Partial<Record<RoomKey, string>> = { programming: '3F', gateway: '2F', infra: '1F' }
/** The zone whose hues frame each cutaway (the building shell and its name band). */
export const CUTAWAY_ZONE: Record<CutawayId, ZoneId> = { station: 'broadcast', agency: 'agency', production: 'production', home1: 'residential', home2: 'residential', home3: 'residential' }

/** The point of a floor position (tiles) relative to the back corner of its room, in map units. */
export const roomPoint = (gx: number, gy: number, z = 0): Pt => ({ x: ((gx - gy) * TILE_W) / 2, y: ((gx + gy) * TILE_H) / 2 - z })

/** Horizontal and vertical extent of the room silhouette around its back corner (walls, floor, slab). */
export const roomExtent = (r: RoomDef) => ({ left: (r.d * TILE_W) / 2, right: (r.w * TILE_W) / 2, up: r.h, down: ((r.w + r.d) * TILE_H) / 2 + SLAB_T })

/** Height of the label strip under a room (two lines of text) and the gap above the next room. */
export const STRIP_H = 36
const ROOF_H = 40
const PAD = 20

export interface PlanRoom { def: RoomDef; /** The back corner of the room in the plan, in map units. */ ox: number; oy: number; /** Top of the label strip. */ strip: number }
export interface Plan { w: number; h: number; rooms: PlanRoom[]; /** Left and right edge of the building shell. */ shell: { x: number; w: number } }

/** Plan of a cutaway: the rooms stacked from the top floor down, each over its label strip, under a roof band. Pure arithmetic. */
export function cutawayPlan(id: CutawayId): Plan {
  const defs = CUTAWAY_ROOMS[id].map((k) => ROOM_DEFS[k])
  const wide = Math.max(...defs.map((r) => roomExtent(r).left + roomExtent(r).right))
  const w = Math.max(wide + 2 * PAD + 40, 330)
  let y = ROOF_H + 8
  const rooms = defs.map((def): PlanRoom => {
    const e = roomExtent(def)
    const top = y
    y += e.up + e.down
    const strip = y + 4
    y = strip + STRIP_H
    return { def, ox: (w - (e.left + e.right)) / 2 + e.left, oy: top + e.up, strip }
  })
  return { w, h: y + 10, rooms, shell: { x: 4, w: w - 8 } }
}

/** Where the nth Kiro of a room stands, as a floor point in tiles: the spots in order, then the same spots shifted so visitors never share one. */
export function roomSpot(def: RoomDef, n: number): [number, number] {
  const s = def.spots[n % def.spots.length]
  const round = Math.floor(n / def.spots.length)
  if (!round) return s
  const dx = round % 2 ? 0.35 : -0.35
  return [Math.min(def.w - 0.5, Math.max(0.5, s[0] + dx)), Math.min(def.d - 0.4, Math.max(0.5, s[1] + 0.25))]
}

/** The room of a cutaway where a Kiro in room `r` is shown, or null when it is in another building. */
export const cutawayOf = (r: RoomId): CutawayId | null => (r === 'cloud' ? null : (Object.keys(CUTAWAY_ROOMS) as CutawayId[]).find((c) => CUTAWAY_ROOMS[c].includes(r)) ?? null)
