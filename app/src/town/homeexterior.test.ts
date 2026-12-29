import { describe, expect, it } from 'vitest'
import { ANTENNAS, DELIVERY, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, STREETS, VIEW, VISIT_SPOT, labelCards, type Box, type HouseId, type Point } from './layout'
import { PALETTE } from './palette'
import { allDecorationBoxes } from './allBoxes.testkit'
import { houseTv, houseWindow } from './roomdetail'
import { BLOOMS, PLATE_DOTS, PUFFS, homeExteriorBoxes, homeItems } from './homeexterior'
import { chimneyBox } from './roofs'

const inside = (i: Box, o: Box) => i.x >= o.x && i.y >= o.y && i.x + i.w <= o.x + o.w && i.y + i.h <= o.y + o.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const around = (p: Point, r: number): Box => ({ x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r })
const all = homeExteriorBoxes()
const ids = Object.keys(HOUSE_BOX) as HouseId[]

describe('home exterior', () => {
  it('gives every home smoke, a number plate, a flower box, a doormat and a nameplate', () => {
    for (const id of ids) for (const k of ['smoke', 'numberPlate', 'flowerBox', 'doormat', 'nameplate']) expect(homeItems(id).some((p) => p.kind === k), `${id}/${k}`).toBe(true)
  })
  it('stays inside the view', () => {
    for (const { id, box } of all) expect(inside(box, VIEW), id).toBe(true)
  })
  it('keeps smoke puffs, plate dots and blooms inside their boxes, with smoke right above the chimney', () => {
    for (const id of ids) {
      const smoke = homeItems(id).find((p) => p.kind === 'smoke')!.box
      for (const p of PUFFS) expect(inside({ x: smoke.x + p.x - p.r, y: smoke.y + p.y - p.r, w: 2 * p.r, h: 2 * p.r }, smoke)).toBe(true)
      const ch = chimneyBox(id)
      expect(smoke.y + smoke.h).toBeLessThanOrEqual(ch.y)
      expect(smoke.x >= ch.x - 2 && smoke.x + smoke.w <= ch.x + ch.w + 4).toBe(true)
    }
    const plate = homeItems('home1').find((p) => p.kind === 'numberPlate')!.box
    for (const d of PLATE_DOTS) expect(d - 1 >= 0 && d + 1 <= plate.w).toBe(true)
    const fb = homeItems('home1').find((p) => p.kind === 'flowerBox')!.box
    for (const d of BLOOMS) expect(d - 1.2 >= 0 && d + 1.2 <= fb.w).toBe(true)
  })
  it('puts the number plate on the roof gable, the mat and nameplate in the front strip and the flower box beside the wall', () => {
    for (const id of ids) {
      const h = HOUSE_BOX[id]
      const get = (k: string) => homeItems(id).find((p) => p.kind === k)!.box
      expect(inside(get('numberPlate'), { x: h.x, y: h.y + 6, w: h.w, h: 28 })).toBe(true)
      for (const k of ['doormat', 'nameplate']) expect(get(k).y).toBeGreaterThanOrEqual(h.y + h.h)
      const f = get('flowerBox')
      expect(f.x >= h.x + h.w || f.x + f.w <= h.x).toBe(true)
      expect(f.x >= h.x - 10 && f.x + f.w <= h.x + h.w + 10).toBe(true)
      expect(get('flowerBox').y).toBeGreaterThanOrEqual(houseWindow(id).y + houseWindow(id).h - 4)
    }
  })
  it('stays off the STANDBY TV, the window, antennas, label cards, streets, Kiro hit boxes, visit points and delivery routes', () => {
    const pts = [...Object.values(KIRO_SPOT), ...Object.values(VISIT_SPOT).flat()]
    const solids: [string, Box][] = [
      ...ids.flatMap((id): [string, Box][] => [[`tv-${id}`, houseTv(id)], [`window-${id}`, houseWindow(id)]]),
      ...Object.entries(ANTENNAS).map(([k, p]): [string, Box] => [`antenna-${k}`, { x: p.x - 11, y: p.y - 1, w: 22, h: 22 }]),
      ...labelCards().map((c, i): [string, Box] => [`card${i}`, c]),
      ...STREETS.map((s): [string, Box] => [s.id, s.box]),
      ...pts.map((p, i): [string, Box] => [`kiro${i}`, around(p, KIRO_HIT / 2)]),
    ]
    for (const { id, box } of all) for (const [n, b] of solids) expect(overlap(box, b), `${id}/${n}`).toBe(false)
    for (const p of Object.values(DELIVERY)) for (const [i, q] of p.slice(1).entries()) {
      const leg = { x: Math.min(q.x, p[i].x) - 1, y: Math.min(q.y, p[i].y) - 1, w: Math.abs(q.x - p[i].x) + 2, h: Math.abs(q.y - p[i].y) + 2 }
      for (const { id, box } of all) expect(overlap(box, leg), `${id}/leg`).toBe(false)
    }
  })
  it('does not overlap any other decoration, nor itself', () => {
    for (const { id, box } of all) for (const o of allDecorationBoxes(['homeexterior'])) expect(overlap(box, o.box), `${id}/${o.id}`).toBe(false)
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
  it('uses palette hex colours', () => {
    for (const c of Object.values(PALETTE.homeExterior).flat()) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
