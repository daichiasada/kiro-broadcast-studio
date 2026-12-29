import { describe, expect, it } from 'vitest'
import { SERVICES } from '../awsServices'
import { BUILDING_BOX, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, SKY_BOX, TOWER, VIEW, type Box, type Point } from './layout'
import { facadeItems } from './facades'
import { groundBoxes } from './ground'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { PALETTE } from './palette'
import { roofBoxes, skyBoxes } from './roofs'
import { sceneryBoxes } from './scenery'
import { streetBoxes } from './street'
import { MINI_CLOUDS, SKY_PROPS, TILE_STANDS, tileBox, tilePropBoxes } from './tileprops'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

// Geometry drawn elsewhere, copied here so this module stays clear of it (keep in step with TownSky.tsx and TownBuildings.tsx).
const TITLE: Box = { x: 20, y: 10, w: 470, h: 26 }
const SIGN: Box = { x: 585, y: 190, w: 230, h: 34 }
const TOWER_BOX: Box = { x: TOWER.x - 14, y: TOWER.topY, w: 28, h: TOWER.baseY - TOWER.topY }
// The big cloud (ellipses at 600/545/665) as one box, and the two other clouds of TownSky.tsx.
const CLOUDS: Box[] = [
  { x: 480, y: 74, w: 242, h: 48 },
  { x: 930, y: 29, w: 160, h: 30 },
  { x: 114, y: 45, w: 152, h: 30 },
]
// The Engineer speech bubble, shown above and right of the cloud Kiro.
const BUBBLE: Box = { x: 640, y: 0, w: 260, h: 82 }
const GROUND_Y = 180

const all = tilePropBoxes()

describe('tile props', () => {
  it('has stands for every tile, racks, antennas and mini clouds', () => {
    expect(TILE_STANDS).toHaveLength(SERVICES.length)
    expect(SKY_PROPS.filter((p) => p.kind === 'rack').length).toBeGreaterThanOrEqual(2)
    expect(SKY_PROPS.filter((p) => p.kind === 'antenna').length).toBeGreaterThanOrEqual(2)
    expect(MINI_CLOUDS.length).toBeGreaterThanOrEqual(3)
  })
  it('keeps every item inside the view box and the sky band', () => {
    for (const { id, box } of all) {
      expect(inside(box, VIEW), id).toBe(true)
      expect(inside(box, SKY_BOX), id).toBe(true)
    }
  })
  it('keeps the stands above the ground and clear of every tile and its label', () => {
    const tiles = SERVICES.map((_, i) => tileBox(i))
    for (const { id, box } of all) {
      expect(box.y + box.h, id).toBeLessThanOrEqual(box.y < 116 ? 116 : GROUND_Y)
      for (const t of tiles) expect(overlap(box, t), `${id} / tile`).toBe(false)
    }
  })
  it('keeps stands directly under their tile', () => {
    for (const s of TILE_STANDS) {
      const t = tileBox(s.tile)
      for (const f of s.feet) {
        expect(f.x, `tile${s.tile}`).toBeGreaterThanOrEqual(t.x)
        expect(f.x + f.w, `tile${s.tile}`).toBeLessThanOrEqual(t.x + t.w)
        expect(f.y, `tile${s.tile}`).toBeGreaterThanOrEqual(t.y + t.h)
      }
    }
  })
  it('keeps racks and antennas on the tile row top edge', () => {
    for (const [i, p] of SKY_PROPS.entries()) expect(p.box.y + p.box.h, `${p.kind}${i}`).toBe(114)
  })
  it('stays off the title, the clouds, the bubble, the tower and the sign', () => {
    for (const { id, box } of all) {
      expect(overlap(box, TITLE), `${id} / title`).toBe(false)
      expect(overlap(box, BUBBLE), `${id} / bubble`).toBe(false)
      expect(overlap(box, TOWER_BOX), `${id} / tower`).toBe(false)
      expect(overlap(box, SIGN), `${id} / sign`).toBe(false)
    }
    for (const { id, box } of all) for (const c of CLOUDS) expect(overlap(box, c), `${id} / cloud`).toBe(false)
  })
  it('stays off every Kiro hit box, including a Kiro in the sky', () => {
    const skyCenter: Point = { x: SKY_BOX.x + SKY_BOX.w / 2, y: SKY_BOX.y + SKY_BOX.h / 2 }
    for (const { id, box } of all) {
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${id} / ${slug}`).toBe(false)
      expect(overlap(box, hitBox(skyCenter)), `${id} / sky Kiro`).toBe(false)
    }
  })
  it('stays off the sun, birds, small clouds and the other enrichments', () => {
    const others = [
      ...skyBoxes(), ...roofBoxes(), ...sceneryBoxes(), ...streetBoxes(), ...groundBoxes(),
      ...facadeItems().map((f, i) => ({ id: `facade${i}`, box: f.box })),
      ...Object.values(BUILDING_BOX).map((box, i) => ({ id: `building${i}`, box })),
      ...Object.values(HOUSE_BOX).map((box, i) => ({ id: `house${i}`, box })),
      ...(['agency', 'production'] as const).flatMap((k) => [{ id: `${k}-window`, box: interiorWindow(k) }, ...INTERIOR_PROPS[k].map((p, i) => ({ id: `${k}-prop${i}`, box: p.box }))]),
    ]
    for (const { id, box } of all) for (const o of others) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
  })
  it('does not overlap items with each other', () => {
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
      }
    }
  })
  it('leaves out the cable where it would cross the tower', () => {
    expect(TILE_STANDS.filter((s) => s.cable === null).length).toBeGreaterThanOrEqual(1)
    for (const s of TILE_STANDS) if (s.cable) expect(overlap(s.cable, TOWER_BOX), `tile${s.tile}`).toBe(false)
  })
})

describe('tile prop colours', () => {
  it('are palette hex colours', () => {
    for (const c of Object.values(PALETTE.tileProps)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
