import { describe, expect, it } from 'vitest'
import { BREAK_CORNER, CM_SHELF, DELIVERY, DOORS, FLOOR_BOX, FLOOR_INSET, FLOOR_PLATE, FLOOR_SLAB, KIRO_SPOT, MASTER_ROOM, PROGRAM_SHELF, VISIT_SPOT, hitBox, labelCards, type Box, type Point } from './layout'
import { allDecorationBoxes } from './allBoxes.testkit'
import { LIBRARY_ITEMS, libraryBoxes, type LibraryFloor } from './library'
import { PALETTE } from './palette'

const inside = (i: Box, o: Box) => i.x >= o.x && i.y >= o.y && i.x + i.w <= o.x + o.w && i.y + i.h <= o.y + o.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
const floors = Object.keys(LIBRARY_ITEMS) as LibraryFloor[]
const all = libraryBoxes()

describe('station tape and program libraries', () => {
  it('has shelves, boards and a monitor wall, with unique ids', () => {
    const items = floors.flatMap((f) => LIBRARY_ITEMS[f])
    for (const k of ['shelf', 'board', 'wall']) expect(items.some((p) => p.kind === k), k).toBe(true)
    expect(LIBRARY_ITEMS.infra.some((p) => p.kind === 'wall')).toBe(true)
    expect(new Set(all.map((a) => a.id)).size).toBe(all.length)
  })
  it('keeps every item on the glass of its floor and off the label cards and plates', () => {
    for (const f of floors) for (const [i, p] of LIBRARY_ITEMS[f].entries()) {
      expect(inside(p.box, FLOOR_INSET(FLOOR_BOX[f])), `${f}${i}`).toBe(true)
      for (const c of labelCards()) expect(overlap(p.box, c), `${f}${i} / card`).toBe(false)
      for (const [k, pl] of Object.entries(FLOOR_PLATE)) expect(overlap(p.box, pl.box), `${f}${i} / ${k}`).toBe(false)
    }
  })
  it('stays off every Kiro hit box, visit point, door and delivery point', () => {
    const pts = [...Object.values(VISIT_SPOT).flat(), ...Object.values(DOORS), ...DELIVERY.agency, ...DELIVERY.production]
    for (const { id, box } of all) {
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${id} / ${slug}`).toBe(false)
      for (const p of Object.values(VISIT_SPOT).flat()) expect(overlap(box, hitBox(p)), `${id} / visit`).toBe(false)
      for (const p of pts) expect(pointIn(p, box), `${id} ${p.x},${p.y}`).toBe(false)
    }
  })
  it('stays off the slabs, the master room, the break corner and the delivery shelves with their next free slot', () => {
    const blocks: [string, Box][] = [
      ...Object.entries(FLOOR_SLAB), ['desk', MASTER_ROOM.desk], ['monitors', MASTER_ROOM.monitors], ['lamp', MASTER_ROOM.lamp],
      ['cm-shelf', CM_SHELF.rack], ['program-shelf', PROGRAM_SHELF.rack], ...Object.entries(BREAK_CORNER),
    ]
    for (const { id, box } of all) for (const [k, b] of blocks) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('stays off every other decoration and off itself', () => {
    for (const { id, box } of all) for (const o of allDecorationBoxes(['library'])) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
  it('uses palette hex colours', () => {
    const c = PALETTE.library
    for (const v of [c.wood, c.board, c.frame, c.led, ...c.spines, ...c.glow]) expect(v).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
