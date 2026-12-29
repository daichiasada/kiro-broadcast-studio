import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BUILDING_BOX, HOUSE_BOX, KIRO_SPOT, RESIDENTIAL_BOX, SKY_BOX, STREETS, TOWER_BOX, VIEW, VISIT_SPOT, GROUND_BENCH, SIGN_BOX, TREES, treeBox, hitBox, type Box, type Point } from './layout'
import { PALETTE } from './palette'
import { BRIDGE, FOUNTAIN, PARK_AREA, POND_DRAWN } from './park'
import { BLANKET, LOTUS, PATH_POINTS, RING, STONES, STUMPS, SIGNPOST, parkExtraBoxes, parkExtraGroundBoxes, parkExtraSolidBoxes, pathSegments, ringStrips } from './parkextra'
import { HOMES_SIGN } from './scenery'
import { allDecorationBoxes } from './allBoxes.testkit'
import { POND } from './park'

const inside = (i: Box, o: Box) => i.x >= o.x && i.y >= o.y && i.x + i.w <= o.x + o.w && i.y + i.h <= o.y + o.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

const all = parkExtraBoxes()
const ground = parkExtraGroundBoxes()
const solid = parkExtraSolidBoxes()
const GROUND_PROPS: [string, Box][] = [...TREES.map((t, i): [string, Box] => [`tree${i}`, treeBox(t)]), ['bench', GROUND_BENCH]]

describe('park extras', () => {
  it('has every kind', () => {
    expect(LOTUS.length).toBeGreaterThanOrEqual(2)
    expect(STONES.length).toBeGreaterThanOrEqual(2)
    expect(STUMPS.length).toBeGreaterThanOrEqual(2)
    expect(PATH_POINTS.length).toBeGreaterThanOrEqual(4)
    expect(BLANKET.w).toBeGreaterThan(0)
    expect(SIGNPOST.w).toBeGreaterThan(0)
  })
  it('keeps every box inside the view and the park area', () => {
    for (const { id, box } of all) {
      expect(inside(box, VIEW), id).toBe(true)
      expect(inside(box, PARK_AREA), `${id} / park`).toBe(true)
    }
  })
  it('puts the lotus flowers on the pond and clear of the bridge, the ground items off the water', () => {
    for (const l of LOTUS) { expect(inside(l, POND)).toBe(true); expect(overlap(l, BRIDGE)).toBe(false) }
    for (const { id, box } of [...ground, ...solid.filter((s) => !s.id.startsWith('lotus'))]) expect(overlap(box, POND_DRAWN), id).toBe(false)
  })
  it('winds: the footpath changes direction and its boxes chain end to end', () => {
    const dirs = PATH_POINTS.slice(1).map(([x, y], i) => Math.sign(x - PATH_POINTS[i][0]) * 10 + Math.sign(y - PATH_POINTS[i][1]))
    expect(new Set(dirs).size).toBeGreaterThan(1)
    const boxes = pathSegments()
    for (let i = 1; i < boxes.length; i++) expect(overlap(boxes[i - 1], boxes[i]) || boxes[i - 1].x + boxes[i - 1].w === boxes[i].x, `segment ${i}`).toBe(true)
  })
  it('wraps the paving ring round the fountain without covering it', () => {
    expect(inside(FOUNTAIN, RING)).toBe(true)
    for (const s of ringStrips()) { expect(overlap(s, FOUNTAIN)).toBe(false); expect(inside(s, RING)).toBe(true) }
  })
  it('stays off the buildings, houses, streets, tower, signs and every Kiro hit box', () => {
    const blocks: [string, Box][] = [
      ...Object.entries(BUILDING_BOX), ...Object.entries(HOUSE_BOX), ['residential', RESIDENTIAL_BOX], ['sky', SKY_BOX], ['tower', TOWER_BOX],
      ['on air', SIGN_BOX], ['homes sign', HOMES_SIGN.box], ...STREETS.map((s): [string, Box] => [s.id, s.box]),
    ]
    const skyCenter: Point = { x: SKY_BOX.x + SKY_BOX.w / 2, y: SKY_BOX.y + SKY_BOX.h / 2 }
    const pts = [...Object.values(KIRO_SPOT), ...Object.values(VISIT_SPOT).flat(), skyCenter]
    for (const { id, box } of all) {
      for (const [n, b] of blocks) expect(overlap(box, b), `${id}/${n}`).toBe(false)
      for (const [i, p] of pts.entries()) expect(overlap(box, hitBox(p)), `${id}/kiro${i}`).toBe(false)
    }
  })
  it('stays off the existing trees and bench', () => {
    for (const { id, box } of all) for (const [k, b] of GROUND_PROPS) expect(overlap(box, b), `${id}/${k}`).toBe(false)
  })
  it('keeps the solid items off every other decoration (park, flags, paw prints included) and off the ground-level items', () => {
    const others = allDecorationBoxes(['parkextra'])
    // The lotus flowers float on the pond, so the pond itself is the one box they may overlap.
    for (const { id, box } of solid) for (const o of others) if (!(id.startsWith('lotus') && o.id === 'park:pond')) expect(overlap(box, o.box), `${id}/${o.id}`).toBe(false)
    for (const a of solid) for (const g of ground) expect(overlap(a.box, g.box), `${a.id}/${g.id}`).toBe(false)
    for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) expect(overlap(solid[i].box, solid[j].box), `${solid[i].id}/${solid[j].id}`).toBe(false)
  })
  it('lets the ground-level items overlap only the ground module, and checks them against every other module', () => {
    const others = allDecorationBoxes(['parkextra', 'ground'])
    for (const { id, box } of ground) for (const o of others) expect(overlap(box, o.box), `${id}/${o.id}`).toBe(false)
    const groundModule = allDecorationBoxes().filter((b) => b.id.startsWith('ground:'))
    for (const { id, box } of ground) for (const o of groundModule) expect(overlap(box, o.box), `${id}/${o.id}`).toBe(false)
  })
  it('draws the ground-level items right after the ground, before the scenery and every park item', () => {
    const src = readFileSync(new URL('../components/Town.tsx', import.meta.url), 'utf8')
    const at = (s: string) => src.indexOf(s)
    expect(at('<TownParkGround />')).toBeGreaterThan(at('<TownGround />'))
    expect(at('<TownParkGround />')).toBeLessThan(at('<TownScenery />'))
    expect(at('<TownParkExtra />')).toBeGreaterThan(at('<TownPark />'))
  })
  it('uses palette hex colours', () => {
    for (const c of Object.values(PALETTE.parkExtra)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
