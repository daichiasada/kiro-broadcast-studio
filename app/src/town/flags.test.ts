import { describe, expect, it } from 'vitest'
import { BUILDING_BOX, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, RESIDENTIAL_BOX, SKY_BOX, STREETS, TOWER, VIEW, VISIT_SPOT, type Box, type Point } from './layout'
import { facadeItems } from './facades'
import { groundBoxes } from './ground'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { PALETTE } from './palette'
import { BANNER, BANNER_POLE, BUNTING, FLAG_H, FLAG_POLES, FLAG_W, PENNANT_H, PENNANT_W, flagBoxes, pennantTriangles, poleX } from './flags'
import { PARK_AREA, parkBoxes } from './park'
import { roofBoxes, skyBoxes } from './roofs'
import { HOMES_SIGN, sceneryBoxes } from './scenery'
import { signageBoxes } from './signage'
import { streetBoxes } from './street'
import { tilePropBoxes } from './tileprops'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

// Geometry drawn elsewhere, copied here so this module stays clear of it (keep in step with TownBuildings.tsx).
const SIGN: Box = { x: 585, y: 190, w: 230, h: 34 }
const TOWER_BOX: Box = { x: TOWER.x - 14, y: TOWER.topY, w: 28, h: TOWER.baseY - TOWER.topY }
const TREES: Point[] = [
  { x: 880, y: 330 }, { x: 960, y: 395 }, { x: 1040, y: 320 }, { x: 1150, y: 390 }, { x: 1120, y: 290 },
  { x: 810, y: 260 }, { x: 810, y: 460 }, { x: 310, y: 250 },
]
const GROUND_PROPS: [string, Box][] = [
  ...TREES.map((t, i): [string, Box] => [`tree${i}`, { x: t.x - 16, y: t.y - 20, w: 32, h: 38 }]),
  ['bench', { x: 990, y: 395, w: 70, h: 14 }],
]

const all = flagBoxes()

describe('flags and bunting', () => {
  it('has bunting, flag poles beside the buildings and a banner pole', () => {
    expect(BUNTING.length).toBeGreaterThanOrEqual(1)
    expect(FLAG_POLES.length).toBeGreaterThanOrEqual(3)
    expect(BANNER_POLE.h).toBeGreaterThan(0)
  })
  it('keeps every item inside the view box', () => {
    for (const { id, box } of all) expect(inside(box, VIEW), id).toBe(true)
  })
  it('keeps every pennant, flag and the banner cloth inside the box of its item', () => {
    for (const b of BUNTING) {
      const tris = pennantTriangles(b)
      expect(tris.length).toBe(b.pennants)
      for (const tri of tris) for (const p of tri) expect(inside({ x: p.x, y: p.y, w: 0, h: 0 }, b.box)).toBe(true)
      for (let i = 1; i < tris.length; i++) expect(tris[i][0].x).toBeGreaterThanOrEqual(tris[i - 1][1].x)
      expect(PENNANT_W).toBeGreaterThan(0)
      expect(PENNANT_H).toBeGreaterThan(0)
    }
    for (const p of FLAG_POLES) expect(inside({ x: poleX(p), y: p.box.y, w: FLAG_W, h: FLAG_H }, p.box)).toBe(true)
    expect(inside({ x: BANNER_POLE.x + 3, y: BANNER_POLE.y + 3, w: BANNER.w, h: BANNER.h }, BANNER_POLE)).toBe(true)
  })
  it('stays off the buildings, the houses, the streets, the tower, the sign and the Homes sign', () => {
    const blocks: [string, Box][] = [
      ...Object.entries(BUILDING_BOX), ...Object.entries(HOUSE_BOX),
      ['residential', RESIDENTIAL_BOX], ['sky', SKY_BOX], ['tower', TOWER_BOX], ['on air sign', SIGN], ['homes sign', HOMES_SIGN.box],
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
  it('stays off the other enrichments, including the park and the signage', () => {
    const others = [
      ...skyBoxes(), ...roofBoxes(), ...sceneryBoxes(), ...streetBoxes(), ...groundBoxes(), ...tilePropBoxes(), ...signageBoxes(), ...parkBoxes(),
      { id: 'park-area', box: PARK_AREA },
      ...facadeItems().map((f, i) => ({ id: `facade${i}`, box: f.box })),
      ...(['agency', 'production'] as const).flatMap((k) => [{ id: `${k}-window`, box: interiorWindow(k) }, ...INTERIOR_PROPS[k].map((p, i) => ({ id: `${k}-prop${i}`, box: p.box }))]),
    ]
    for (const { id, box } of all) for (const o of others) {
      if (id === 'banner-pole' && o.id === 'park-area') continue
      expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
    }
  })
  it('keeps the items apart from each other', () => {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
})

describe('flags colours', () => {
  it('are palette hex colours', () => {
    const f = PALETTE.flags
    for (const c of [f.pole, f.string, f.banner, f.bannerTrim, ...f.pennants, ...f.flags]) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
