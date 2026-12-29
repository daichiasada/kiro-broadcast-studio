import { describe, expect, it } from 'vitest'
import { BUILDING_BOX, DELIVERY, DOORS, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, MAP_FONT, RESIDENTIAL_BOX, SKY_BOX, STREETS, TOWER, VIEW, VISIT_SPOT, type Box, type Point } from './layout'
import { BED_FLOWERS, CROSSWALKS, FLOWER_BEDS, HOMES_SIGN, SCENERY_LAMPS, lampBox, sceneryBoxes } from './scenery'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })
const around = (p: Point, r: number): Box => ({ x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r })

// Existing ground props of TownGround (trees, lamp posts, bench, park), as boxes. Keep in step with TownBuildings.tsx.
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
// The On air sign above the station roof.
const ON_AIR_SIGN: Box = { x: 585, y: 190, w: 230, h: 34 }
const towerBox: Box = { x: TOWER.x - 10, y: TOWER.topY, w: 20, h: TOWER.baseY - TOWER.topY }

const all = sceneryBoxes()
const solid = (id: string) => !id.startsWith('crosswalk')

describe('town scenery', () => {
  it('has crosswalks, flower beds, lamps and a sign', () => {
    expect(CROSSWALKS.length).toBeGreaterThanOrEqual(3)
    expect(FLOWER_BEDS.length).toBeGreaterThanOrEqual(4)
    expect(SCENERY_LAMPS.length).toBeGreaterThanOrEqual(2)
    expect(HOMES_SIGN.text.length).toBeGreaterThan(0)
    expect(BED_FLOWERS).toBeGreaterThan(0)
  })
  it('lies inside the view', () => {
    for (const { id, box } of all) expect(inside(box, VIEW), id).toBe(true)
  })
  it('puts every crosswalk fully on a street', () => {
    CROSSWALKS.forEach((c, i) => {
      expect(STREETS.some((s) => inside(c.box, s.box)), `crosswalk${i}`).toBe(true)
    })
  })
  it('keeps crosswalks off the doors and the delivery corners', () => {
    const pts = [...Object.values(DOORS), ...DELIVERY.agency, ...DELIVERY.production]
    CROSSWALKS.forEach((c, i) => {
      for (const p of pts) expect(pointIn(p, c.box), `crosswalk${i} ${p.x},${p.y}`).toBe(false)
    })
  })
  it('keeps crosswalks apart', () => {
    for (let i = 0; i < CROSSWALKS.length; i++) for (let j = i + 1; j < CROSSWALKS.length; j++) expect(overlap(CROSSWALKS[i].box, CROSSWALKS[j].box)).toBe(false)
  })
  it('keeps solid props off the streets, the buildings, the houses, the residential area and the sky', () => {
    const blocks: [string, Box][] = [...Object.entries(BUILDING_BOX), ...Object.entries(HOUSE_BOX), ['residential', RESIDENTIAL_BOX], ['sky', SKY_BOX], ['tower', towerBox], ['on air sign', ON_AIR_SIGN]]
    for (const { id, box } of all.filter((p) => solid(p.id))) {
      for (const [bid, b] of blocks) expect(overlap(box, b), `${id} / ${bid}`).toBe(false)
      for (const s of STREETS) expect(overlap(box, s.box), `${id} / ${s.id}`).toBe(false)
    }
  })
  it('keeps every prop clear of every Kiro hit box and visit point', () => {
    const hits = Object.entries(KIRO_SPOT).map(([k, p]): [string, Box] => [k, hitBox(p)])
    const visits = Object.values(VISIT_SPOT).flat().map((p, i): [string, Box] => [`visit${i}`, around(p, 1)])
    for (const { id, box } of all) for (const [k, b] of [...hits, ...visits]) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('keeps solid props clear of the trees, old lamps, bench and park', () => {
    for (const { id, box } of all.filter((p) => solid(p.id))) for (const [k, b] of GROUND_PROPS) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('keeps solid props apart from each other', () => {
    const s = all.filter((p) => solid(p.id))
    for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) expect(overlap(s[i].box, s[j].box), `${s[i].id} / ${s[j].id}`).toBe(false)
  })
  it('keeps lamps next to a street and flower beds wider than they are tall', () => {
    for (const l of SCENERY_LAMPS) expect(STREETS.some((s) => Math.abs(l.x - (s.box.x + s.box.w / 2)) <= 40 && l.y >= s.box.y && l.y <= s.box.y + s.box.h), `${l.x},${l.y}`).toBe(true)
    for (const b of FLOWER_BEDS) expect(b.w).toBeGreaterThan(b.h)
    expect(lampBox({ x: 100, y: 100 }).y).toBeLessThan(100)
  })
  it('fits the sign text at the map font size', () => {
    expect(HOMES_SIGN.box.w).toBeGreaterThanOrEqual(HOMES_SIGN.text.length * MAP_FONT * 0.7)
    expect(HOMES_SIGN.box.h).toBeGreaterThanOrEqual(MAP_FONT + 4)
  })
})
