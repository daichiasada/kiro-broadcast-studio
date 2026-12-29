// Pure layout data of Kiro Town, in SVG units of one 1200 x 720 view box (design.md, "Kiro Town").
import type { RoomId } from '../catalog'

export interface Box { x: number; y: number; w: number; h: number }
export interface Point { x: number; y: number }

export const VIEW: Box = { x: 0, y: 0, w: 1200, h: 720 }

export const SKY_BOX: Box = { x: 0, y: 0, w: 1200, h: 180 }

export type TownBuildingId = 'agency' | 'production' | 'station'
export type FloorId = 'programming' | 'gateway' | 'infra'
export type HouseId = 'home1' | 'home2' | 'home3'

export const BUILDING_BOX: Record<TownBuildingId, Box> = {
  agency: { x: 30, y: 250, w: 240, h: 190 },
  production: { x: 30, y: 470, w: 240, h: 180 },
  station: { x: 350, y: 230, w: 420, h: 420 },
}

// Three glass floors of 130 under a 30-unit roof band (sign and tower base).
export const FLOOR_BOX: Record<FloorId, Box> = {
  programming: { x: 350, y: 260, w: 420, h: 130 },
  gateway: { x: 350, y: 390, w: 420, h: 130 },
  infra: { x: 350, y: 520, w: 420, h: 130 },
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
  home1: { x: 860, y: 500, w: 100, h: 150 },
  home2: { x: 970, y: 500, w: 100, h: 150 },
  home3: { x: 1080, y: 500, w: 100, h: 150 },
}

/** Residential area that holds the three houses and their antennas. */
export const RESIDENTIAL_BOX: Box = { x: 850, y: 470, w: 330, h: 180 }

/** Size of the hit rectangle around a Kiro spot (R16.23: 40 units is 26 CSS px at the phone scale). */
export const KIRO_HIT = 40

/** Where each Kiro stands, as the center of its hit rectangle. Keyed by the stable slugs of `catalog.ts`. */
export const KIRO_SPOT: Record<string, Point> = {
  producer: { x: 420, y: 325 },
  gateway: { x: 560, y: 455 },
  ops: { x: 420, y: 585 },
  master_control: { x: 700, y: 585 },
  engineer: { x: 600, y: 80 },
  cm_creator: { x: 150, y: 345 },
  program_creator: { x: 150, y: 560 },
  viewer1: { x: 910, y: 575 },
  viewer2: { x: 1020, y: 575 },
  viewer3: { x: 1130, y: 575 },
}

/** Master control room props on the infra floor (decoration only). They stay clear of every Kiro hit box, the visit points and the floor label card. */
export const MASTER_ROOM: { desk: Box; monitors: Box; lamp: Box } = {
  desk: { x: 630, y: 612, w: 90, h: 30 },
  monitors: { x: 722, y: 560, w: 38, h: 82 },
  lamp: { x: 692, y: 526, w: 70, h: 28 },
}

/** Break corner props on the gateway floor (decoration only). They stay clear of the Kiro hit boxes, the visit points and the floor label card. */
export const BREAK_CORNER: { sofa: Box; coffee: Box; plant: Box } = {
  sofa: { x: 366, y: 478, w: 48, h: 30 },
  coffee: { x: 712, y: 456, w: 34, h: 52 },
  plant: { x: 748, y: 484, w: 12, h: 24 },
}

/**
 * Shelf racks on the programming floor (decoration only). Slot i of a shelf has its center at
 * (x0 + i * step, y); the tapes and reels are drawn at these slots. `count` is how many items show.
 */
export interface Shelf { x0: number; step: number; y: number; count: number; rack: Box }
export const SHELF_Y = FLOOR_BOX.programming.y + 113
export const CM_SHELF: Shelf = { x0: 380, step: 34, y: SHELF_Y, count: 5, rack: { x: 362, y: 356, w: 172, h: 32 } }
export const PROGRAM_SHELF: Shelf = { x0: 602, step: 30, y: SHELF_Y, count: 6, rack: { x: 586, y: 356, w: 182, h: 32 } }

