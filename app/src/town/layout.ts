// Pure layout data of Kiro Town, in SVG units of one 1200 x 720 view box (design.md, "Kiro Town").
import type { RoomId } from '../catalog'

export interface Box { x: number; y: number; w: number; h: number }
export interface Point { x: number; y: number }
/** A box from its corner and size (short form for the data tables). */
export const bx = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h })
/** The box grown by `d` on every side. */
export const grow = (b: Box, d: number): Box => ({ x: b.x - d, y: b.y - d, w: b.w + 2 * d, h: b.h + 2 * d })
/** The hit rectangle of a Kiro standing at `p`. */
export const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

export const VIEW: Box = bx(0, 0, 1200, 720)

export const SKY_BOX: Box = bx(0, 0, 1200, 180)

export type TownBuildingId = 'agency' | 'production' | 'station'
export type FloorId = 'programming' | 'gateway' | 'infra'
export type HouseId = 'home1' | 'home2' | 'home3'

export const BUILDING_BOX: Record<TownBuildingId, Box> = {
  agency: bx(30, 250, 240, 190),
  production: bx(30, 470, 240, 180),
  station: bx(350, 230, 420, 420),
}

// Three glass floors of 130 under a 30-unit roof band (sign and tower base).
export const FLOOR_BOX: Record<FloorId, Box> = {
  programming: bx(350, 260, 420, 130),
  gateway: bx(350, 390, 420, 130),
  infra: bx(350, 520, 420, 130),
}

/** The drawn glass of a floor: the floor box inset by 8 on the sides and 6 above and below. */
export function FLOOR_INSET(b: Box): Box {
  return { x: b.x + 8, y: b.y + 6, w: b.w - 16, h: b.h - 12 }
}

/**
 * Concrete slabs between the station floors (decoration only). Each one covers a floor boundary
 * and starts 2 above it, so it stays clear of the shelf racks that end at boundary - 2.
 */
export const FLOOR_SLAB: Record<'programming_gateway' | 'gateway_infra', Box> = {
  programming_gateway: { x: 350, y: FLOOR_BOX.gateway.y - 2, w: 420, h: 8 },
  gateway_infra: { x: 350, y: FLOOR_BOX.infra.y - 2, w: 420, h: 8 },
}

const plateBox = (f: Box): Box => ({ x: f.x + 280, y: f.y + 12, w: 52, h: 28 })

/** Floor number plates, top floor first (decoration only). The text is drawn at MAP_FONT. */
export const FLOOR_PLATE: Record<FloorId, { box: Box; text: string }> = {
  programming: { box: plateBox(FLOOR_BOX.programming), text: '3F' },
  gateway: { box: plateBox(FLOOR_BOX.gateway), text: '2F' },
  infra: { box: plateBox(FLOOR_BOX.infra), text: '1F' },
}

export const HOUSE_BOX: Record<HouseId, Box> = {
  home1: bx(860, 500, 100, 150),
  home2: bx(970, 500, 100, 150),
  home3: bx(1080, 500, 100, 150),
}

/** Residential area that holds the three houses and their antennas. */
export const RESIDENTIAL_BOX: Box = bx(850, 470, 330, 180)

/** Size of the hit rectangle around a Kiro spot (R16.23: 40 units is 26 CSS px at the phone scale). */
export const KIRO_HIT = 40

/** Where each Kiro stands, as the center of its hit rectangle. Keyed by the stable slugs of `catalog.ts`. */
export const KIRO_SPOT: Record<string, Point> = {
  producer: { x: 420, y: 334 },
  gateway: { x: 600, y: 455 },
  ops: { x: 420, y: 594 },
  master_control: { x: 700, y: 585 },
  engineer: { x: 600, y: 80 },
  cm_creator: { x: 150, y: 345 },
  program_creator: { x: 150, y: 560 },
  viewer1: { x: 910, y: 575 },
  viewer2: { x: 1020, y: 575 },
  viewer3: { x: 1130, y: 575 },
}

/** Height of the floor band at the bottom of each station floor: Kiro feet and floor props stand in it, wall items hang above it. */
export const FLOOR_BAND_H = 36
/** The floor band of a station floor, the bottom strip of the drawn glass. */
export const floorBand = (f: FloorId): Box => {
  const g = FLOOR_INSET(FLOOR_BOX[f])
  return { x: g.x, y: g.y + g.h - FLOOR_BAND_H, w: g.w, h: FLOOR_BAND_H }
}

