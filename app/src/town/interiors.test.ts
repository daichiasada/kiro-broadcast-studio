import { describe, expect, it } from 'vitest'
import { BUILDING_BOX, DELIVERY, DOORS, FEET, KIRO_SPOT, MASTER_ROOM, VISIT_SPOT, type Box, type Point, labelCard, hitBox } from './layout'
import { AGENCY_PROPS, INTERIOR_PROPS, PRODUCTION_PROPS, interiorFloor, interiorWindow, type PropKind } from './interiors'
import { MAX_PROPS_PER_ROOM, MIN_PROP } from './style'
import { PALETTE } from './palette'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
const card = (id: 'agency' | 'production'): Box => labelCard(id)

const ids = ['agency', 'production'] as const

const kinds = (id: 'agency' | 'production'): PropKind[] => INTERIOR_PROPS[id].map((p) => p.kind)
const WALL_KINDS: PropKind[] = ['moodBoard', 'sketchRack', 'tapeRack', 'reelRack']

describe('interior props', () => {
  it('makes the agency a studio and the production company an editing bay', () => {
    for (const k of ['moodBoard', 'drafting', 'camera', 'monitor', 'sketchRack'] as const) expect(kinds('agency'), k).toContain(k)
    for (const k of ['monitor', 'desk', 'camera', 'tapeRack', 'reelRack', 'clapper'] as const) expect(kinds('production'), k).toContain(k)
    expect(AGENCY_PROPS.filter((p) => p.kind === 'monitor')).toHaveLength(2)
    expect(PRODUCTION_PROPS.filter((p) => p.kind === 'monitor')).toHaveLength(2)
  })
  it('gives the two rooms different furniture and no coolers, bins or lamps', () => {
    const a = new Set(kinds('agency'))
    const p = new Set(kinds('production'))
    expect([...a].filter((k) => !p.has(k)).length).toBeGreaterThanOrEqual(3)
    expect([...p].filter((k) => !a.has(k)).length).toBeGreaterThanOrEqual(3)
    for (const k of [...a, ...p]) expect(k).not.toMatch(/cooler|bin|lamp/)
  })
  it('keeps each room small and every prop readable', () => {
    for (const id of ids) {
      expect(INTERIOR_PROPS[id].length).toBeLessThanOrEqual(MAX_PROPS_PER_ROOM)
      for (const p of INTERIOR_PROPS[id]) {
        expect(p.box.w, `${id} ${p.kind}`).toBeGreaterThanOrEqual(MIN_PROP)
        expect(p.box.h, `${id} ${p.kind}`).toBeGreaterThanOrEqual(MIN_PROP)
      }
    }
  })
  it('hangs wall items above the floor band and stands the other props in it', () => {
    for (const id of ids) {
      const floor = interiorFloor(id)
      expect(inside(floor, interiorWindow(id)), `${id} floor`).toBe(true)
      expect(floor.y + floor.h, `${id} floor bottom`).toBe(interiorWindow(id).y + interiorWindow(id).h)
      for (const p of INTERIOR_PROPS[id]) {
        const bottom = p.box.y + p.box.h
        if (WALL_KINDS.includes(p.kind)) expect(bottom, `${id} ${p.kind}`).toBeLessThanOrEqual(floor.y)
        else expect(bottom, `${id} ${p.kind}`).toBeGreaterThan(floor.y)
      }
    }
  })
  it("puts a Kiro's feet in the floor band", () => {
    expect(KIRO_SPOT.cm_creator.y + FEET).toBeGreaterThan(interiorFloor('agency').y)
    expect(KIRO_SPOT.program_creator.y + FEET).toBeGreaterThan(interiorFloor('production').y)
  })
  for (const id of ids) {
    const props = INTERIOR_PROPS[id]
    it(`${id}: every prop is inside the building window`, () => {
      props.forEach((p, i) => expect(inside(p.box, interiorWindow(id)), `${p.kind}${i}`).toBe(true))
    })
    it(`${id}: props stay off the cutaway label card`, () => {
      props.forEach((p, i) => expect(overlap(p.box, card(id)), `${p.kind}${i}`).toBe(false))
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
