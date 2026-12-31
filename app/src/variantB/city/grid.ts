import type { RoomId } from '../../catalog'
import type { ZoneId } from '../kiro'

/**
 * Layout of the B city (R9.1): an isometric grid of 16 x 12 tiles. Everything here is pure data in tile units, plus
 * `iso` to project a tile point to the map. It does not read variant A's layout.ts, so A's constants stay untouched.
 * Kiros, TVs, service tiles and delivery runners are placed from these tables by CityBuildings and CityActors.
 *
 * Tile axes: +gx runs down and to the right, +gy runs down and to the left. The faces a viewer sees are the +gx face
 * (right) and the +gy face (left), so doors sit on those faces.
 */
export const COLS = 16
export const ROWS = 12
export const TILE_W = 64
export const TILE_H = 32

export interface Pt { x: number; y: number }
/** A rectangle in tile units. */
export interface Rect { gx: number; gy: number; gw: number; gh: number }
export interface MapBox { x: number; y: number; w: number; h: number }

export const ORIGIN: Pt = { x: (ROWS * TILE_W) / 2 + 40, y: 205 }
/** Thickness of the land slab under the city, in map units. */
export const SLAB = 18

/** A tile point (optionally lifted by `z` map units) to a map point. */
export const iso = (gx: number, gy: number, z = 0): Pt => ({
  x: ORIGIN.x + ((gx - gy) * TILE_W) / 2,
  y: ORIGIN.y + ((gx + gy) * TILE_H) / 2 - z,
})
/** The four corners of a rect, back, right, front, left, at height z. */
export const corners = (r: Rect, z = 0): Pt[] => [iso(r.gx, r.gy, z), iso(r.gx + r.gw, r.gy, z), iso(r.gx + r.gw, r.gy + r.gh, z), iso(r.gx, r.gy + r.gh, z)]
export const centre = (r: Rect): { gx: number; gy: number } => ({ gx: r.gx + r.gw / 2, gy: r.gy + r.gh / 2 })
export const overlaps = (a: Rect, b: Rect) => a.gx < b.gx + b.gw && b.gx < a.gx + a.gw && a.gy < b.gy + b.gh && b.gy < a.gy + a.gh
const rect = (gx: number, gy: number, gw: number, gh: number): Rect => ({ gx, gy, gw, gh })

/** The land margin around the grid, in tiles. */
export const MARGIN = 0.5
/** The map box: the land slab, the tallest tower with its mast, and the legend corner. */
export const CITY_VIEW: MapBox = { x: 0, y: 0, w: ORIGIN.x + ((COLS + MARGIN) * TILE_W) / 2 + (MARGIN * TILE_W) / 2 + 8, h: iso(COLS + MARGIN, ROWS + MARGIN).y + SLAB + 18 }
/** Smallest map width in CSS px, so that map text is at least `MIN_TEXT_PX` (R16.22 as for A). */
export const MIN_CITY_PX = 800

// Roads: two vertical and two horizontal one-tile lanes between nine blocks.
export const ROAD_COLS = [4, 9] as const
export const ROAD_ROWS = [3, 8] as const
export const isRoad = (gx: number, gy: number) => (ROAD_COLS as readonly number[]).includes(gx) || (ROAD_ROWS as readonly number[]).includes(gy)
export const ROADS: Rect[] = [
  ...ROAD_COLS.map((c) => rect(c, 0, 1, ROWS)),
  ...ROAD_ROWS.map((r) => rect(0, r, COLS, 1)),
]
export const INTERSECTIONS: Rect[] = ROAD_COLS.flatMap((c) => ROAD_ROWS.map((r) => rect(c, r, 1, 1)))

