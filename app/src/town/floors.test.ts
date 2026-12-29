import { describe, expect, it } from 'vitest'
import { BREAK_CORNER, BUILDING_BOX, DELIVERY, DOORS, FLOOR_BOX, FLOOR_INSET, FLOOR_PLATE, FLOOR_SLAB, KIRO_HIT, KIRO_SPOT, MASTER_ROOM, SIGN_BOX, STREETS, TOWER_BOX, VISIT_SPOT, CM_SHELF, PROGRAM_SHELF, type Box, type Point } from './layout'
import { allDecorationBoxes } from './allBoxes.testkit'
import { FLOOR_ITEMS, floorBoxes, type FloorSet } from './floors'
import { interiorWindow } from './interiors'
import { PALETTE } from './palette'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

// The cutaway label cards (TownBuildings.tsx CutawayLabels: x + 12, y + 10, 210 wide for a company, 260 for the station, 46 high).
const card = (b: Box, w: number): Box => ({ x: b.x + 12, y: b.y + 10, w, h: 46 })
const area: Record<FloorSet, { area: Box; card: Box }> = {
  agency: { area: interiorWindow('agency'), card: card(BUILDING_BOX.agency, 210) },
  production: { area: interiorWindow('production'), card: card(BUILDING_BOX.production, 210) },
  station3: { area: FLOOR_INSET(FLOOR_BOX.programming), card: card(FLOOR_BOX.programming, 260) },
  station2: { area: FLOOR_INSET(FLOOR_BOX.gateway), card: card(FLOOR_BOX.gateway, 260) },
}
const sets = Object.keys(FLOOR_ITEMS) as FloorSet[]
const all = floorBoxes()
const named = (k: FloorSet) => FLOOR_ITEMS[k].map((it, i) => ({ id: `${k}-${it.kind}${i}`, box: it.box }))

describe('per-floor interior details', () => {
  it('has at least six items on every floor', () => {
    for (const k of sets) expect(FLOOR_ITEMS[k].length, k).toBeGreaterThanOrEqual(6)
    expect(new Set(all.map((a) => a.id)).size).toBe(all.length)
  })
  it('keeps every item on the glass of its floor and off the cutaway label card', () => {
    for (const k of sets) for (const { id, box } of named(k)) {
      expect(inside(box, area[k].area), id).toBe(true)
      expect(overlap(box, area[k].card), `${id} / card`).toBe(false)
    }
  })
  it('stays off the Kiro hit boxes, the visit points, the doors and the delivery points', () => {
    const pts = [...Object.values(VISIT_SPOT).flat(), ...Object.values(DOORS), ...DELIVERY.agency, ...DELIVERY.production]
    for (const { id, box } of all) {
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${id} / ${slug}`).toBe(false)
      for (const p of pts) expect(pointIn(p, box), `${id} ${p.x},${p.y}`).toBe(false)
    }
  })
  it('stays off the streets, the tower, the sign, the other buildings and the floor plates, slabs and props', () => {
    const blocks: [string, Box][] = [
      ['tower', TOWER_BOX], ['sign', SIGN_BOX], ...STREETS.map((s): [string, Box] => [s.id, s.box]),
      ...Object.entries(FLOOR_PLATE).map(([k, p]): [string, Box] => [`plate-${k}`, p.box]),
      ...Object.entries(FLOOR_SLAB).map(([k, b]): [string, Box] => [k, b]),
      ['desk', MASTER_ROOM.desk], ['monitors', MASTER_ROOM.monitors], ['lamp', MASTER_ROOM.lamp],
      ['cm-shelf', CM_SHELF.rack], ['program-shelf', PROGRAM_SHELF.rack],
      ...Object.entries(BREAK_CORNER).map(([k, b]): [string, Box] => [`break-${k}`, b]),
    ]
    for (const { id, box } of all) for (const [k, b] of blocks) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
    for (const k of sets) {
      const own = k === 'agency' || k === 'production' ? k : 'station'
      for (const other of ['agency', 'production', 'station'] as const) if (other !== own) for (const { id, box } of named(k)) expect(overlap(box, BUILDING_BOX[other]), `${id} / ${other}`).toBe(false)
    }
  })
  it('stays off every other decoration, including the existing interior props', () => {
    for (const { id, box } of all) for (const o of allDecorationBoxes(['floors', 'interiors'])) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
    for (const { id, box } of all) for (const o of allDecorationBoxes().filter((b) => /^interiors:.*-prop/.test(b.id))) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
  })
  it('keeps the items apart from each other', () => {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
  it('uses palette hex colours', () => {
    for (const c of Object.values(PALETTE.floors)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
