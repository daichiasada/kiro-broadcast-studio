import { describe, expect, it } from 'vitest'
import { ANTENNAS, BUILDING_BOX, DELIVERY, DOORS, FLOOR_BOX, FLOOR_PLATE, HOUSE_BOX, KIRO_SPOT, VISIT_SPOT, hitBox, labelCards, type Box, type Point, SIGN_BOX, STATION_NAME_BOX, TOWER_BOX } from './layout'
import { contrastRatio } from './contrast'
import { PALETTE } from './palette'
import { allDecorationBoxes } from './allBoxes.testkit'
import { FACADES } from './facades'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { TEXTURE_OPACITY, textureBoxes, textureItems, type TextureKind } from './texture'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h

const items = textureItems()
// Streaks inside the facade windows are on the window glass by design. Everything else must keep clear of the windows.
const panes = items.filter((t) => t.id.includes('-pane'))
const rest = items.filter((t) => !t.id.includes('-pane'))
const windows = Object.values(FACADES).flatMap((f) => f.windows.map((w) => w.box))
const cards = labelCards()

describe('texture', () => {
  it('has glass streaks, brick rows, sills and roof shading', () => {
    const kinds = new Set(items.map((t) => t.kind))
    expect([...kinds].sort()).toEqual(['brick', 'roof', 'sill', 'streak'])
    // The station carries no wall texture (art-direction.md section 8); the companies and homes keep it.
    for (const id of Object.keys(BUILDING_BOX).filter((b) => b !== 'station')) expect(items.filter((t) => t.id.startsWith(`${id}-`) && t.kind === 'streak').length, id).toBeGreaterThanOrEqual(3)
    for (const id of Object.keys(HOUSE_BOX)) expect(items.filter((t) => t.id.startsWith(`${id}-`)).length, id).toBeGreaterThanOrEqual(5)
  })
  it('keeps every item inside its own building or house with a positive size', () => {
    for (const t of items) {
      expect(inside(t.box, t.owner), t.id).toBe(true)
      expect(t.box.w > 0 && t.box.h > 0, t.id).toBe(true)
    }
  })
  it('puts every facade window streak inside its window', () => {
    expect(panes.length).toBeGreaterThanOrEqual(10)
    for (const t of panes) expect(windows.some((w) => inside(t.box, w)), t.id).toBe(true)
  })
  it('keeps every other item off the facade windows, doors and awnings', () => {
    const f = Object.values(FACADES).flatMap((x) => [...x.doors, ...x.awnings.map((a) => a.box)])
    for (const t of rest) for (const w of [...windows, ...f]) expect(overlap(t.box, w), t.id).toBe(false)
  })
  it('keeps every item off the text: the sign, the station name, the label cards and the company name rows', () => {
    for (const t of items) {
      expect(overlap(t.box, SIGN_BOX), `${t.id} / sign`).toBe(false)
      expect(overlap(t.box, STATION_NAME_BOX), `${t.id} / station name`).toBe(false)
      expect(overlap(t.box, TOWER_BOX), `${t.id} / tower`).toBe(false)
      for (const c of cards) expect(overlap(t.box, c), `${t.id} / card`).toBe(false)
    }
    // The company name is drawn at 26 under the top edge with room for descenders.
    for (const id of ['agency', 'production'] as const) {
      const b = BUILDING_BOX[id]
      for (const t of items.filter((x) => x.id.startsWith(`${id}-`))) expect(overlap(t.box, { x: b.x, y: b.y, w: b.w, h: 32 }), t.id).toBe(false)
    }
    // The station props and floor plates (layout.ts) carry text too.
    for (const t of items) for (const p of Object.values(FLOOR_PLATE)) expect(overlap(t.box, p.box), `${t.id} / plate`).toBe(false)
  })
  it('keeps every item off every Kiro hit box, visit point, door and delivery point', () => {
    const pts = [...Object.values(VISIT_SPOT).flat(), ...Object.values(DOORS), ...DELIVERY.agency, ...DELIVERY.production]
    for (const t of items) {
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(t.box, hitBox(p)), `${t.id} / ${slug}`).toBe(false)
      for (const p of pts) expect(pointIn(p, t.box), `${t.id} ${p.x},${p.y}`).toBe(false)
      for (const a of Object.values(ANTENNAS)) expect(pointIn(a, t.box), `${t.id} / antenna`).toBe(false)
    }
  })
  it('keeps every item off the interior props of the company buildings', () => {
    for (const t of items) for (const c of ['agency', 'production'] as const) INTERIOR_PROPS[c].forEach((p, i) => expect(overlap(t.box, p.box), `${t.id} / ${c} prop${i}`).toBe(false))
  })
  it('keeps the wall items off the glass of the company buildings', () => {
    for (const t of items.filter((x) => x.kind === 'brick' || x.kind === 'sill')) for (const c of ['agency', 'production'] as const) expect(overlap(t.box, interiorWindow(c)), t.id).toBe(false)
  })
  it('keeps every item off every other decoration module', () => {
    const others = allDecorationBoxes(['texture', 'facades']).filter((o) => !o.id.endsWith('-window'))
    for (const t of textureBoxes()) for (const o of others) expect(overlap(t.box, o.box), `${t.id} / ${o.id}`).toBe(false)
  })
  it('keeps the large glass streaks inside the glass of their company building or station floor', () => {
    for (const t of items.filter((x) => /-glass\d$/.test(x.id) && !x.id.startsWith('home'))) {
      const id = t.id.split('-')[0]
      const g = id === 'station' ? Object.values(FLOOR_BOX) : [interiorWindow(id as 'agency' | 'production')]
      expect(g.some((b) => inside(t.box, b)), t.id).toBe(true)
    }
  })
  it('does not overlap items of the same kind with each other', () => {
    for (let i = 0; i < rest.length; i++) for (let j = i + 1; j < rest.length; j++) expect(overlap(rest[i].box, rest[j].box), `${rest[i].id}/${rest[j].id}`).toBe(false)
  })
})

describe('texture colours', () => {
  it('are palette hex colours', () => {
    for (const c of Object.values(PALETTE.texture)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
  it('stay at low opacity', () => {
    for (const [k, o] of Object.entries(TEXTURE_OPACITY)) expect(o, k).toBeLessThanOrEqual(0.5)
    expect(TEXTURE_OPACITY.streak).toBeLessThanOrEqual(0.3)
  })
  // Blend a colour over a background at an opacity, like the browser does.
  const blend = (fg: string, bg: string, a: number) => {
    const ch = (c: string, i: number) => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16)
    return `#${[0, 1, 2].map((i) => Math.round(ch(fg, i) * a + ch(bg, i) * (1 - a)).toString(16).padStart(2, '0')).join('')}`
  }
  const over: Record<TextureKind, [string, string[]]> = {
    streak: [PALETTE.texture.glass, [PALETTE.window, PALETTE.house]],
    brick: [PALETTE.texture.brick, [PALETTE.building.agency, PALETTE.building.production, PALETTE.building.station, PALETTE.house]],
    sill: [PALETTE.texture.sill, [PALETTE.building.agency, PALETTE.building.production, PALETTE.building.station, PALETTE.house]],
    roof: [PALETTE.texture.shade, [PALETTE.roof]],
  }
  for (const [kind, [fg, bgs]] of Object.entries(over)) {
    it(`${kind} texture keeps the text 4.5:1 or more on its backgrounds`, () => {
      for (const bg of bgs) expect(contrastRatio(PALETTE.text, blend(fg, bg, TEXTURE_OPACITY[kind as TextureKind])), `${kind} on ${bg}`).toBeGreaterThanOrEqual(4.5)
    })
  }
})
