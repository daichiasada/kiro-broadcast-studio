import { describe, expect, it } from 'vitest'
import { ANTENNAS, BREAK_CORNER, BUILDING_BOX, CM_SHELF, DELIVERY, DOORS, FLOOR_BOX, FLOOR_PLATE, FLOOR_SLAB, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, MASTER_ROOM, PROGRAM_SHELF, RESIDENTIAL_BOX, SKY_BOX, STREETS, VIEW, VISIT_SPOT, type Box, type Point, GROUND_BENCH, GROUND_PARK, LAMPS, SIGN_BOX, TOWER_BOX, TREES, groundLampBox, treeBox } from './layout'
import { facadeItems } from './facades'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { PALETTE } from './palette'
import { roofBoxes } from './roofs'
import { sceneryBoxes } from './scenery'
import { BUS_STOP, FENCES, STREET_BENCHES, STREET_TREES, TRASH_CANS, streetBoxes } from './street'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

// Existing ground props of TownGround (trees, lamp posts, bench, park). Read from layout.ts, the values TownGround draws.
const GROUND_PROPS: [string, Box][] = [
  ...TREES.map((t, i): [string, Box] => [`tree${i}`, treeBox(t)]),
  ...LAMPS.map((l, i): [string, Box] => [`old lamp${i}`, groundLampBox(l)]),
  ['bench', GROUND_BENCH],
  ['park', GROUND_PARK],
]
// The On air sign, the station name, the cutaway label cards and the service tiles with the title.
const STATION_NAME: Box = { x: 440, y: 232, w: 240, h: 26 }
const tower = TOWER_BOX
const labelCards: Box[] = [
  ...Object.values(FLOOR_BOX).map((b) => ({ x: b.x + 12, y: b.y + 10, w: 260, h: 46 })),
  ...(['agency', 'production'] as const).map((id) => ({ x: BUILDING_BOX[id].x + 12, y: BUILDING_BOX[id].y + 10, w: 210, h: 46 })),
]
const TILES_AND_TITLE: Box = { x: 0, y: 0, w: 1200, h: 172 }

const all = streetBoxes()

describe('street details', () => {
  it('has a bus stop, benches, trash cans, fences and street trees', () => {
    expect(BUS_STOP.shelter.w).toBeGreaterThan(0)
    expect(BUS_STOP.signPlate.w).toBeGreaterThan(0)
    expect(STREET_BENCHES.length).toBeGreaterThanOrEqual(3)
    expect(TRASH_CANS.length).toBeGreaterThanOrEqual(3)
    expect(FENCES.length).toBeGreaterThanOrEqual(2)
    expect(STREET_TREES.length).toBeGreaterThanOrEqual(3)
    for (const f of FENCES) expect(f.posts).toBeGreaterThanOrEqual(2)
  })
  it('lies inside the view and below the sky, the service tiles and the title', () => {
    for (const { id, box } of all) {
      expect(inside(box, VIEW), id).toBe(true)
      expect(overlap(box, SKY_BOX), `${id} / sky`).toBe(false)
      expect(overlap(box, TILES_AND_TITLE), `${id} / tiles`).toBe(false)
    }
  })
  it('keeps the bus stop parts together', () => {
    const { shelter, roof, bench, sign, signPlate } = BUS_STOP
    expect(inside(roof, shelter)).toBe(true)
    expect(inside(bench, shelter)).toBe(true)
    expect(inside(signPlate, { x: sign.x - 4, y: sign.y, w: sign.w + 8, h: sign.h })).toBe(true)
  })
  it('keeps every prop off the buildings, the houses, the residential area, the streets, the tower, the sign and the station name', () => {
    const blocks: [string, Box][] = [
      ...Object.entries(BUILDING_BOX), ...Object.entries(HOUSE_BOX), ['residential', RESIDENTIAL_BOX], ['tower', tower], ['on air sign', SIGN_BOX], ['station name', STATION_NAME],
      ...STREETS.map((s): [string, Box] => [`street ${s.id}`, s.box]),
    ]
    for (const { id, box } of all) for (const [k, b] of blocks) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('keeps every prop off every Kiro hit box, visit point, door and delivery point', () => {
    const pts = [...Object.values(VISIT_SPOT).flat(), ...Object.values(DOORS), ...DELIVERY.agency, ...DELIVERY.production]
    for (const { id, box } of all) {
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${id} / ${slug}`).toBe(false)
      for (const p of pts) expect(pointIn(p, box), `${id} ${p.x},${p.y}`).toBe(false)
    }
  })
  it('keeps every prop off the facades, the interiors, the station props, the cutaway label cards and the roof props', () => {
    const others: Box[] = [
      ...facadeItems().map((f) => f.box),
      ...(['agency', 'production'] as const).flatMap((c) => [interiorWindow(c), ...INTERIOR_PROPS[c].map((p) => p.box)]),
      MASTER_ROOM.desk, MASTER_ROOM.monitors, MASTER_ROOM.lamp, ...Object.values(BREAK_CORNER),
      ...Object.values(FLOOR_PLATE).map((p) => p.box), ...Object.values(FLOOR_SLAB), CM_SHELF.rack, PROGRAM_SHELF.rack,
      ...labelCards, ...roofBoxes().map((r) => r.box),
    ]
    for (const { id, box } of all) {
      for (const o of others) expect(overlap(box, o), id).toBe(false)
      for (const a of Object.values(ANTENNAS)) expect(pointIn(a, box), `${id} / antenna`).toBe(false)
    }
  })
  it('keeps every prop off the scenery: crosswalks, beds, lamps and the signpost', () => {
    for (const { id, box } of all) for (const s of sceneryBoxes()) expect(overlap(box, s.box), `${id} / ${s.id}`).toBe(false)
  })
  it('keeps every prop off the existing trees, old lamps, bench and park', () => {
    for (const { id, box } of all) for (const [k, b] of GROUND_PROPS) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('keeps props apart from each other', () => {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id} / ${all[j].id}`).toBe(false)
  })
})

describe('street colours', () => {
  it('are palette hex colours', () => {
    for (const c of Object.values(PALETTE.streetProps)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
