import { describe, expect, it } from 'vitest'
import { ANTENNAS, BREAK_CORNER, BUILDING_BOX, CM_SHELF, DELIVERY, DOORS, FLOOR_PLATE, FLOOR_SLAB, HOUSE_BOX, KIRO_SPOT, MASTER_ROOM, PROGRAM_SHELF, RESIDENTIAL_BOX, SKY_BOX, STREETS, VIEW, VISIT_SPOT, type Box, type Point, GROUND_BENCH, GROUND_PARK, LAMPS, SIGN_BOX, TOWER_BOX, TREES, groundLampBox, treeBox, STATION_NAME_BOX, labelCards, TILE_ROW, hitBox } from './layout'
import { facadeItems } from './facades'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { roofBoxes } from './roofs'
import { sceneryBoxes } from './scenery'
import { STREET_TREES, streetBoxes } from './street'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h

// Existing ground props of TownGround (trees, lamp posts, bench, park). Read from layout.ts, the values TownGround draws.
const GROUND_PROPS: [string, Box][] = [
  ...TREES.map((t, i): [string, Box] => [`tree${i}`, treeBox(t)]),
  ...LAMPS.map((l, i): [string, Box] => [`old lamp${i}`, groundLampBox(l)]),
  ['bench', GROUND_BENCH],
  ['park', GROUND_PARK],
]
// The On air sign, the station name, the cutaway label cards and the service tiles with the title.
const STATION_NAME = STATION_NAME_BOX
const tower = TOWER_BOX
const cards = labelCards()
const TILES_AND_TITLE: Box = { x: 0, y: 0, w: VIEW.w, h: TILE_ROW.y + TILE_ROW.h }

const all = streetBoxes()

describe('street details', () => {
  it('has two street trees, one beside each company building, and no bus stop, benches, bins or fences', () => {
    expect(STREET_TREES).toHaveLength(2)
    expect(all.map((b) => b.id)).toEqual(['tree0', 'tree1'])
  })
  it('lies inside the view and below the sky, the service tiles and the title', () => {
    for (const { id, box } of all) {
      expect(inside(box, VIEW), id).toBe(true)
      expect(overlap(box, SKY_BOX), `${id} / sky`).toBe(false)
      expect(overlap(box, TILES_AND_TITLE), `${id} / tiles`).toBe(false)
    }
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
      ...cards, ...roofBoxes().map((r) => r.box),
    ]
    for (const { id, box } of all) {
      for (const o of others) expect(overlap(box, o), id).toBe(false)
      for (const a of Object.values(ANTENNAS)) expect(pointIn(a, box), `${id} / antenna`).toBe(false)
    }
  })
  it('keeps every prop off the scenery: crosswalks, lamps and the signpost', () => {
    for (const { id, box } of all) for (const s of sceneryBoxes()) expect(overlap(box, s.box), `${id} / ${s.id}`).toBe(false)
  })
  it('keeps every prop off the existing trees, old lamps, bench and park', () => {
    for (const { id, box } of all) for (const [k, b] of GROUND_PROPS) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('keeps props apart from each other', () => {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id} / ${all[j].id}`).toBe(false)
  })
})
