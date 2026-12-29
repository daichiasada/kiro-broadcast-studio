import { describe, expect, it } from 'vitest'
import { ANTENNAS, BUILDING_BOX, DOORS, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, SIGN_BOX, STREETS, TOWER_BOX, VIEW, VISIT_SPOT, type Box, type Point } from './layout'
import { PALETTE } from './palette'
import { allDecorationBoxes } from './allBoxes.testkit'
import { STREETSIDE_ITEMS, streetsideBoxes } from './streetside'

const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const around = (p: Point, r: number): Box => ({ x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r })
const all = streetsideBoxes()
const onRoad = (k: string) => k === 'manhole' || k === 'puddle'
const street = (id: string) => STREETS.find((s) => s.id === id)!.box

describe('street-level extras', () => {
  it('has every kind', () => {
    for (const k of ['hydrant', 'mailbox', 'bollard', 'paw', 'manhole', 'puddle', 'ramp']) expect(STREETSIDE_ITEMS.some((p) => p.kind === k), k).toBe(true)
  })
  it('stays inside the view', () => {
    for (const { id, box } of all) {
      expect(box.x, id).toBeGreaterThanOrEqual(VIEW.x)
      expect(box.y, id).toBeGreaterThanOrEqual(VIEW.y)
      expect(box.x + box.w, id).toBeLessThanOrEqual(VIEW.x + VIEW.w)
      expect(box.y + box.h, id).toBeLessThanOrEqual(VIEW.y + VIEW.h)
    }
  })
  it('puts manholes and puddles inside the main street, clear of the cross streets, and everything else off every street', () => {
    for (const p of STREETSIDE_ITEMS) {
      if (onRoad(p.kind)) {
        const m = street('main')
        expect(p.box.x >= m.x && p.box.x + p.box.w <= m.x + m.w && p.box.y >= m.y && p.box.y + p.box.h <= m.y + m.h, p.kind).toBe(true)
        for (const s of ['west', 'east']) expect(overlap(p.box, street(s)), `${p.kind}/${s}`).toBe(false)
      } else for (const s of STREETS) expect(overlap(p.box, s.box), `${p.kind}/${s.id}`).toBe(false)
    }
  })
  it('stays off every building, house, antenna, the tower, the sign, the doors and every Kiro hit box and visit point', () => {
    const solids: [string, Box][] = [
      ...Object.entries(BUILDING_BOX), ...Object.entries(HOUSE_BOX), ['tower', TOWER_BOX], ['sign', SIGN_BOX],
      ...Object.entries(ANTENNAS).map(([k, p]): [string, Box] => [k, around(p, 6)]),
      ...Object.entries(DOORS).map(([k, p]): [string, Box] => [`door-${k}`, around(p, 14)]),
      ...Object.entries(KIRO_SPOT).map(([k, p]): [string, Box] => [k, around(p, KIRO_HIT / 2)]),
      ...Object.values(VISIT_SPOT).flat().map((p, i): [string, Box] => [`visit${i}`, around(p, KIRO_HIT / 2)]),
    ]
    for (const { id, box } of all) for (const [n, b] of solids) expect(overlap(box, b), `${id}/${n}`).toBe(false)
  })
  it('does not overlap any other decoration, nor itself', () => {
    const others = allDecorationBoxes(['streetside'])
    for (const { id, box } of all) for (const o of others) expect(overlap(box, o.box), `${id}/${o.id}`).toBe(false)
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
  it('uses palette hex colours', () => {
    for (const c of Object.values(PALETTE.streetside)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