/**
 * Master control room props on the infra floor (decoration only). The console desk and the rack stand on the floor band;
 * the monitor row, the headset hook and the ON AIR lamp hang on the wall above it. They stay clear of every Kiro hit box,
 * the visit points and the floor label card.
 */
export const MASTER_ROOM: { desk: Box; monitors: Box; lamp: Box; rack: Box; hook: Box } = {
  desk: bx(630, 612, 90, 30),
  monitors: bx(634, 566, 44, 26),
  lamp: bx(692, 526, 70, 28),
  rack: bx(724, 598, 36, 44),
  hook: bx(726, 566, 14, 16),
}

/** Break corner props on the gateway floor (decoration only): sofa, small table, coffee machine, all on the floor band. They stay clear of the Kiro hit boxes, the visit points and the floor label card. */
export const BREAK_CORNER: { sofa: Box; table: Box; coffee: Box } = {
  sofa: bx(366, 484, 44, 24),
  table: bx(666, 494, 32, 16),
  coffee: bx(712, 456, 34, 52),
}

/** The planning board on the programming floor wall, above the CM shelf and clear of the Kiro hit boxes. */
export const PLANNING_BOARD: Box = bx(446, 310, 48, 36)

/**
 * Shelf racks on the programming floor (decoration only). Slot i of a shelf has its center at
 * (x0 + i * step, y); the tapes and reels are drawn at these slots. `count` is how many items show.
 */
export interface Shelf { x0: number; step: number; y: number; count: number; rack: Box }
export const SHELF_Y = FLOOR_BOX.programming.y + 113
export const CM_SHELF: Shelf = { x0: 380, step: 34, y: SHELF_Y, count: 5, rack: bx(362, 356, 172, 32) }
export const PROGRAM_SHELF: Shelf = { x0: 602, step: 30, y: SHELF_Y, count: 6, rack: bx(586, 356, 182, 32) }

/** Center of slot `i` of a shelf. Slot `count` is the next free place, where a delivery ends. */
export const shelfSlot = (s: Shelf, i: number): Point => ({ x: s.x0 + i * s.step, y: s.y })

/** Windows of each station floor that a visiting Kiro can use (R16.9). */
export const VISIT_SPOT: Record<FloorId, Point[]> = {
  programming: [{ x: 520, y: 334 }, { x: 640, y: 334 }],
  gateway: [{ x: 440, y: 476 }, { x: 680, y: 455 }],
  infra: [{ x: 520, y: 594 }, { x: 610, y: 594 }],
}

export type DoorId = 'agency' | 'production' | 'station'

/** Doors sit on the edge of the vertical street next to their building. */
export const DOORS: Record<DoorId, Point> = {
  agency: { x: 290, y: 420 },
  production: { x: 290, y: 620 },
  station: { x: 330, y: 620 },
}

export interface Street {
  id: string
  /** Walkable area. Delivery paths stay inside it. */
  box: Box
}

export const STREETS: Street[] = [
  { id: 'west', box: bx(290, 230, 40, 470) },
  { id: 'east', box: bx(790, 230, 40, 470) },
  { id: 'main', box: bx(0, 660, 1200, 40) },
]

/**
 * Tape and reel paths from a building door to the station door. Envelopes travel the same points
 * in reverse. Every leg is a straight horizontal or vertical segment inside a street.
 */
export const DELIVERY: Record<'agency' | 'production', Point[]> = {
  agency: [DOORS.agency, { x: 310, y: 420 }, { x: 310, y: 620 }, DOORS.station],
  production: [DOORS.production, { x: 310, y: 620 }, DOORS.station],
}

/** Radio tower on the station roof (x 560, up to y 40). */
export const TOWER = { x: 560, baseY: 230, topY: 40 }
/** Half the width of the tower at its base; RadioTower draws the triangle from it. */
export const TOWER_HALF_W = 14
/** The box the radio tower occupies (its base triangle's extent). */
export const TOWER_BOX: Box = { x: TOWER.x - TOWER_HALF_W, y: TOWER.topY, w: 2 * TOWER_HALF_W, h: TOWER.baseY - TOWER.topY }

/** Where the "On air" sign hangs: above the station roof, right of the tower base. TownBuildings draws it from this box. */
export const SIGN_BOX: Box = bx(585, 190, 230, 34)