/** Dashed centre lines run between the intersections, in tile points. */
export interface Lane { from: [number, number]; to: [number, number] }
export const LANES: Lane[] = (() => {
  const spans = (cuts: readonly number[], len: number) => {
    const out: [number, number][] = []
    let a = 0
    for (const c of cuts) { out.push([a, c]); a = c + 1 }
    out.push([a, len])
    return out
  }
  return [
    ...ROAD_COLS.flatMap((c) => spans(ROAD_ROWS, ROWS).map(([a, b]): Lane => ({ from: [c + 0.5, a], to: [c + 0.5, b] }))),
    ...ROAD_ROWS.flatMap((r) => spans(ROAD_COLS, COLS).map(([a, b]): Lane => ({ from: [a, r + 0.5], to: [b, r + 0.5] }))),
  ]
})()

export type DistrictId = 'broadcast' | 'agency' | 'production' | 'residential' | 'cloud' | 'park' | 'downtown-n' | 'downtown-w' | 'downtown-s'
export interface District {
  id: DistrictId
  zone: ZoneId
  /** The name drawn on the map and in the legend. */
  name: string
  rect: Rect
  /** Where the label sits, as a tile point and a height in map units (labels float above roofs); null for districts without a label. */
  label: [number, number, number] | null
}

export const DISTRICTS: District[] = [
  { id: 'agency', zone: 'agency', name: 'Creative district', rect: rect(0, 0, 4, 3), label: [0.3, 1.4, 100] },
  { id: 'broadcast', zone: 'broadcast', name: 'Broadcast district', rect: rect(5, 0, 4, 3), label: [5.3, 4.25, 0] },
  { id: 'cloud', zone: 'cloud', name: 'Cloud services', rect: rect(10, 0, 6, 3), label: [11.4, 2.85, 0] },
  { id: 'production', zone: 'production', name: 'Production lot', rect: rect(0, 4, 4, 4), label: [1.5, 6, 84] },
  { id: 'downtown-n', zone: 'downtown', name: 'Downtown', rect: rect(5, 4, 4, 4), label: [7, 6.1, 0] },
  { id: 'park', zone: 'park', name: 'Park', rect: rect(10, 4, 6, 4), label: [13, 6.25, 0] },
  { id: 'downtown-w', zone: 'downtown', name: 'Downtown', rect: rect(0, 9, 4, 3), label: null },
  { id: 'downtown-s', zone: 'downtown', name: 'Downtown', rect: rect(5, 9, 4, 3), label: null },
  { id: 'residential', zone: 'residential', name: 'Residential', rect: rect(10, 9, 6, 3), label: [8.7, 12.3, 0] },
]

/** One entry per zone for the legend, in reading order. */
export const LEGEND: { zone: ZoneId; name: string }[] = [
  { zone: 'broadcast', name: 'Broadcast' },
  { zone: 'agency', name: 'Creative / ads' },
  { zone: 'production', name: 'Production' },
  { zone: 'residential', name: 'Residential' },
  { zone: 'cloud', name: 'Cloud services' },
  { zone: 'park', name: 'Park' },
  { zone: 'downtown', name: 'Downtown' },
]

/** An extruded block: the footprint raised by `h` map units from the base height `z`. */
export interface Volume {
  id: string
  zone: ZoneId
  rect: Rect
  h: number
  z?: number
  /** Draw hint. `home` uses a shared <def>. */
  kind?: 'home'
}

export type EntityId = 'station' | 'tower' | 'agency' | 'production' | 'home1' | 'home2' | 'home3' | 'datacenter'
export interface Entity {
  id: EntityId
  district: DistrictId
  name: string
  footprint: Rect
  /** Height of the roof in map units. */
  height: number
  /** Centre of the footprint on the ground. */
  base: Pt
  /** Centre of the roof, where badges and lamps attach. */
  anchor: Pt
  /** The door in tile units on a visible face, or null when the building has none (the tower is entered through the hall). */
  doorTile: [number, number] | null
  door: Pt | null
}

const entity = (id: EntityId, district: DistrictId, name: string, footprint: Rect, height: number, doorTile: [number, number] | null): Entity => {
  const c = centre(footprint)
  return { id, district, name, footprint, height, base: iso(c.gx, c.gy), anchor: iso(c.gx, c.gy, height), doorTile, door: doorTile ? iso(doorTile[0], doorTile[1]) : null }
}

