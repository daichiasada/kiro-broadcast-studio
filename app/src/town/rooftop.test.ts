import { describe, expect, it } from 'vitest'
import { BUILDING_BOX, KIRO_HIT, KIRO_SPOT, SIGN_BOX, TOWER_BOX, type Box, type Point } from './layout'
import { PALETTE } from './palette'
import { allDecorationBoxes } from './allBoxes.testkit'
import { ROOFTOP_ITEMS, rooftopBoxes } from './rooftop'

const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })
const all = rooftopBoxes()

describe('rooftop extras', () => {
  it('has solar panels, a planter, a skylight and a bird perch', () => {
    for (const k of ['solar', 'planter', 'skylight', 'perch']) expect(ROOFTOP_ITEMS.some((p) => p.kind === k), k).toBe(true)
  })
  it('stands on the roof edge of its own building, inside its width', () => {
    for (const p of ROOFTOP_ITEMS) {
      const b = BUILDING_BOX[p.building]
      expect(p.box.x, p.kind).toBeGreaterThanOrEqual(b.x)
      expect(p.box.x + p.box.w, p.kind).toBeLessThanOrEqual(b.x + b.w)
      expect(p.box.y + p.box.h, p.kind).toBeLessThanOrEqual(b.y)
    }
  })
  it('stays off every building body, the tower, the sign and every Kiro hit box', () => {
    for (const { id, box } of all) {
      for (const b of Object.values(BUILDING_BOX)) expect(overlap(box, b), `${id}/building`).toBe(false)
      expect(overlap(box, TOWER_BOX), `${id}/tower`).toBe(false)
      expect(overlap(box, SIGN_BOX), `${id}/sign`).toBe(false)
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${id}/${slug}`).toBe(false)
    }
  })
  it('does not overlap any other decoration, nor itself', () => {
    const others = allDecorationBoxes(['rooftop'])
    for (const { id, box } of all) for (const o of others) expect(overlap(box, o.box), `${id}/${o.id}`).toBe(false)
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
  it('uses palette hex colours', () => {
    for (const c of Object.values(PALETTE.rooftop)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
