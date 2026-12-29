import { describe, expect, it } from 'vitest'
import { ANTENNAS, BUILDING_BOX, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, SKY_BOX, TOWER, type Box, type HouseId, type Point, type TownBuildingId } from './layout'
import { PALETTE } from './palette'
import { BIRDS, ROOF_PROPS, SKY_CLOUDS, SUN, chimneyBox, roofBoxes, skyBoxes } from './roofs'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

const ids = ['agency', 'production', 'station'] as const satisfies readonly TownBuildingId[]
const houses = Object.keys(HOUSE_BOX) as HouseId[]

// Geometry that other changes add or already draw, copied here so this module stays clear of it.
// The flower beds and street lamps of the ambient scenery (#86), the On air sign (TownBuildings.tsx SIGN_BOX),
// the sky title text and the three clouds of TownSky.tsx.
const FLOWER_BEDS: Box[] = [
  { x: 40, y: 205, w: 90, h: 20 }, { x: 150, y: 205, w: 90, h: 20 },
  { x: 50, y: 446, w: 80, h: 16 }, { x: 150, y: 446, w: 80, h: 16 },
  { x: 880, y: 205, w: 90, h: 20 }, { x: 1000, y: 205, w: 90, h: 20 },
]
const SCENERY_LAMPS: Box[] = [{ x: 274, y: 302, w: 12, h: 38 }, { x: 274, y: 542, w: 12, h: 38 },
  { x: 774, y: 302, w: 12, h: 38 }, { x: 774, y: 542, w: 12, h: 38 }]
const SIGN: Box = { x: 585, y: 190, w: 230, h: 34 }
const TITLE: Box = { x: 20, y: 10, w: 470, h: 26 }
const SKY_CLOUD_BOXES: Box[] = [
  { x: 480, y: 86, w: 240, h: 36 },
  { x: 930, y: 29, w: 160, h: 30 },
  { x: 114, y: 45, w: 152, h: 30 },
]
const TILE_ROW: Box = { x: 0, y: 116, w: 1200, h: 56 }

describe('roof details', () => {
  it('has props on every roof and a chimney on every house', () => {
    for (const id of ids) expect(ROOF_PROPS[id].length, id).toBeGreaterThanOrEqual(2)
    expect(roofBoxes().filter((b) => b.id.endsWith('chimney'))).toHaveLength(3)
  })
  for (const id of ids) {
    const b = BUILDING_BOX[id]
    it(`${id}: props stand on the roof edge, inside the building width`, () => {
      ROOF_PROPS[id].forEach((p, i) => {
        expect(p.box.x, `${p.kind}${i}`).toBeGreaterThanOrEqual(b.x)
        expect(p.box.x + p.box.w, `${p.kind}${i}`).toBeLessThanOrEqual(b.x + b.w)
        expect(p.box.y + p.box.h, `${p.kind}${i}`).toBeLessThanOrEqual(b.y)
      })
    })
  }
  it('keeps every prop inside the view and below the service tiles', () => {
    for (const { id, box } of roofBoxes()) {
      expect(box.x, id).toBeGreaterThanOrEqual(0)
      expect(box.y, id).toBeGreaterThanOrEqual(TILE_ROW.y + TILE_ROW.h)
    }
  })
  it('keeps chimneys on the house roof and clear of the antenna', () => {
    for (const id of houses) {
      const h = HOUSE_BOX[id]
      const c = chimneyBox(id)
      expect(inside(c, { x: h.x, y: h.y, w: h.w, h: 34 }), id).toBe(true)
      expect(c.x, id).toBeGreaterThan(ANTENNAS[id].x + 10)
    }
  })
  it('keeps props off the radio tower, the On air sign and every Kiro hit box', () => {
    const tower: Box = { x: TOWER.x - 14, y: TOWER.topY, w: 28, h: TOWER.baseY - TOWER.topY }
    for (const { id, box } of roofBoxes()) {
      expect(overlap(box, tower), `${id} / tower`).toBe(false)
      expect(overlap(box, SIGN), `${id} / sign`).toBe(false)
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${id} / ${slug}`).toBe(false)
    }
  })
  it('keeps props off the flower beds and lamps that open changes add', () => {
    for (const { id, box } of roofBoxes()) for (const o of [...FLOWER_BEDS, ...SCENERY_LAMPS]) expect(overlap(box, o), id).toBe(false)
  })
  it('keeps props off every building body', () => {
    for (const { id, box } of roofBoxes().filter((b) => !b.id.endsWith('chimney'))) for (const b of Object.values(BUILDING_BOX)) expect(overlap(box, b), id).toBe(false)
  })
  it('does not overlap props with each other', () => {
    const all = roofBoxes()
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
})

describe('sky details', () => {
  it('has extra clouds, a sun and birds', () => {
    expect(SKY_CLOUDS.length).toBeGreaterThanOrEqual(2)
    expect(SUN.r).toBeGreaterThan(0)
    expect(BIRDS.length).toBeGreaterThanOrEqual(2)
  })
  it('stays inside the sky band and above the service tiles', () => {
    for (const { id, box } of skyBoxes()) {
      expect(inside(box, SKY_BOX), id).toBe(true)
      expect(overlap(box, TILE_ROW), `${id} / tiles`).toBe(false)
    }
  })
  it('stays off the title, the existing clouds, the Engineer Kiro and the tower', () => {
    const tower: Box = { x: TOWER.x - 14, y: TOWER.topY, w: 28, h: TOWER.baseY - TOWER.topY }
    for (const { id, box } of skyBoxes()) {
      expect(overlap(box, TITLE), `${id} / title`).toBe(false)
      expect(overlap(box, hitBox(KIRO_SPOT.engineer)), `${id} / engineer`).toBe(false)
      expect(overlap(box, tower), `${id} / tower`).toBe(false)
      for (const c of SKY_CLOUD_BOXES) expect(overlap(box, c), `${id} / cloud`).toBe(false)
    }
  })
  it('does not overlap sky details with each other', () => {
    const all = skyBoxes()
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
})

describe('roof and sky colours', () => {
  it('are palette hex colours', () => {
    for (const c of Object.values(PALETTE.roofSky)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
