import { describe, expect, it } from 'vitest'
import {
  BREAK_CORNER, BUILDING_BOX, CM_SHELF, DELIVERY, DOORS, FLOOR_BOX, FLOOR_PLATE, FLOOR_SLAB, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, MASTER_ROOM, PROGRAM_SHELF, TOWER, VISIT_SPOT,
  type Box, type HouseId, type Point, type TownBuildingId,
} from './layout'
import { FACADES, facadeItems, houseAwning } from './facades'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { PALETTE } from './palette'
import { roofBoxes } from './roofs'
import { ANTENNAS } from './layout'
import { sceneryBoxes } from './scenery'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

// The On air sign (TownBuildings.tsx SIGN_BOX) and the station name text in the roof band (centered, bold, MAP_FONT).
const SIGN: Box = { x: 585, y: 190, w: 230, h: 34 }
const STATION_NAME: Box = { x: 440, y: 232, w: 240, h: 26 }
const tower: Box = { x: TOWER.x - 14, y: TOWER.topY, w: 28, h: TOWER.baseY - TOWER.topY }
// The cutaway label cards (TownBuildings.tsx CutawayLabels).
const labelCards: Box[] = [
  ...Object.values(FLOOR_BOX).map((b) => ({ x: b.x + 12, y: b.y + 10, w: 260, h: 46 })),
  ...(['agency', 'production'] as const).map((id) => ({ x: BUILDING_BOX[id].x + 12, y: BUILDING_BOX[id].y + 10, w: 210, h: 46 })),
]
const houses = Object.keys(HOUSE_BOX) as HouseId[]
const ids = Object.keys(FACADES) as TownBuildingId[]
const items = facadeItems()

describe('facade details', () => {
  it('has an awning and a door on every building, windows of every shape, and an awning on every house', () => {
    for (const id of ids) {
      expect(FACADES[id].awnings.length, id).toBeGreaterThanOrEqual(1)
      expect(FACADES[id].doors.length, id).toBeGreaterThanOrEqual(1)
      expect(FACADES[id].windows.length, id).toBeGreaterThanOrEqual(3)
    }
    const kinds = new Set(ids.flatMap((id) => FACADES[id].windows.map((w) => w.kind)))
    expect([...kinds].sort()).toEqual(['arch', 'round', 'shutter', 'square'])
    expect(items.filter((i) => i.id.startsWith('home'))).toHaveLength(houses.length)
  })
  it('keeps every item inside its own building or house', () => {
    for (const { id, owner, box } of items) expect(inside(box, owner), id).toBe(true)
  })
  it('puts every awning right above a door of the same building, touching it', () => {
    for (const id of ids) for (const a of FACADES[id].awnings) {
      const d = FACADES[id].doors.find((x) => x.x < a.box.x + a.box.w && a.box.x < x.x + x.w)
      expect(d, id).toBeDefined()
      expect(a.box.y + a.box.h, id).toBe(d!.y)
    }
  })
  it('keeps every item off the radio tower, the On air sign and the station name', () => {
    for (const { id, box } of items) {
      expect(overlap(box, tower), `${id} / tower`).toBe(false)
      expect(overlap(box, SIGN), `${id} / sign`).toBe(false)
      expect(overlap(box, STATION_NAME), `${id} / name`).toBe(false)
    }
  })
  it('keeps every item off every Kiro hit box', () => {
    for (const { id, box } of items) for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${id} / ${slug}`).toBe(false)
  })
  it('keeps every item off the visit points, the doors of the streets and the delivery points', () => {
    const pts = [...Object.values(VISIT_SPOT).flat(), ...Object.values(DOORS), ...DELIVERY.agency, ...DELIVERY.production]
    for (const { id, box } of items) for (const p of pts) expect(pointIn(p, box), `${id} ${p.x},${p.y}`).toBe(false)
  })
  it('keeps every item off the glass of the company buildings and their interior props (#88)', () => {
    for (const { id, box } of items) {
      for (const c of ['agency', 'production'] as const) {
        expect(overlap(box, interiorWindow(c)), `${id} / ${c} glass`).toBe(false)
        INTERIOR_PROPS[c].forEach((p, i) => expect(overlap(box, p.box), `${id} / ${c} prop${i}`).toBe(false))
      }
    }
  })
  it('keeps every item off the station props, floor plates, slabs and shelf racks', () => {
    const others: Box[] = [
      MASTER_ROOM.desk, MASTER_ROOM.monitors, MASTER_ROOM.lamp, ...Object.values(BREAK_CORNER),
      ...Object.values(FLOOR_PLATE).map((p) => p.box), ...Object.values(FLOOR_SLAB), CM_SHELF.rack, PROGRAM_SHELF.rack,
    ]
    for (const { id, box } of items) for (const o of others) expect(overlap(box, o), id).toBe(false)
  })
  it('keeps every item off the cutaway label cards', () => {
    for (const { id, box } of items) for (const o of labelCards) expect(overlap(box, o), id).toBe(false)
  })
  it('keeps every item off the roof props, the chimneys and the antennas (#90)', () => {
    for (const { id, box } of items) {
      for (const r of roofBoxes()) expect(overlap(box, r.box), `${id} / ${r.id}`).toBe(false)
      for (const a of Object.values(ANTENNAS)) expect(pointIn(a, box), `${id} / antenna`).toBe(false)
    }
  })
  it('keeps every item off the scenery: beds, lamps, crosswalks and the signpost (#86, #87)', () => {
    for (const { id, box } of items) for (const s of sceneryBoxes()) expect(overlap(box, s.box), `${id} / ${s.id}`).toBe(false)
  })
  it('keeps house awnings off the house window and the TV', () => {
    for (const id of houses) {
      const h = HOUSE_BOX[id]
      expect(overlap(houseAwning(id).box, { x: h.x + 8, y: h.y + 40, w: h.w - 16, h: 106 }), id).toBe(false)
    }
  })
  it('does not overlap items with each other', () => {
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) expect(overlap(items[i].box, items[j].box), `${items[i].id}/${items[j].id}`).toBe(false)
  })
})

describe('facade colours', () => {
  it('are palette hex colours', () => {
    for (const c of Object.values(PALETTE.facade)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
