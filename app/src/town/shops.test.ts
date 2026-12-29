import { describe, expect, it } from 'vitest'
import { BUILDING_BOX, DELIVERY, DOORS, KIRO_HIT, KIRO_SPOT, STREETS, TOWER_BOX, VISIT_SPOT, type Box, type Point } from './layout'
import { allDecorationBoxes } from './allBoxes.testkit'
import { FACADES } from './facades'
import { PALETTE } from './palette'
import { BOX_GAP, BOX_H, FLOWERS, FLOWER_R, SIGN_H, SIGN_W, STREET_SIGNS, WINDOW_BOXES, shopBoxes } from './shops'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

const all = shopBoxes()
// Window frames reach half their stroke (2) past the window box; the shape of the door is its box.
const frame = (b: Box): Box => ({ x: b.x - 1, y: b.y - 1, w: b.w + 2, h: b.h + 2 })

describe('shop fronts', () => {
  it('has window boxes on both company buildings and at least one sign', () => {
    expect(WINDOW_BOXES.length).toBeGreaterThanOrEqual(6)
    expect(STREET_SIGNS.length).toBeGreaterThanOrEqual(1)
  })
  it('keeps every window box inside its own building, under the window frame', () => {
    for (const { building, window, box } of WINDOW_BOXES) {
      expect(inside(box, BUILDING_BOX[building]), building).toBe(true)
      const win = FACADES[building].windows[window].box
      expect(box.y - (win.y + win.h + 1)).toBe(BOX_GAP)
    }
  })
  it('keeps the flower dots and the sign shapes inside their boxes', () => {
    for (const { box } of WINDOW_BOXES) {
      expect(box.h).toBe(BOX_H)
      expect(FLOWERS * 2 * FLOWER_R).toBeLessThanOrEqual(box.w)
      expect(2 * FLOWER_R).toBeLessThanOrEqual(box.h)
    }
    for (const b of STREET_SIGNS) { expect(b.w).toBe(SIGN_W); expect(b.h).toBe(SIGN_H) }
  })
  it('keeps every window box off the windows, doors and awnings of the facades', () => {
    for (const { building, box } of WINDOW_BOXES) {
      for (const win of FACADES[building].windows) expect(overlap(box, frame(win.box)), `${building} window`).toBe(false)
      for (const d of FACADES[building].doors) expect(overlap(box, d), `${building} door`).toBe(false)
      for (const a of FACADES[building].awnings) expect(overlap(box, frame(a.box)), `${building} awning`).toBe(false)
    }
  })
  it('stays off the Kiro hit boxes, the visit points, the doors and the delivery points', () => {
    const pts = [...Object.values(VISIT_SPOT).flat(), ...Object.values(DOORS), ...DELIVERY.agency, ...DELIVERY.production]
    for (const { id, box } of all) {
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${id} / ${slug}`).toBe(false)
      for (const p of pts) expect(pointIn(p, box), `${id} ${p.x},${p.y}`).toBe(false)
    }
  })
  it('keeps the signs off the buildings, the streets and the tower', () => {
    const blocks: [string, Box][] = [...Object.entries(BUILDING_BOX), ['tower', TOWER_BOX], ...STREETS.map((s): [string, Box] => [s.id, s.box])]
    for (const b of STREET_SIGNS) for (const [k, o] of blocks) expect(overlap(b, o), `sign / ${k}`).toBe(false)
  })
  it('stays off every other decoration', () => {
    for (const { id, box } of all) for (const o of allDecorationBoxes(['shops'])) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
  })
  it('keeps the items apart from each other', () => {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
  it('uses palette hex colours', () => {
    for (const c of Object.values(PALETTE.shop)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})

