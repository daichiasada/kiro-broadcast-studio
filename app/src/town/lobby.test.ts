import { describe, expect, it } from 'vitest'
import { BREAK_CORNER, BUILDING_BOX, DELIVERY, DOORS, FLOOR_BOX, FLOOR_INSET, FLOOR_PLATE, FLOOR_SLAB, KIRO_SPOT, MASTER_ROOM, CM_SHELF, PROGRAM_SHELF, PLANNING_BOARD, SIGN_BOX, STREETS, TOWER_BOX, VISIT_SPOT, floorBand, type Box, type Point, labelCard, hitBox } from './layout'
import { allDecorationBoxes } from './allBoxes.testkit'
import { COUNTER_TOP, DOOR_SIGN, GATEWAY_DOOR, RECEPTION, WALL_CLOCK, lobbyBoxes } from './lobby'
import { isReadable } from './style'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h

const all = lobbyBoxes()
const floor = FLOOR_INSET(FLOOR_BOX.gateway)
const band = floorBand('gateway')
const card = labelCard('gateway')

describe('station gateway lobby', () => {
  it('has a reception counter, a door and a door sign', () => {
    expect(all.map((a) => a.id)).toEqual(['reception', 'door', 'door-sign'])
    for (const { id, box } of all) expect(isReadable(box), id).toBe(true)
  })
  it('keeps every item on the gateway floor glass', () => {
    for (const { id, box } of all) expect(inside(box, floor), id).toBe(true)
  })
  it('stands the counter and the door on the floor band and hangs the sign on the wall above the door', () => {
    expect(inside(RECEPTION, band)).toBe(true)
    expect(inside(GATEWAY_DOOR, band) || (GATEWAY_DOOR.y < band.y && GATEWAY_DOOR.y + GATEWAY_DOOR.h <= band.y + band.h)).toBe(true)
    expect(DOOR_SIGN.y + DOOR_SIGN.h).toBeLessThanOrEqual(GATEWAY_DOOR.y)
    expect(DOOR_SIGN.y + DOOR_SIGN.h).toBeLessThan(band.y)
    expect(DOOR_SIGN.x).toBe(GATEWAY_DOOR.x)
    expect(COUNTER_TOP + 2).toBeLessThan(RECEPTION.h)
  })
  it('stays off the Kiro hit boxes, the visit boxes, the doors and the delivery points', () => {
    const pts = [...Object.values(VISIT_SPOT).flat(), ...Object.values(DOORS), ...DELIVERY.agency, ...DELIVERY.production]
    for (const { id, box } of all) {
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${id} / ${slug}`).toBe(false)
      for (const [i, p] of VISIT_SPOT.gateway.entries()) expect(overlap(box, hitBox(p)), `${id} / visit${i}`).toBe(false)
      for (const p of pts) expect(pointIn(p, box), `${id} ${p.x},${p.y}`).toBe(false)
    }
  })
  it('stays off the buildings other than the station, the streets, the tower and the sign', () => {
    const blocks: [string, Box][] = [['agency', BUILDING_BOX.agency], ['production', BUILDING_BOX.production], ['tower', TOWER_BOX], ['sign', SIGN_BOX], ...STREETS.map((s): [string, Box] => [s.id, s.box])]
    for (const { id, box } of all) for (const [k, b] of blocks) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('stays off the floor label card, floor plates, slabs and the other station props', () => {
    const others: [string, Box][] = [
      ['label', card], ...Object.entries(FLOOR_PLATE).map(([k, p]): [string, Box] => [`plate-${k}`, p.box]), ...Object.entries(FLOOR_SLAB),
      ...Object.entries(MASTER_ROOM).map(([k, b]): [string, Box] => [`master-${k}`, b]),
      ...Object.entries(BREAK_CORNER).map(([k, b]): [string, Box] => [`break-${k}`, b]), ['planning-board', PLANNING_BOARD],
    ]
    for (const { id, box } of all) for (const [k, b] of others) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('stays off every other decoration', () => {
    for (const { id, box } of all) for (const o of allDecorationBoxes(['lobby'])) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
  })
  it('keeps the items apart from each other', () => {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
})

describe('3F wall clock', () => {
  it('hangs on the programming wall above the shelves, off the plate, the label card and every Kiro hit box', () => {
    expect(inside(WALL_CLOCK, FLOOR_INSET(FLOOR_BOX.programming))).toBe(true)
    expect(WALL_CLOCK.y + WALL_CLOCK.h).toBeLessThanOrEqual(PROGRAM_SHELF.rack.y)
    expect(overlap(WALL_CLOCK, CM_SHELF.rack)).toBe(false)
    expect(overlap(WALL_CLOCK, FLOOR_PLATE.programming.box)).toBe(false)
    expect(overlap(WALL_CLOCK, labelCard('programming'))).toBe(false)
    for (const p of [...Object.values(KIRO_SPOT), ...VISIT_SPOT.programming]) expect(overlap(WALL_CLOCK, hitBox(p))).toBe(false)
    for (const o of allDecorationBoxes(['wallclock'])) expect(overlap(WALL_CLOCK, o.box), o.id).toBe(false)
  })
})