const HOME_LOTS: Rect[] = [rect(10, 9, 2, 2), rect(12, 9, 2, 2), rect(14, 9, 2, 2)]
const homeRect = (lot: Rect): Rect => rect(lot.gx + 0.12, lot.gy + 0.12, 1.76, 1.76)
/** Walls are HOME_WALL high so a Kiro fits the window of the front wall; the roof ridge is HOME_HEIGHT. */
export const HOME_WALL = 60
export const HOME_HEIGHT = 78
const homeEntity = (i: number) => entity(`home${i + 1}` as EntityId, 'residential', `Home ${i + 1}`, homeRect(HOME_LOTS[i]), HOME_HEIGHT, [HOME_LOTS[i].gx + 1, HOME_LOTS[i].gy + 1.88])

/** The station hall has three floors of this height; the radio tower stands behind it and rises above. */
export const FLOOR_H = 60
export const TOWER_HEIGHT = 228
/** Radio mast above the tower, in map units. */
export const MAST_HEIGHT = 64

export const ENTITIES: Record<EntityId, Entity> = {
  station: entity('station', 'broadcast', 'Kiro World Station', rect(5, 2, 4, 1), FLOOR_H * 3, [7, 3]),
  tower: entity('tower', 'broadcast', 'Radio tower', rect(6, 0, 2, 2), TOWER_HEIGHT, null),
  agency: entity('agency', 'agency', 'Ad agency', rect(0, 0, 3, 2), 88, [3, 1]),
  production: entity('production', 'production', 'Production company', rect(0, 5, 3, 2), 88, [3, 6]),
  home1: homeEntity(0),
  home2: homeEntity(1),
  home3: homeEntity(2),
  datacenter: entity('datacenter', 'cloud', 'Data center', rect(14, 1, 2, 2), 76, [15, 3]),
}

/** The top of the radio mast in map units; the tower lamp sits here. */
export const MAST_TOP: Pt = iso(7, 1, TOWER_HEIGHT + MAST_HEIGHT)

/**
 * Seven pod slots for the service tiles of A, in tile order. The pods stand on the cloud deck (R10), not on the ground.
 * Rows of 4 and 3 on the deck top; `footprint` is in tile units, `anchor` is the front top of the pod, where the badge attaches.
 */
export const TILE_SLOT_COUNT = 7
export interface TileSlot { index: number; footprint: Rect; /** Front top of the pod, where the tile badge attaches. */ anchor: Pt }
/** Height of a service pod above the deck, in map units. */
export const POD_H = 30
/** The cloud deck: a rect over the cloud district, lifted above the tallest block there (the cooling stack is 96). */
export const CLOUD_DECK = { rect: rect(10.2, 0.2, 5.6, 2.6), z: 150, thick: 16 }
const POD_SPOTS: [number, number][] = [[10.8, 0.5], [12.1, 0.5], [13.4, 0.5], [14.7, 0.5], [11.4, 1.7], [12.7, 1.7], [14, 1.7]]
export const TILE_SLOTS: TileSlot[] = POD_SPOTS.map(([gx, gy], index) => ({
  index,
  footprint: rect(gx, gy, 0.8, 0.8),
  anchor: iso(gx + 0.5, gy + 0.5, CLOUD_DECK.z + POD_H),
}))

