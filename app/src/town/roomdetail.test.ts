import { describe, expect, it } from 'vitest'
import { DELIVERY, DOORS, KIRO_SPOT, VISIT_SPOT, hitBox, labelCard, labelCards, type Box, type Point } from './layout'
import { allDecorationBoxes } from './allBoxes.testkit'
import { PALETTE } from './palette'
import { ROOM_ITEMS, houseTv, roomArea, roomDetailBoxes, type RoomSet } from './roomdetail'

const inside = (i: Box, o: Box) => i.x >= o.x && i.y >= o.y && i.x + i.w <= o.x + o.w && i.y + i.h <= o.y + o.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
const sets = Object.keys(ROOM_ITEMS) as RoomSet[]
const all = roomDetailBoxes()

describe('room details of the homes and the companies', () => {
  it('has the planned kinds with unique ids', () => {
    const kinds = (k: RoomSet) => ROOM_ITEMS[k].map((p) => p.kind)
    for (const k of ['home1', 'home2', 'home3'] as const) for (const w of ['rug', 'shelf', 'frame', 'sillPlant']) expect(kinds(k), k).toContain(w)
    for (const k of ['agency', 'production'] as const) for (const w of ['whiteboard', 'case', 'coffee', 'cable']) expect(kinds(k), k).toContain(w)
    expect(kinds('agency')).toContain('mood')
    expect(new Set(all.map((a) => a.id)).size).toBe(all.length)
  })
  it('keeps every item on the glass of its room and off the label cards', () => {
    for (const k of sets) ROOM_ITEMS[k].forEach((p, i) => {
      expect(inside(p.box, roomArea(k)), `${k}${i}`).toBe(true)
      for (const c of labelCards()) expect(overlap(p.box, c), `${k}${i} / card`).toBe(false)
    })
    expect(overlap(ROOM_ITEMS.agency[0].box, labelCard('agency'))).toBe(false)
  })
  it('stays off the STANDBY TV of every home', () => {
    for (const k of ['home1', 'home2', 'home3'] as const) ROOM_ITEMS[k].forEach((p, i) => expect(overlap(p.box, houseTv(k)), `${k}${i}`).toBe(false))
  })
  it('stays off every Kiro hit box, visit point, door and delivery point', () => {
    const pts = [...Object.values(VISIT_SPOT).flat(), ...Object.values(DOORS), ...DELIVERY.agency, ...DELIVERY.production]
    for (const { id, box } of all) {
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${id} / ${slug}`).toBe(false)
      for (const p of Object.values(VISIT_SPOT).flat()) expect(overlap(box, hitBox(p)), `${id} / visit`).toBe(false)
      for (const p of pts) expect(pointIn(p, box), `${id} ${p.x},${p.y}`).toBe(false)
    }
  })
  it('stays off every other decoration (windows, props, texture, facades) and off itself', () => {
    for (const { id, box } of all) for (const o of allDecorationBoxes(['roomdetail', 'interiors'])) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
    for (const { id, box } of all) for (const o of allDecorationBoxes().filter((b) => /^interiors:.*-prop/.test(b.id))) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
  it('uses palette hex colours', () => {
    const c = PALETTE.roomDetail
    for (const v of Object.values(c).flat()) expect(v).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