/** Center of slot `i` of a shelf. Slot `count` is the next free place, where a delivery ends. */
export const shelfSlot = (s: Shelf, i: number): Point => ({ x: s.x0 + i * s.step, y: s.y })

/** Windows of each station floor that a visiting Kiro can use (R16.9). */
export const VISIT_SPOT: Record<FloorId, Point[]> = {
  programming: [{ x: 520, y: 325 }, { x: 640, y: 325 }],
  gateway: [{ x: 440, y: 455 }, { x: 680, y: 455 }],
  infra: [{ x: 520, y: 585 }, { x: 610, y: 585 }],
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
  { id: 'west', box: { x: 290, y: 230, w: 40, h: 470 } },
  { id: 'east', box: { x: 790, y: 230, w: 40, h: 470 } },
  { id: 'main', box: { x: 0, y: 660, w: 1200, h: 40 } },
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
export const SIGN_BOX: Box = { x: 585, y: 190, w: 230, h: 34 }

/** Ground props drawn by TownGround. TownBuildings draws them from these values and the overlap tests read the same ones. */
export const TREES: Point[] = [
  { x: 880, y: 330 }, { x: 960, y: 395 }, { x: 1040, y: 320 }, { x: 1150, y: 390 }, { x: 1120, y: 290 },
  { x: 810, y: 260 }, { x: 810, y: 460 }, { x: 310, y: 250 },
]
/** Tree crown radius, crown centre above the trunk top, and trunk size (trunk x - 3, y, 6 x 18). */
export const TREE = { crownR: 16, crownDy: -4, trunkHalfW: 3, trunkH: 18 }
/** The extent of a tree: from the top of the crown to the foot of the trunk. */
export const treeBox = (t: Point): Box => {
  const top = t.y + TREE.crownDy - TREE.crownR
  return { x: t.x - TREE.crownR, y: top, w: 2 * TREE.crownR, h: t.y + TREE.trunkH - top }
}
export const LAMPS: Point[] = [{ x: 330, y: 655 }, { x: 560, y: 655 }, { x: 790, y: 655 }, { x: 1010, y: 655 }, { x: 100, y: 655 }]
/** Lamp post: pole height, and the lamp head radius at the top. */
export const LAMP = { poleH: 30, headDy: -33, headR: 5 }
export const groundLampBox = (l: Point): Box => ({ x: l.x - LAMP.headR, y: l.y + LAMP.headDy - LAMP.headR, w: 2 * LAMP.headR, h: -(LAMP.headDy - LAMP.headR) })
/** The wooded park area and the bench inside it. */
export const GROUND_PARK: Box = { x: 850, y: 250, w: 330, h: 190 }
export const GROUND_BENCH: Box = { x: 990, y: 395, w: 70, h: 14 }

/** Roof antenna tips of the three houses. */
export const ANTENNAS: Record<HouseId, Point> = {
  home1: { x: 910, y: 475 },
  home2: { x: 1020, y: 475 },
  home3: { x: 1130, y: 475 },
}

/** Camera targets of a cutaway, in the same 5:3 shape as VIEW. */
export const CUTAWAY_VIEW: Record<TownBuildingId, Box> = {
  agency: { x: 0, y: 225, w: 400, h: 240 },
  production: { x: 0, y: 440, w: 400, h: 240 },
  station: { x: 210, y: 230, w: 700, h: 420 },
}

/** Text size on the map in SVG units, and the smallest town width in CSS px (R16.22). */
export const MAP_FONT = 18
export const MIN_TOWN_PX = 780

/** The box that a room belongs to (building, floor, house or the sky). */
export function roomBox(room: RoomId): Box {
  if (room === 'cloud') return SKY_BOX
  if (room === 'agency' || room === 'production') return BUILDING_BOX[room]
  if (room === 'home1' || room === 'home2' || room === 'home3') return HOUSE_BOX[room]
  return FLOOR_BOX[room]
}
