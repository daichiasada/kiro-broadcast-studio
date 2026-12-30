import { describe, expect, it } from 'vitest'
import { ANTENNAS, BUILDING_BOX, DELIVERY, DOORS, CM_SHELF, PROGRAM_SHELF, HOUSE_BOX, KIRO_SPOT, SKY_BOX, STREETS, VIEW, VISIT_SPOT, type Box, type Point, GROUND_BENCH, SIGN_BOX, TOWER_BOX, TREES, treeBox, hitBox } from './layout'
import { facadeItems } from './facades'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { PALETTE } from './palette'
import { PLANTS, plantBoxes, potHeight } from './plants'
import { SIZE } from './style'
import { parkBoxes } from './park'
import { roofBoxes, skyBoxes } from './roofs'
import { HOMES_SIGN, sceneryBoxes } from './scenery'
import { streetBoxes } from './street'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

// Existing trees and bench, taken from the geometry TownGround draws (layout.ts).
const GROUND_PROPS: [string, Box][] = [
  ...TREES.map((t, i): [string, Box] => [`tree${i}`, treeBox(t)]),
  ['bench', GROUND_BENCH],
]

const all = plantBoxes()

describe('plants', () => {
  it('has one pot beside the door of each company building', () => {
    expect(PLANTS).toHaveLength(2)
    for (const p of PLANTS) expect([p.box.w, p.box.h]).toEqual([SIZE.plant.w, SIZE.plant.h])
    const doors = [DOORS.agency, DOORS.production]
    doors.forEach((d, i) => expect(Math.abs(PLANTS[i].box.y + PLANTS[i].box.h / 2 - d.y), `door${i}`).toBeLessThanOrEqual(30))
  })
  it('keeps every item inside the view box', () => {
    for (const { id, box } of all) expect(inside(box, VIEW), id).toBe(true)
  })
  it('has a clay pot lower than its box', () => {
    for (const p of PLANTS) expect(potHeight(p.box)).toBeLessThan(p.box.h)
  })
  it('stays off the buildings, the houses, the streets, the tower, the sign and the Homes sign', () => {
    const blocks: [string, Box][] = [
      ...Object.entries(BUILDING_BOX), ...Object.entries(HOUSE_BOX),
      ['sky', SKY_BOX], ['tower', TOWER_BOX], ['on air sign', SIGN_BOX], ['homes sign', HOMES_SIGN.box],
      ...STREETS.map((s): [string, Box] => [s.id, s.box]),
    ]
    for (const { id, box } of all) for (const [bid, b] of blocks) expect(overlap(box, b), `${id} / ${bid}`).toBe(false)
  })
  it('stays off the house antennas', () => {
    for (const { id, box } of all) for (const [k, a] of Object.entries(ANTENNAS)) expect(overlap(box, { x: a.x - 12, y: a.y - 10, w: 24, h: 30 }), `${id} / ${k}`).toBe(false)
  })
  it('stays off every Kiro hit box, visit point and the sky Kiro', () => {
    const skyCenter: Point = { x: SKY_BOX.x + SKY_BOX.w / 2, y: SKY_BOX.y + SKY_BOX.h / 2 }
    const pts = [...Object.values(KIRO_SPOT), ...Object.values(VISIT_SPOT).flat(), skyCenter]
    for (const { id, box } of all) for (const [i, p] of pts.entries()) expect(overlap(box, hitBox(p)), `${id} / kiro${i}`).toBe(false)
  })
  it('stays off the delivery routes of the tapes and the doors', () => {
    const legs: Box[] = [
      ...Object.values(DELIVERY).flatMap((pts) => pts.slice(1).map((p, i) => ({ x: Math.min(p.x, pts[i].x) - 1, y: Math.min(p.y, pts[i].y) - 1, w: Math.abs(p.x - pts[i].x) + 2, h: Math.abs(p.y - pts[i].y) + 2 }))),
      { x: DOORS.station.x, y: CM_SHELF.y - 10, w: 20, h: 20 },
      { x: DOORS.station.x, y: PROGRAM_SHELF.y - 10, w: 20, h: 20 },
    ]
    for (const { id, box } of all) for (const [i, l] of legs.entries()) expect(overlap(box, l), `${id} / leg${i}`).toBe(false)
  })
  it('stays off the existing trees and bench', () => {
    for (const { id, box } of all) for (const [k, b] of GROUND_PROPS) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('stays off the other enrichments, including the park and the signs', () => {
    const others = [
      ...skyBoxes(), ...roofBoxes(), ...sceneryBoxes(), ...streetBoxes(), ...parkBoxes(),
      ...facadeItems().map((f, i) => ({ id: `facade${i}`, box: f.box })),
      ...(['agency', 'production'] as const).flatMap((k) => [{ id: `${k}-window`, box: interiorWindow(k) }, ...INTERIOR_PROPS[k].map((p, i) => ({ id: `${k}-prop${i}`, box: p.box }))]),
    ]
    for (const { id, box } of all) for (const o of others) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
  })
  it('keeps the items apart from each other', () => {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
})

describe('plant colours', () => {
  it('are palette hex colours', () => {
    const f = PALETTE.plants
    for (const c of [f.shrub, f.pot]) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
