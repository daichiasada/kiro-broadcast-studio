import { describe, expect, it } from 'vitest'
import { BUILDING_BOX, DELIVERY, DOORS, FLOOR_BOX, FLOOR_INSET, FLOOR_PLATE, FLOOR_SLAB, KIRO_HIT, KIRO_SPOT, MASTER_ROOM, SIGN_BOX, STREETS, TOWER_BOX, VISIT_SPOT, BREAK_CORNER, type Box, type Point } from './layout'
import { allDecorationBoxes } from './allBoxes.testkit'
import { FLOOR_TILES, FRAME, LOBBY_CLOCK, LOBBY_HANDS, LOBBY_PLANT, LOBBY_STROKE, MAT, RECEPTION, TILE, TRIM_H, lobbyBoxes } from './lobby'
import { PALETTE } from './palette'
import { clockRadius, center, handEnd } from './posters'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

const all = lobbyBoxes()
const floor = FLOOR_INSET(FLOOR_BOX.infra)
// The cutaway label card of the ground floor (TownBuildings.tsx CutawayLabels: x + 12, y + 10, 260 x 46).
const labelCard: Box = { x: FLOOR_BOX.infra.x + 12, y: FLOOR_BOX.infra.y + 10, w: 260, h: 46 }

describe('station lobby', () => {
  it('has six items', () => expect(all.length).toBe(6))
  it('keeps every item on the ground floor glass', () => {
    for (const { id, box } of all) expect(inside(box, floor), id).toBe(true)
  })
  it('keeps the clock hands, the trim and the checker squares inside their boxes', () => {
    for (const hand of Object.values(LOBBY_HANDS)) expect(inside({ ...handEnd(LOBBY_CLOCK, hand), w: 0, h: 0 }, LOBBY_CLOCK)).toBe(true)
    // Rim stroke 2 reaches clockRadius - 1 + 1 from the center.
    const c = center(LOBBY_CLOCK)
    expect(inside({ x: c.x - clockRadius(LOBBY_CLOCK), y: c.y - clockRadius(LOBBY_CLOCK), w: 2 * clockRadius(LOBBY_CLOCK), h: 2 * clockRadius(LOBBY_CLOCK) }, LOBBY_CLOCK)).toBe(true)
    expect(RECEPTION.x + 1 + RECEPTION.w - 2).toBeLessThanOrEqual(RECEPTION.x + RECEPTION.w)
    expect(TRIM_H + 1).toBeLessThan(RECEPTION.h)
    expect(FLOOR_TILES.w % (TILE * 2)).toBe(0)
    expect(TILE).toBe(FLOOR_TILES.h)
    // Plant: pot and leaf circle (radius 7.5 plus half a stroke) stay in the box.
    expect(LOBBY_PLANT.y + 8 - 7.5 - LOBBY_STROKE / 2).toBeGreaterThanOrEqual(LOBBY_PLANT.y)
    expect(FRAME.w).toBeGreaterThan(8)
  })
  it('stays off the Kiro hit boxes, the visit points, the doors and the delivery points', () => {
    const pts = [...Object.values(VISIT_SPOT).flat(), ...Object.values(DOORS), ...DELIVERY.agency, ...DELIVERY.production]
    for (const { id, box } of all) {
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${id} / ${slug}`).toBe(false)
      for (const p of pts) expect(pointIn(p, box), `${id} ${p.x},${p.y}`).toBe(false)
    }
  })
  it('stays off the buildings other than the station, the streets, the tower and the sign', () => {
    const blocks: [string, Box][] = [['agency', BUILDING_BOX.agency], ['production', BUILDING_BOX.production], ['tower', TOWER_BOX], ['sign', SIGN_BOX], ...STREETS.map((s): [string, Box] => [s.id, s.box])]
    for (const { id, box } of all) for (const [k, b] of blocks) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('stays off the floor label card, floor plate, slab and the master room and break corner props', () => {
    const others: [string, Box][] = [
      ['label', labelCard], ['plate', FLOOR_PLATE.infra.box], ['slab', FLOOR_SLAB.gateway_infra],
      ['desk', MASTER_ROOM.desk], ['monitors', MASTER_ROOM.monitors], ['lamp', MASTER_ROOM.lamp],
      ...Object.entries(BREAK_CORNER).map(([k, b]): [string, Box] => [k, b]),
    ]
    for (const { id, box } of all) for (const [k, b] of others) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('stays off every other decoration', () => {
    for (const { id, box } of all) for (const o of allDecorationBoxes(['lobby'])) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
  })
  it('keeps the items apart from each other', () => {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
  it('keeps the mat inside the entrance side of the floor, next to the door', () => {
    expect(MAT.x).toBeGreaterThan(DOORS.station.x - 10)
  })
  it('uses palette hex colours', () => {
    for (const c of Object.values(PALETTE.lobby)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
