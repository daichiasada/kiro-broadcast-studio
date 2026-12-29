import { describe, expect, it } from 'vitest'
import { BUILDING_BOX, FLOOR_BOX, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, SKY_BOX, TOWER, VIEW, type Box, type Point } from './layout'
import { facadeItems } from './facades'
import { groundBoxes } from './ground'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { PALETTE } from './palette'
import { roofBoxes, skyBoxes } from './roofs'
import { sceneryBoxes } from './scenery'
import { BAND_ITEMS, POLE_ITEMS, signageBoxes } from './signage'
import { streetBoxes } from './street'
import { tilePropBoxes } from './tileprops'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

// Geometry drawn elsewhere, copied here so this module stays clear of it (keep in step with TownBuildings.tsx).
const SIGN: Box = { x: 585, y: 190, w: 230, h: 34 }
const TOWER_BOX: Box = { x: TOWER.x - 14, y: TOWER.topY, w: 28, h: TOWER.baseY - TOWER.topY }
// The station name text in the roof band (bold 18 units, centered at the building middle).
const NAME_TEXT: Box = { x: 455, y: 234, w: 210, h: 26 }
const STATION = BUILDING_BOX.station
const ROOF_BAND_BOTTOM = FLOOR_BOX.programming.y

const all = signageBoxes()

describe('station signage', () => {
  it('has band items and pole items of several kinds', () => {
    expect(BAND_ITEMS.filter((s) => s.kind === 'lamp').length).toBeGreaterThanOrEqual(2)
    expect(new Set([...BAND_ITEMS, ...POLE_ITEMS].map((s) => s.kind)).size).toBeGreaterThanOrEqual(4)
    expect(POLE_ITEMS.length).toBeGreaterThanOrEqual(2)
  })
  it('keeps every item inside the view box', () => {
    for (const { id, box } of all) expect(inside(box, VIEW), id).toBe(true)
  })
  it('keeps band items inside the station roof band, above the glass floors', () => {
    for (const [i, s] of BAND_ITEMS.entries()) {
      expect(inside(s.box, STATION), `${s.kind}${i}`).toBe(true)
      expect(s.box.y + s.box.h, `${s.kind}${i}`).toBeLessThanOrEqual(ROOF_BAND_BOTTOM)
    }
  })
  it('keeps pole items outside the station and below the sky band', () => {
    for (const [i, s] of POLE_ITEMS.entries()) {
      expect(overlap(s.box, STATION), `${s.kind}${i}`).toBe(false)
      expect(overlap(s.box, SKY_BOX), `${s.kind}${i}`).toBe(false)
    }
  })
  it('stays off the other buildings, the houses, the tower and the sign', () => {
    for (const { id, box } of all) {
      expect(overlap(box, BUILDING_BOX.agency), `${id} / agency`).toBe(false)
      expect(overlap(box, BUILDING_BOX.production), `${id} / production`).toBe(false)
      for (const [h, hb] of Object.entries(HOUSE_BOX)) expect(overlap(box, hb), `${id} / ${h}`).toBe(false)
      expect(overlap(box, TOWER_BOX), `${id} / tower`).toBe(false)
      expect(overlap(box, SIGN), `${id} / sign`).toBe(false)
      expect(overlap(box, NAME_TEXT), `${id} / name text`).toBe(false)
    }
  })
  it('stays off every glass floor of the station', () => {
    for (const { id, box } of all) for (const [f, fb] of Object.entries(FLOOR_BOX)) expect(overlap(box, fb), `${id} / ${f}`).toBe(false)
  })
  it('stays off every Kiro hit box, including a Kiro in the sky', () => {
    const skyCenter: Point = { x: SKY_BOX.x + SKY_BOX.w / 2, y: SKY_BOX.y + SKY_BOX.h / 2 }
    for (const { id, box } of all) {
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${id} / ${slug}`).toBe(false)
      expect(overlap(box, hitBox(skyCenter)), `${id} / sky Kiro`).toBe(false)
    }
  })
  it('stays off the other enrichments', () => {
    const others = [
      ...skyBoxes(), ...roofBoxes(), ...sceneryBoxes(), ...streetBoxes(), ...groundBoxes(), ...tilePropBoxes(),
      ...facadeItems().map((f, i) => ({ id: `facade${i}`, box: f.box })),
      ...(['agency', 'production'] as const).flatMap((k) => [{ id: `${k}-window`, box: interiorWindow(k) }, ...INTERIOR_PROPS[k].map((p, i) => ({ id: `${k}-prop${i}`, box: p.box }))]),
    ]
    for (const { id, box } of all) for (const o of others) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
  })
  it('does not overlap items with each other', () => {
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
    }
  })
})

describe('signage colours', () => {
  it('are palette hex colours', () => {
    for (const c of Object.values(PALETTE.signage)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