/** One soft bump of the cloud: centre in tile units, radius in map units, and the layer it belongs to. */
export interface Puff { gx: number; gy: number; r: number; layer: 'under' | 'rim' | 'top' }
/** Lumpy edge of the deck: bumps along the perimeter, a lower row of bumps under it, and a few bumps along the back. Pure data. */
export const CLOUD_PUFFS: Puff[] = (() => {
  const d = CLOUD_DECK.rect
  const radii = [24, 19, 27, 21, 25, 18]
  const out: Puff[] = []
  const edge = (x0: number, y0: number, x1: number, y1: number, n: number, seed: number) => {
    for (let i = 0; i < n; i++) {
      const t = i / n
      const gx = x0 + (x1 - x0) * t
      const gy = y0 + (y1 - y0) * t
      const r = radii[(i + seed) % radii.length]
      out.push({ gx, gy, r, layer: 'rim' }, { gx: gx + (x1 - x0) * 0.02, gy: gy + (y1 - y0) * 0.02, r: r * 0.85, layer: 'under' })
    }
  }
  edge(d.gx, d.gy, d.gx + d.gw, d.gy, 7, 0)
  edge(d.gx + d.gw, d.gy, d.gx + d.gw, d.gy + d.gh, 4, 2)
  edge(d.gx + d.gw, d.gy + d.gh, d.gx, d.gy + d.gh, 7, 1)
  edge(d.gx, d.gy + d.gh, d.gx, d.gy, 4, 3)
  out.push({ gx: d.gx + 1.2, gy: d.gy + 0.1, r: 20, layer: 'top' }, { gx: d.gx + 3.1, gy: d.gy + 0.05, r: 23, layer: 'top' }, { gx: d.gx + 4.6, gy: d.gy + 0.15, r: 18, layer: 'top' })
  return out
})()

/** A beam from the underside of the deck down to the roof of a building: decorative cables of the cloud services (R10.3). */
export interface Beam { id: 'station' | 'agency' | 'production'; from: Pt; to: Pt }
const underside = (gx: number, gy: number) => iso(gx, gy, CLOUD_DECK.z - CLOUD_DECK.thick)
/** The beams land on the right corner of the roof, the roof edge nearest the cloud, so they never reach the walls with the openings. */
const roofCorner = (id: 'station' | 'agency' | 'production'): Pt => { const e = ENTITIES[id]; return iso(e.footprint.gx + e.footprint.gw, e.footprint.gy, e.height) }
export const BEAMS: Beam[] = [
  { id: 'station', from: underside(10.5, 2.3), to: roofCorner('station') },
  { id: 'agency', from: underside(10.5, 1.0), to: roofCorner('agency') },
  { id: 'production', from: underside(11, 2.7), to: roofCorner('production') },
]

export const VOLUMES: Volume[] = [
  // Broadcast: the hall, the two stage tower and the uplink dish base.
  { id: 'station', zone: 'broadcast', rect: ENTITIES.station.footprint, h: ENTITIES.station.height },
  { id: 'tower-base', zone: 'broadcast', rect: ENTITIES.tower.footprint, h: 110 },
  { id: 'tower-top', zone: 'broadcast', rect: rect(6.4, 0.4, 1.2, 1.2), z: 110, h: TOWER_HEIGHT - 110 },
  // Creative district: the agency and a billboard.
  { id: 'agency', zone: 'agency', rect: ENTITIES.agency.footprint, h: ENTITIES.agency.height },
  // Production lot: the sound stage, trailers and crates.
  { id: 'production', zone: 'production', rect: ENTITIES.production.footprint, h: ENTITIES.production.height },
  { id: 'trailer-1', zone: 'production', rect: rect(0.2, 4.1, 1.3, 0.7), h: 16 },
  { id: 'trailer-2', zone: 'production', rect: rect(1.8, 4.1, 1.1, 0.7), h: 16 },
  { id: 'crates', zone: 'production', rect: rect(3.2, 7.2, 0.6, 0.6), h: 12 },
  // Cloud services: the data center hall (where the cables land) and two cooling stacks. The service tiles are on the deck above.
  { id: 'datacenter', zone: 'cloud', rect: ENTITIES.datacenter.footprint, h: ENTITIES.datacenter.height },
  { id: 'stack-1', zone: 'cloud', rect: rect(14.2, 0.15, 0.8, 0.8), h: 96 },
  { id: 'stack-2', zone: 'cloud', rect: rect(15.05, 0.15, 0.7, 0.7), h: 72 },
  // Residential: three homes.
  ...(['home1', 'home2', 'home3'] as const).map((id): Volume => ({ id, zone: 'residential', rect: ENTITIES[id].footprint, h: HOME_HEIGHT, kind: 'home' })),
  // Downtown filler blocks.
  { id: 'dn-1', zone: 'downtown', rect: rect(5.4, 4.4, 1.6, 1.4), h: 22 },
  { id: 'dn-2', zone: 'downtown', rect: rect(7.3, 4.3, 1.3, 1.6), h: 26 },
  { id: 'dn-3', zone: 'downtown', rect: rect(5.3, 6.4, 1.5, 1.3), h: 34 },
  { id: 'dn-4', zone: 'downtown', rect: rect(7.2, 6.5, 1.5, 1.2), h: 40 },
  { id: 'dw-1', zone: 'downtown', rect: rect(0.3, 9.3, 1.5, 1.3), h: 44 },
  { id: 'dw-2', zone: 'downtown', rect: rect(2.1, 9.3, 1.5, 1.5), h: 70 },
  { id: 'dw-3', zone: 'downtown', rect: rect(0.5, 11, 1.3, 0.8), h: 28 },
  { id: 'ds-1', zone: 'downtown', rect: rect(5.3, 9.3, 1.3, 1.5), h: 60 },
  { id: 'ds-2', zone: 'downtown', rect: rect(7, 9.4, 1.6, 1.2), h: 38 },
  { id: 'ds-3', zone: 'downtown', rect: rect(5.4, 11, 2, 0.8), h: 24 },
]

