import { describe, expect, it } from 'vitest'
import { BUILDING_BOX, DELIVERY, DOORS, KIRO_HIT, KIRO_SPOT, MASTER_ROOM, VISIT_SPOT, type Box, type Point } from './layout'
import { AGENCY_PROPS, INTERIOR_PROPS, PRODUCTION_PROPS, interiorWindow } from './interiors'
import { PALETTE } from './palette'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })
// The cutaway label card of a company building (TownBuildings.tsx CutawayLabels: x + 12, y + 10, 210 x 46).
const labelCard = (id: 'agency' | 'production'): Box => ({ x: BUILDING_BOX[id].x + 12, y: BUILDING_BOX[id].y + 10, w: 210, h: 46 })

const ids = ['agency', 'production'] as const

describe('interior props', () => {
  it('has props in both buildings', () => {
    expect(AGENCY_PROPS.length).toBeGreaterThanOrEqual(3)
    expect(PRODUCTION_PROPS.length).toBeGreaterThanOrEqual(3)
  })
  for (const id of ids) {
    const props = INTERIOR_PROPS[id]
    it(`${id}: every prop is inside the building window`, () => {
      props.forEach((p, i) => expect(inside(p.box, interiorWindow(id)), `${p.kind}${i}`).toBe(true))
    })
    it(`${id}: props stay off the cutaway label card`, () => {
      props.forEach((p, i) => expect(overlap(p.box, labelCard(id)), `${p.kind}${i}`).toBe(false))
    })
    it(`${id}: props do not overlap each other`, () => {
      for (let i = 0; i < props.length; i++) for (let j = i + 1; j < props.length; j++) expect(overlap(props[i].box, props[j].box), `${i}/${j}`).toBe(false)
    })
  }
  it('keeps props off every Kiro hit box', () => {
    for (const id of ids) for (const [slug, p] of Object.entries(KIRO_SPOT)) {
      INTERIOR_PROPS[id].forEach((prop, i) => expect(overlap(prop.box, hitBox(p)), `${id} ${prop.kind}${i} / ${slug}`).toBe(false))
    }
  })
  it('keeps props off the visit points, the doors and the delivery points', () => {
    const pts = [...Object.values(VISIT_SPOT).flat(), ...Object.values(DOORS), ...DELIVERY.agency, ...DELIVERY.production]
    for (const id of ids) INTERIOR_PROPS[id].forEach((prop, i) => {
      for (const p of pts) expect(pointIn(p, prop.box), `${id} ${prop.kind}${i} ${p.x},${p.y}`).toBe(false)
    })
  })
  it('stays out of the station and its master room, so it cannot meet the station props of other changes', () => {
    for (const id of ids) INTERIOR_PROPS[id].forEach((prop, i) => {
      expect(overlap(prop.box, BUILDING_BOX.station), `${id}${i} / station`).toBe(false)
      expect(overlap(prop.box, MASTER_ROOM.desk), `${id}${i} / desk`).toBe(false)
    })
  })
  it('uses only palette colours for the props', () => {
    for (const c of Object.values(PALETTE.interior)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
