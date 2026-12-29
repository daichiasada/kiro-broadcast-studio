import { describe, expect, it } from 'vitest'
import { BUILDING_BOX, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, RESIDENTIAL_BOX, SKY_BOX, STREETS, VIEW, VISIT_SPOT, type Box, type Point, GROUND_BENCH, SIGN_BOX, TOWER_BOX, TREES, treeBox } from './layout'
import { facadeItems } from './facades'
import { groundBoxes } from './ground'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { PALETTE } from './palette'
import { BRIDGE, FOUNTAIN, LILY_PADS, PARK_AREA, PARK_BENCH, POND, POND_DRAWN, POND_RIM, REEDS, RIPPLES, parkBoxes, reedParts, parkSolidBoxes } from './park'
import { roofBoxes, skyBoxes } from './roofs'
import { HOMES_SIGN, sceneryBoxes } from './scenery'
import { signageBoxes } from './signage'
import { streetBoxes } from './street'
import { tilePropBoxes } from './tileprops'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

// Existing trees and bench, taken from the geometry TownGround draws (layout.ts).
const GROUND_PROPS: [string, Box][] = [
  ...TREES.map((t, i): [string, Box] => [`tree${i}`, treeBox(t)]),
  ['bench', GROUND_BENCH],
]

const all = parkBoxes()
const solid = parkSolidBoxes()

describe('park details', () => {
  it('has a pond with a bridge, lily pads, ripples, a fountain, reeds and a second bench', () => {
    expect(LILY_PADS.length).toBeGreaterThanOrEqual(2)
    expect(RIPPLES.length).toBeGreaterThanOrEqual(2)
    expect(REEDS.length).toBeGreaterThanOrEqual(2)
    expect(BRIDGE.w).toBeGreaterThan(0)
    expect(FOUNTAIN.w).toBeGreaterThan(0)
    expect(PARK_BENCH.w).toBeGreaterThan(0)
  })
  it('keeps every item inside the view box and the park area', () => {
    for (const { id, box } of all) {
      expect(inside(box, VIEW), id).toBe(true)
      expect(inside(box, PARK_AREA), `${id} / park`).toBe(true)
    }
  })
  it('keeps the bridge, pads and ripples on the pond, the bridge off the pads and ripples', () => {
    for (const b of [BRIDGE, ...LILY_PADS, ...RIPPLES]) expect(inside(b, POND)).toBe(true)
    for (const o of [...LILY_PADS, ...RIPPLES]) expect(overlap(BRIDGE, o)).toBe(false)
    for (let i = 0; i < LILY_PADS.length; i++) for (const r of RIPPLES) expect(overlap(LILY_PADS[i], r)).toBe(false)
    for (let i = 0; i < LILY_PADS.length; i++) for (let j = i + 1; j < LILY_PADS.length; j++) expect(overlap(LILY_PADS[i], LILY_PADS[j])).toBe(false)
  })
  it('stays off the buildings, the houses, the streets, the tower, the sign and the Homes sign', () => {
    const blocks: [string, Box][] = [
      ...Object.entries(BUILDING_BOX), ...Object.entries(HOUSE_BOX),
      ['residential', RESIDENTIAL_BOX], ['sky', SKY_BOX], ['tower', TOWER_BOX], ['on air sign', SIGN_BOX], ['homes sign', HOMES_SIGN.box],
      ...STREETS.map((s): [string, Box] => [s.id, s.box]),
    ]
    for (const { id, box } of all) for (const [bid, b] of blocks) expect(overlap(box, b), `${id} / ${bid}`).toBe(false)
  })
  it('stays off every Kiro hit box, visit point and the sky Kiro', () => {
    const skyCenter: Point = { x: SKY_BOX.x + SKY_BOX.w / 2, y: SKY_BOX.y + SKY_BOX.h / 2 }
    const pts = [...Object.values(KIRO_SPOT), ...Object.values(VISIT_SPOT).flat(), skyCenter]
    for (const { id, box } of all) for (const [i, p] of pts.entries()) expect(overlap(box, hitBox(p)), `${id} / kiro${i}`).toBe(false)
  })
  it('stays off the existing trees and bench', () => {
    for (const { id, box } of all) for (const [k, b] of GROUND_PROPS) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('stays off the other enrichments', () => {
    const others = [
      ...skyBoxes(), ...roofBoxes(), ...sceneryBoxes(), ...streetBoxes(), ...groundBoxes(), ...tilePropBoxes(), ...signageBoxes(),
      ...facadeItems().map((f, i) => ({ id: `facade${i}`, box: f.box })),
      ...(['agency', 'production'] as const).flatMap((k) => [{ id: `${k}-window`, box: interiorWindow(k) }, ...INTERIOR_PROPS[k].map((p, i) => ({ id: `${k}-prop${i}`, box: p.box }))]),
    ]
    for (const { id, box } of all) for (const o of others) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
  })
  it('counts the rim stroke in the drawn pond and keeps the reeds clear of it', () => {
    expect(POND_DRAWN.x).toBe(POND.x - POND_RIM / 2)
    expect(POND_DRAWN.x + POND_DRAWN.w).toBe(POND.x + POND.w + POND_RIM / 2)
    expect(POND_DRAWN.y + POND_DRAWN.h).toBe(POND.y + POND.h + POND_RIM / 2)
    expect(solid.find((s) => s.id === 'pond')?.box).toEqual(POND_DRAWN)
    for (const r of REEDS) expect(overlap(POND_DRAWN, r)).toBe(false)
  })
  it('draws every reed stalk and head inside its clump box, heads stepping down the stalks', () => {
    for (const r of REEDS) {
      const { heads, stalks } = reedParts(r)
      expect(heads).toHaveLength(3)
      expect(stalks).toHaveLength(3)
      for (const b of [...heads, ...stalks]) expect(inside(b, r), JSON.stringify(b)).toBe(true)
      for (let n = 1; n < heads.length; n++) expect(heads[n].y).toBeGreaterThan(heads[n - 1].y)
    }
  })
  it('keeps the solid items apart from each other', () => {
    for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) expect(overlap(solid[i].box, solid[j].box), `${solid[i].id}/${solid[j].id}`).toBe(false)
  })
})

describe('park colours', () => {
  it('are palette hex colours', () => {
    for (const c of Object.values(PALETTE.park)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