/** The plaza of the park: a pond and the trees, in tile points. */
export const POND: Rect = rect(12, 5, 2, 2)
export const TREES: [number, number][] = [
  [10.6, 4.6], [11.5, 6.4], [10.7, 7.3], [12.2, 4.4], [14.8, 4.6], [15.1, 6.2], [14.6, 7.4], [11.4, 5.5], [13, 7.6], [14.6, 5.4], [10.5, 5.9], [13.4, 4.5],
]
/** Street trees in the residential lots and at the agency, in tile points. The residential ones stand on the lot edge (gy 12) so they never cover a home window (occlusion.test.ts). */
export const YARD_TREES: [number, number][] = [[10.05, 11.6], [12, 12], [14, 12], [15.95, 12]]

/** The TV of each home: a screen on the right face of the house, in map units. Slice 4 draws it. */
export const HOME_TV: Record<'home1' | 'home2' | 'home3', Pt> = {
  home1: iso(HOME_LOTS[0].gx + 1.7, HOME_LOTS[0].gy + 1, 24),
  home2: iso(HOME_LOTS[1].gx + 1.7, HOME_LOTS[1].gy + 1, 24),
  home3: iso(HOME_LOTS[2].gx + 1.7, HOME_LOTS[2].gy + 1, 24),
}

/** Road runs of the two deliveries to the station, in tile points: from the sender's door along the road to the station door. */
const roadTo = (door: [number, number]): [number, number][] => [door, [4.5, door[1]], [4.5, 3.5], [7, 3.5], [7, 3]]
export const DELIVERY_TILE: Record<'agency' | 'production', [number, number][]> = {
  agency: roadTo([3, 1]),
  production: roadTo([3, 6]),
}
export const DELIVERY: Record<'agency' | 'production', Pt[]> = {
  agency: DELIVERY_TILE.agency.map(([gx, gy]) => iso(gx, gy)),
  production: DELIVERY_TILE.production.map(([gx, gy]) => iso(gx, gy)),
}

/** Every rect that blocks standing: blocks and the pond. */
export const SOLIDS: Rect[] = [...VOLUMES.map((v) => v.rect), POND]
/** The tile under a tile point. */
export const tileOf = (gx: number, gy: number): Rect => rect(Math.floor(gx), Math.floor(gy), 1, 1)
/** True when a tile point is on the grid and not inside a block. */
export const isFree = (gx: number, gy: number) => gx >= 0 && gy >= 0 && gx < COLS && gy < ROWS && !SOLIDS.some((s) => overlaps(s, tileOf(gx, gy)))

