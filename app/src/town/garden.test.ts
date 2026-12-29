import { describe, expect, it } from 'vitest'
import { ANTENNAS, BUILDING_BOX, DELIVERY, DOORS, FLOOR_PLATE, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, SIGN_BOX, STATION_NAME_BOX, STREETS, TOWER_BOX, VIEW, VISIT_SPOT, labelCards, type Box, type Point } from './layout'
import { PALETTE } from './palette'
import { allDecorationBoxes } from './allBoxes.testkit'
import { FACADES } from './facades'
import { GARDEN, IVY_STEP, LEAF_R, gardenBoxes, ivyLeaves } from './garden'

const inside = (i: Box, o: Box) => i.x >= o.x && i.y >= o.y && i.x + i.w <= o.x + o.w && i.y + i.h <= o.y + o.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const touch = (a: Box, b: Box) => a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h
const around = (p: Point, r: number): Box => ({ x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r })
const all = gardenBoxes()
const ivy = GARDEN.filter((g) => g.kind === 'ivy')
const rest = GARDEN.filter((g) => g.kind !== 'ivy')
const walls = [...Object.values(BUILDING_BOX), ...Object.values(HOUSE_BOX)]
const wallOf = (b: Box) => walls.find((w) => touch(b, w))

describe('garden', () => {
  it('has ivy, planters, front gardens and hedges', () => {
    for (const k of ['ivy', 'bed', 'hedge']) expect(GARDEN.filter((g) => g.kind === k).length, k).toBeGreaterThanOrEqual(3)
    expect(GARDEN.filter((g) => g.kind === 'planter').length).toBeGreaterThanOrEqual(2)
  })
  it('keeps every item inside the view box', () => {
    for (const { id, box } of all) expect(inside(box, VIEW), id).toBe(true)
  })
  it('keeps every ivy leaf inside its box', () => {
    for (const g of ivy) {
      const leaves = ivyLeaves(g.box)
      expect(leaves.length).toBeGreaterThan(0)
      for (const p of leaves) expect(inside({ x: p.x - LEAF_R, y: p.y - LEAF_R, w: 2 * LEAF_R, h: 2 * LEAF_R }, g.box)).toBe(true)
      expect(IVY_STEP).toBeGreaterThan(LEAF_R)
    }
  })
  it('puts every ivy on an outer side edge of a building or house, and nothing else on a wall', () => {
    for (const [i, g] of GARDEN.entries()) {
      const w = wallOf(g.box)
      if (g.kind === 'ivy') {
        expect(w, `ivy${i}`).toBeDefined()
        const b = g.box
        // Vertical strip along the left or right edge, inside the wall height.
        expect(b.y >= w!.y && b.y + b.h <= w!.y + w!.h, `ivy${i} height`).toBe(true)
        expect(b.x < w!.x + 6 && b.x + b.w > w!.x - 1 || b.x + b.w > w!.x + w!.w - 6 && b.x < w!.x + w!.w + 1, `ivy${i} edge`).toBe(true)
      } else for (const o of walls) expect(overlap(g.box, o), `${g.kind}${i}`).toBe(false)
    }
  })
  // The station door stands on a 20-unit strip between the west street and the wall: there is no room for a planter beside it.
  it('puts a planter beside every company door, a bed below every home and keeps hedges on free ground', () => {
    const doorBoxes = [...FACADES.agency.doors, ...FACADES.production.doors]
    for (const d of doorBoxes) expect(GARDEN.some((g) => g.kind === 'planter' && Math.abs(g.box.x + g.box.w / 2 - (d.x + d.w / 2)) < 60 && Math.abs(g.box.y + g.box.h - (d.y + d.h)) < 20), `door ${d.x},${d.y}`).toBe(true)
    for (const h of Object.values(HOUSE_BOX)) expect(GARDEN.some((g) => g.kind === 'bed' && g.box.y === h.y + h.h && inside(g.box, { x: h.x, y: h.y, w: h.w, h: 20 + h.h })), `home ${h.x}`).toBe(true)
  })
  it('stays off the streets, the doors, the sign, the tower and the text', () => {
    const solids: [string, Box][] = [
      ...STREETS.map((s): [string, Box] => [s.id, s.box]),
      ...Object.entries(DOORS).map(([k, p]): [string, Box] => [`door-${k}`, around(p, 14)]),
      ...Object.entries(ANTENNAS).map(([k, p]): [string, Box] => [k, around(p, 12)]),
      ['sign', SIGN_BOX], ['tower', TOWER_BOX], ['station name', STATION_NAME_BOX],
      ...labelCards().map((c, i): [string, Box] => [`card${i}`, c]),
      ...Object.values(FLOOR_PLATE).map((p, i): [string, Box] => [`plate${i}`, p.box]),
      // The company names are drawn in the top 32 units of the two company buildings.
      ...(['agency', 'production'] as const).map((k): [string, Box] => [`${k} name`, { x: BUILDING_BOX[k].x, y: BUILDING_BOX[k].y, w: BUILDING_BOX[k].w, h: 32 }]),
    ]
    for (const { id, box } of all) for (const [n, b] of solids) expect(overlap(box, b), `${id}/${n}`).toBe(false)
  })
  it('stays off the facade windows, doors and awnings', () => {
    const f = Object.values(FACADES).flatMap((x) => [...x.doors, ...x.windows.map((w) => w.box), ...x.awnings.map((a) => a.box)])
    for (const { id, box } of all) for (const b of f) expect(overlap(box, b), id).toBe(false)
  })
  it('stays off every Kiro hit box and visit point', () => {
    const pts = [...Object.values(KIRO_SPOT), ...Object.values(VISIT_SPOT).flat()]
    for (const { id, box } of all) for (const [i, p] of pts.entries()) expect(overlap(box, around(p, KIRO_HIT / 2)), `${id}/kiro${i}`).toBe(false)
  })
  it('stays off the delivery routes', () => {
    for (const pts of Object.values(DELIVERY)) for (const [i, p] of pts.slice(1).entries()) {
      const leg = { x: Math.min(p.x, pts[i].x) - 1, y: Math.min(p.y, pts[i].y) - 1, w: Math.abs(p.x - pts[i].x) + 2, h: Math.abs(p.y - pts[i].y) + 2 }
      for (const { id, box } of all) expect(overlap(box, leg), `${id}/leg`).toBe(false)
    }
  })
  it('does not overlap any other decoration, nor itself', () => {
    for (const { id, box } of all) for (const o of allDecorationBoxes(['garden'])) expect(overlap(box, o.box), `${id}/${o.id}`).toBe(false)
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
    expect(rest.length).toBeGreaterThan(0)
  })
  it('uses palette hex colours', () => {
    for (const c of Object.values(PALETTE.garden)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