/** Ground props drawn by TownGround. TownBuildings draws them from these values and the overlap tests read the same ones. */
export const TREES: Point[] = [
  { x: 880, y: 330 }, { x: 960, y: 395 }, { x: 1040, y: 320 }, { x: 1150, y: 390 }, { x: 1120, y: 290 },
]
/** Tree crown radius, crown centre above the trunk top, and trunk size (trunk x - 3, y, 6 x 18). */
export const TREE = { crownR: 16, crownDy: -4, trunkHalfW: 3, trunkH: 18 }
/** The extent of a tree: from the top of the crown to the foot of the trunk. */
export const treeBox = (t: Point): Box => {
  const top = t.y + TREE.crownDy - TREE.crownR
  return { x: t.x - TREE.crownR, y: top, w: 2 * TREE.crownR, h: t.y + TREE.trunkH - top }
}
export const LAMPS: Point[] = [{ x: 100, y: 655 }, { x: 560, y: 655 }, { x: 1010, y: 655 }]
/** Lamp post: pole height, and the lamp head radius at the top. */
export const LAMP = { poleH: 30, headDy: -33, headR: 5 }
export const groundLampBox = (l: Point): Box => ({ x: l.x - LAMP.headR, y: l.y + LAMP.headDy - LAMP.headR, w: 2 * LAMP.headR, h: -(LAMP.headDy - LAMP.headR) })
/** The wooded park area and the bench inside it. */
export const GROUND_PARK: Box = bx(850, 250, 330, 190)
export const GROUND_BENCH: Box = bx(990, 395, 70, 14)

/** Roof antenna tips of the three houses. */
export const ANTENNAS: Record<HouseId, Point> = {
  home1: { x: 910, y: 475 },
  home2: { x: 1020, y: 475 },
  home3: { x: 1130, y: 475 },
}

/** Camera targets of a cutaway, in the same 5:3 shape as VIEW. */
export const CUTAWAY_VIEW: Record<TownBuildingId, Box> = {
  agency: bx(0, 225, 400, 240),
  production: bx(0, 440, 400, 240),
  station: bx(210, 230, 700, 420),
}

/**
 * The cutaway label card of a room: name and IT layer on two lines at MAP_FONT. It sits in the top 44 units of the
 * floor or building, above the hit box of every Kiro spot in that room, and each card is only as wide as its text,
 * so no Kiro stands over it (layout.test.ts checks both). TownBuildings draws the card and its text from this box.
 */
export const LABEL_W = { programming: 260, gateway: 200, infra: 246, agency: 210, production: 210 }
export type LabelRoom = keyof typeof LABEL_W
export const labelCard = (room: LabelRoom): Box => {
  const b = room === 'agency' || room === 'production' ? BUILDING_BOX[room] : FLOOR_BOX[room]
  return { x: b.x + 12, y: b.y + 4, w: LABEL_W[room], h: 40 }
}
export const labelCards = (): Box[] => (Object.keys(LABEL_W) as LabelRoom[]).map(labelCard)

/** The sky title text (drawn at 18 from x 20), the row of service tiles under it, and the station name in the roof band. */
export const TITLE_BOX: Box = bx(20, 10, 470, 26)
export const TILE_ROW: Box = bx(0, 116, 1200, 56)
export const STATION_NAME_BOX: Box = bx(476, 232, 168, 26)

/** The speech bubble of a Kiro in the sky, relative to its spot, and the distance from a spot down to the feet. */
export const FEET = 27
export const SKY_BUBBLE = { dx: 40, dy: -115, w: 260, h: 90 }

/** Text size on the map in SVG units, and the smallest town width in CSS px (R16.22). */
export const MAP_FONT = 18
export const MIN_TOWN_PX = 780
/** Smallest map text in CSS px (R16.22). */
export const MIN_TEXT_PX = 11
/**
 * Smallest svg width in px while a cutaway is open. The camera zooms the cutaway box to the full svg width, so map
 * text is MAP_FONT * width / box width px; this is the width where that is MIN_TEXT_PX. A phone pane is narrower than
 * the station cutaway needs (428 px), so the svg is centred on the building and the road edges are cropped, never the building.
 */
export const cutawayMinPx = (b: TownBuildingId): number => Math.ceil((MIN_TEXT_PX * CUTAWAY_VIEW[b].w) / MAP_FONT)

/** The box that a room belongs to (building, floor, house or the sky). */
export function roomBox(room: RoomId): Box {
  if (room === 'cloud') return SKY_BOX
  if (room === 'agency' || room === 'production') return BUILDING_BOX[room]
  if (room === 'home1' || room === 'home2' || room === 'home3') return HOUSE_BOX[room]
  return FLOOR_BOX[room]
}
