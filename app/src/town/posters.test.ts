import { describe, expect, it } from 'vitest'
import { BUILDING_BOX, DELIVERY, DOORS, CM_SHELF, PROGRAM_SHELF, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, RESIDENTIAL_BOX, SKY_BOX, STREETS, TOWER, VIEW, VISIT_SPOT, type Box, type Point } from './layout'
import { facadeItems } from './facades'
import { groundBoxes } from './ground'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { PALETTE } from './palette'
import { flagBoxes } from './flags'
import { CLOCK_HANDS, WALL_ITEMS, handEnd, posterBoxes, posterStar } from './posters'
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

const all = posterBoxes()

describe('wall posters', () => {
  it('has posters, notice boards and clocks', () => {
    for (const k of ['poster', 'board', 'clock']) expect(WALL_ITEMS.filter((w) => w.kind === k).length, k).toBeGreaterThanOrEqual(2)
  })
  it('keeps every item inside the view box', () => {
    for (const { id, box } of all) expect(inside(box, VIEW), id).toBe(true)
  })
  it('keeps clock hands and poster stars inside their box', () => {
    for (const w of WALL_ITEMS) {
      if (w.kind === 'clock') for (const h of Object.values(CLOCK_HANDS)) expect(inside({ ...handEnd(w.box, h), w: 0, h: 0 }, w.box)).toBe(true)
      if (w.kind === 'poster' && w.design === 'stars') for (const p of posterStar(w.box)) expect(inside({ x: p.x, y: p.y, w: 0, h: 0 }, w.box)).toBe(true)
    }
  })
  it('stays off the buildings, the houses, the streets, the tower, the sign and the Homes sign', () => {
    const blocks: [string, Box][] = [
      ...Object.entries(BUILDING_BOX), ...Object.entries(HOUSE_BOX),
      ['residential', RESIDENTIAL_BOX], ['sky', SKY_BOX], ['tower', TOWER_BOX], ['on air sign', SIGN], ['homes sign', HOMES_SIGN.box],
      ...STREETS.map((s): [string, Box] => [s.id, s.box]),
    ]
    for (const { id, box } of all) for (const [bid, b] of blocks) {
      // Wall items hang on the outer strips of the two company buildings; they must stay off their glass and labels.
      if (bid === 'agency' || bid === 'production') continue
      expect(overlap(box, b), `${id} / ${bid}`).toBe(false)
    }
  })
  it('hangs only on the thin outer strips of the company buildings, off the glass, label and cutaway card', () => {
    for (const k of ['agency', 'production'] as const) {
      const b = BUILDING_BOX[k]
      const glass = interiorWindow(k)
      const label: Box = { x: b.x, y: b.y, w: b.w, h: 40 }
      for (const { id, box } of all) {
        if (!inside(box, b)) continue
        expect(overlap(box, glass), `${id} / ${k} glass`).toBe(false)
        expect(overlap(box, label), `${id} / ${k} label`).toBe(false)
        expect(box.x + box.w <= glass.x || box.x >= glass.x + glass.w, id).toBe(true)
      }
    }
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
  it('stays off the other enrichments, including the flags, the park and the signage', () => {
    const others = [
      ...skyBoxes(), ...roofBoxes(), ...sceneryBoxes(), ...streetBoxes(), ...groundBoxes(), ...tilePropBoxes(), ...signageBoxes(), ...parkBoxes(), ...flagBoxes(),
      { id: 'park-area', box: PARK_AREA },
      ...facadeItems().map((f, i) => ({ id: `facade${i}`, box: f.box })),
      ...(['agency', 'production'] as const).flatMap((k) => [{ id: `${k}-window`, box: interiorWindow(k) }, ...INTERIOR_PROPS[k].map((p, i) => ({ id: `${k}-prop${i}`, box: p.box }))]),
    ]
    for (const { id, box } of all) for (const o of others) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
  })
  it('keeps the items apart from each other', () => {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
})

describe('poster colours', () => {
  it('are palette hex colours', () => {
    const f = PALETTE.posters
    for (const c of [f.bar, f.star, f.frame, f.cork, f.corkEdge, f.pin, f.clockFace, f.clockRim, f.hand, ...f.papers, ...f.notes]) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