/**
 * The three floors of the station hall, top to bottom. Each is a glass band on the front (+gy) face of the hall, from `z`
 * up by FLOOR_H. Kiros of the floor stand inside its opening (APERTURES).
 */
export interface Floor { room: 'programming' | 'gateway' | 'infra'; label: string; z: number }
export const FLOORS: Floor[] = [
  { room: 'programming', label: '3F Programming', z: FLOOR_H * 2 },
  { room: 'gateway', label: '2F Gateway', z: FLOOR_H },
  { room: 'infra', label: '1F Infra', z: 0 },
]
/** Width in tiles of the strip left of each floor opening, where the floor badge (3F, 2F, 1F) sits clear of the Kiros. */
export const FLOOR_BADGE_W = 0.8
/** The front face of the hall is the line gy = FLOOR_FACE_GY. */
export const FLOOR_FACE_GY = ENTITIES.station.footprint.gy + ENTITIES.station.footprint.gh

/**
 * R12: every Kiro stands inside a room. The room is seen through an opening cut into the front (+gy) wall of its building,
 * a parallelogram from tile x `gx0` to `gx1` on the wall line `gy`, between the heights `z0` and `z1`. The cloud Kiro has the
 * opened data center hall, the station floors have their glass bands, homes have a window in the front wall.
 */
export interface Aperture { gy: number; gx0: number; gx1: number; z0: number; z1: number }
const HOME_WINDOW = (i: number): Aperture => ({ gy: HOME_LOTS[i].gy + 1.88, gx0: HOME_LOTS[i].gx + 0.32, gx1: HOME_LOTS[i].gx + 1.68, z0: 1, z1: HOME_WALL - 1 })
const floorOpening = (room: Floor['room']): Aperture => ({ gy: FLOOR_FACE_GY, gx0: ENTITIES.station.footprint.gx + FLOOR_BADGE_W, gx1: ENTITIES.station.footprint.gx + 3.92, z0: FLOORS.find((f) => f.room === room)!.z + 1, z1: FLOORS.find((f) => f.room === room)!.z + FLOOR_H - 1 })
export type ApertureRoomId = Exclude<RoomId, 'cloud'>
export const APERTURES: Record<ApertureRoomId, Aperture> = {
  agency: { gy: 2, gx0: 0.3, gx1: 2.7, z0: 2, z1: 62 },
  production: { gy: 7, gx0: 0.3, gx1: 2.7, z0: 2, z1: 62 },
  home1: HOME_WINDOW(0),
  home2: HOME_WINDOW(1),
  home3: HOME_WINDOW(2),
  programming: floorOpening('programming'),
  gateway: floorOpening('gateway'),
  infra: floorOpening('infra'),
}
/** The opening as map points, top left first, clockwise. */
export const apertureCorners = (a: Aperture): Pt[] => [iso(a.gx0, a.gy, a.z1), iso(a.gx1, a.gy, a.z1), iso(a.gx1, a.gy, a.z0), iso(a.gx0, a.gy, a.z0)]
/**
 * The cloud Kiro stands on the cloud deck, not in a building (owner: "クラウドメンテナンスKiroもクラウド上にいてほしい"). Its spots are
 * free deck tiles beside the pods, in tile units; more Kiros than spots wrap around and shift a little.
 * クラウドのKiroは雲(デッキ)の上に立つ。ポッドの横の空き位置。
 */
