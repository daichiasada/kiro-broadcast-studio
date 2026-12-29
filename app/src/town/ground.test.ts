import { describe, expect, it } from 'vitest'
import {
  ANTENNAS, BREAK_CORNER, BUILDING_BOX, CM_SHELF, DELIVERY, DOORS, FLOOR_BOX, FLOOR_PLATE, FLOOR_SLAB, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, MASTER_ROOM, PROGRAM_SHELF,
  RESIDENTIAL_BOX, SKY_BOX, STREETS, TOWER, VIEW, VISIT_SPOT, type Box, type Point,
} from './layout'
import { facadeItems } from './facades'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { PALETTE } from './palette'
import { roofBoxes } from './roofs'
import { sceneryBoxes } from './scenery'
import { FOOTPATHS, GRAVEL, KERBS, KERB_H, PEBBLES, SPECKLES, TUFTS, groundBoxes } from './ground'
import { streetBoxes } from './street'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

// Existing ground props of TownGround (trees, lamp posts, bench, park). Keep in step with TownBuildings.tsx.
const TREES: Point[] = [
  { x: 880, y: 330 }, { x: 960, y: 395 }, { x: 1040, y: 320 }, { x: 1150, y: 390 }, { x: 1120, y: 290 },
  { x: 810, y: 260 }, { x: 810, y: 460 }, { x: 310, y: 250 },
]
const GROUND_PROPS: [string, Box][] = [
  ...TREES.map((t, i): [string, Box] => [`tree${i}`, { x: t.x - 16, y: t.y - 20, w: 32, h: 38 }]),
  ...[100, 330, 560, 790, 1010].map((x, i): [string, Box] => [`old lamp${i}`, { x: x - 5, y: 617, w: 10, h: 38 }]),
  ['bench', { x: 990, y: 395, w: 70, h: 14 }],
  ['park', { x: 850, y: 250, w: 330, h: 190 }],
]
// The On air sign, the station name, the cutaway label cards and the service tiles with the title.
const SIGN: Box = { x: 585, y: 190, w: 230, h: 34 }
const STATION_NAME: Box = { x: 440, y: 232, w: 240, h: 26 }
const tower: Box = { x: TOWER.x - 14, y: TOWER.topY, w: 28, h: TOWER.baseY - TOWER.topY }
const labelCards: Box[] = [
  ...Object.values(FLOOR_BOX).map((b) => ({ x: b.x + 12, y: b.y + 10, w: 260, h: 46 })),
  ...(['agency', 'production'] as const).map((id) => ({ x: BUILDING_BOX[id].x + 12, y: BUILDING_BOX[id].y + 10, w: 210, h: 46 })),
]
const TILES_AND_TITLE: Box = { x: 0, y: 0, w: 1200, h: 172 }

const all = groundBoxes()

describe('ground details', () => {
  it('has tufts, speckles, two footpaths of several slabs, gravel patches and kerb lines', () => {
    expect(TUFTS.length).toBeGreaterThanOrEqual(20)
    expect(SPECKLES.length).toBeGreaterThanOrEqual(8)
    expect(FOOTPATHS.length).toBeGreaterThanOrEqual(2)
    for (const p of FOOTPATHS) expect(p.slabs.length, p.id).toBeGreaterThanOrEqual(4)
    expect(GRAVEL.length).toBeGreaterThanOrEqual(3)
    expect(KERBS.length).toBeGreaterThanOrEqual(2)
    for (const [fx, fy] of PEBBLES) { expect(fx).toBeGreaterThan(0); expect(fx).toBeLessThan(1); expect(fy).toBeGreaterThan(0); expect(fy).toBeLessThan(1) }
  })
  it('keeps the drawing light', () => {
    expect(all.length).toBeLessThan(120)
  })
  it('lies inside the view and below the sky, the service tiles and the title', () => {
    for (const { id, box } of all) {
      expect(inside(box, VIEW), id).toBe(true)
      expect(overlap(box, SKY_BOX), `${id} / sky`).toBe(false)
      expect(overlap(box, TILES_AND_TITLE), `${id} / tiles`).toBe(false)
    }
  })
  it('keeps every item off the buildings, the houses, the residential area, the tower, the sign and the station name', () => {
    const blocks: [string, Box][] = [
      ...Object.entries(BUILDING_BOX), ...Object.entries(HOUSE_BOX), ['residential', RESIDENTIAL_BOX], ['tower', tower], ['on air sign', SIGN], ['station name', STATION_NAME],
    ]
    for (const { id, box } of all) for (const [k, b] of blocks) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('keeps every item off the streets, and puts each kerb exactly on the main street edge', () => {
    for (const { id, box } of all) for (const s of STREETS) expect(overlap(box, s.box), `${id} / street ${s.id}`).toBe(false)
    const main = STREETS.find((s) => s.id === 'main')!.box
    const sides = STREETS.filter((s) => s.id !== 'main').map((s) => s.box)
    for (const k of KERBS) {
      expect(k.y + k.h === main.y || k.y === main.y + main.h, `kerb ${k.x},${k.y}`).toBe(true)
      expect(k.h).toBe(KERB_H)
      expect(k.x >= main.x && k.x + k.w <= main.x + main.w).toBe(true)
      for (const s of sides) expect(k.x + k.w <= s.x || k.x >= s.x + s.w, `kerb ${k.x} / side street`).toBe(true)
    }
    // Both sides of the main street are covered from end to end, apart from the side streets.
    const covered = (y: number) => KERBS.filter((k) => k.y === y).reduce((n, k) => n + k.w, 0)
    expect(covered(main.y - KERB_H)).toBe(main.w - sides.reduce((n, s) => n + s.w, 0))
    expect(covered(main.y + main.h)).toBe(main.w - sides.reduce((n, s) => n + s.w, 0))
  })
  it('lays every footpath as one straight row of separate slabs on free grass', () => {
    for (const p of FOOTPATHS) {
      expect(new Set(p.slabs.map((s) => s.y)).size, p.id).toBe(1)
      for (const s of p.slabs) for (const st of STREETS) expect(overlap(s, st.box), `${p.id} / street ${st.id}`).toBe(false)
    }
  })
  it('keeps every item off every Kiro hit box, visit point, door and delivery point', () => {
    const pts = [...Object.values(VISIT_SPOT).flat(), ...Object.values(DOORS), ...DELIVERY.agency, ...DELIVERY.production]
    for (const { id, box } of all) {
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${id} / ${slug}`).toBe(false)
      for (const p of pts) expect(pointIn(p, box), `${id} ${p.x},${p.y}`).toBe(false)
    }
  })
  it('keeps every item off the facades, the interiors, the station props, the cutaway label cards and the roof props', () => {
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
  it('keeps every item off the street props (#95)', () => {
    for (const { id, box } of all) for (const s of streetBoxes()) expect(overlap(box, s.box), `${id} / ${s.id}`).toBe(false)
  })
  it('keeps every item off the scenery: crosswalks, beds, lamps and the signpost', () => {
    for (const { id, box } of all) for (const s of sceneryBoxes()) expect(overlap(box, s.box), `${id} / ${s.id}`).toBe(false)
  })
  it('keeps every item off the existing trees, old lamps, bench and park', () => {
    for (const { id, box } of all) for (const [k, b] of GROUND_PROPS) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('keeps items apart from each other, so tufts never sit on a path or gravel', () => {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id} / ${all[j].id}`).toBe(false)
  })
})

describe('ground colours', () => {
  it('are palette hex colours', () => {
    for (const c of Object.values(PALETTE.groundDetails)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