export const DECK_SPOTS: [number, number][] = [[10.55, 2.2], [10.55, 1.5], [15.2, 2.3], [11.2, 2.4], [15.1, 1.7]]
/** Headroom above the deck for a standing Kiro with its hop and a margin, in map units. */
const DECK_HEADROOM = 70
/** The deck top plus the headroom over it as one convex hexagon: where a Kiro of the cloud may stand and be drawn. */
const deckBounds = (): Pt[] => {
  const { rect: r, z } = CLOUD_DECK
  const [a, b, c, d] = [iso(r.gx, r.gy, z), iso(r.gx + r.gw, r.gy, z), iso(r.gx + r.gw, r.gy + r.gh, z), iso(r.gx, r.gy + r.gh, z)]
  const up = (q: Pt): Pt => ({ x: q.x, y: q.y - DECK_HEADROOM })
  return [d, up(d), up(a), up(b), b, c]
}
/** ROOM_BOUNDS: the walls of the room seen on the map, a convex polygon in map units (the cloud: the deck top with headroom). A Kiro and its figure box must lie inside. */
export const ROOM_BOUNDS: Record<RoomId, Pt[]> = {
  ...(Object.fromEntries(Object.entries(APERTURES).map(([r, a]) => [r, apertureCorners(a)])) as Record<ApertureRoomId, Pt[]>),
  cloud: deckBounds(),
}

/**
 * Size of a Kiro on the map. A Kiro is 90 units tall and 73 wide (kiroGhost.ts); at 0.4 the figure is 36 by 29 units. The
 * largest scale at which a Kiro fits the openings is about 0.41 (the station band, 58 units high, must hold the
 * figure with its hop of 12 units plus the slope of the wall), so 0.4 is used (the old scale was 0.32).
 */
export const CITY_KIRO_SCALE = 0.4
export const KIRO_W = 73.1
export const KIRO_H = 90
/** A happy or moving Kiro hops 12 units up. */
export const KIRO_HOP = 12
/** The box of a Kiro standing at `p` (feet centre) at `scale`, with the headroom for the hop. */
export const kiroBox = (p: Pt, scale: number): Pt[] => [
  { x: p.x - (KIRO_W / 2) * scale, y: p.y - (KIRO_H + KIRO_HOP) * scale },
  { x: p.x + (KIRO_W / 2) * scale, y: p.y - (KIRO_H + KIRO_HOP) * scale },
  { x: p.x + (KIRO_W / 2) * scale, y: p.y },
  { x: p.x - (KIRO_W / 2) * scale, y: p.y },
]
/** True when `p` is inside the convex polygon (edges count as inside, within a tenth of a unit). */
export function insidePoly(poly: Pt[], p: Pt): boolean {
  let sign = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const cross = ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / Math.hypot(b.x - a.x, b.y - a.y)
    if (Math.abs(cross) < 0.1) continue
    const s = Math.sign(cross)
    if (sign && s !== sign) return false
    sign = s
  }
  return true
}

/** Slots across an opening as fractions of the free width, centre first; the master room of the station has two residents. */
const FRACTIONS = [0.5, 0.12, 0.88, 0.31, 0.69, 0, 1]
const PAIR = [0.28, 0.72, 0.5, 0.06, 0.94, 0.17, 0.83]
/**
 * Where the nth Kiro of a room stands: a feet point in the opening of the room, at CITY_KIRO_SCALE. The floor of the
 * opening is lifted by half the figure width times the slope of the wall (0.5) so the corners of the figure box stay inside.
 * More Kiros than slots wrap around and shift by a small step.
 */
export function standPoint(room: RoomId, n: number, scale = CITY_KIRO_SCALE): Pt {
  if (room === 'cloud') {
    const [gx, gy] = DECK_SPOTS[n % DECK_SPOTS.length]
    const round = Math.floor(n / DECK_SPOTS.length)
    return iso(Math.min(CLOUD_DECK.rect.gx + CLOUD_DECK.rect.gw - 0.7, gx + (round ? 0.3 : 0)), gy, CLOUD_DECK.z)
  }
  const a = APERTURES[room]
  const half = (KIRO_W / 2) * scale
  const lo = a.gx0 + half / (TILE_W / 2)
  const hi = a.gx1 - half / (TILE_W / 2)
  const list = room === 'infra' ? PAIR : FRACTIONS
  const round = Math.floor(n / list.length)
  const f = Math.min(1, Math.max(0, list[n % list.length] + (round ? (round % 2 ? 0.04 : -0.04) : 0)))
  return iso(lo + (hi - lo) * f, a.gy, a.z0 + half / 2 + 0.5)
}
