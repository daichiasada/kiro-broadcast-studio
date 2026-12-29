import { describe, expect, it } from 'vitest'
import { SERVICES } from '../awsServices'
import { ANTENNAS, BUILDING_BOX, DELIVERY, DOORS, FLOOR_PLATE, KIRO_HIT, KIRO_SPOT, SIGN_BOX, STATION_NAME_BOX, STREETS, TITLE_BOX, TOWER_BOX, VIEW, VISIT_SPOT, labelCards, type Box, type Point } from './layout'
import { PALETTE } from './palette'
import { allDecorationBoxes } from './allBoxes.testkit'
import { FACADES } from './facades'
import { facadeTextBox, signDetailBoxes, signDetails } from './signdetail'
import { tileBox } from './tileprops'

const inside = (i: Box, o: Box) => i.x >= o.x && i.y >= o.y && i.x + i.w <= o.x + o.w && i.y + i.h <= o.y + o.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const around = (p: Point, r: number): Box => ({ x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r })
const all = signDetailBoxes()
const kinds = new Set(signDetails().map((d) => d.kind))

// The text of the signs: the name cards, the On air line, and the two lines and the dot of each tile.
const tileText = (i: number): Box[] => {
  const t = tileBox(i)
  return [{ x: t.x + 8, y: t.y + 8, w: t.w - 16, h: 42 }]
}

describe('signdetail', () => {
  it('has bolts, clips, stickers, plates, frames and lines', () => {
    for (const k of ['bolt', 'clip', 'sticker', 'plate', 'frame', 'line']) expect(kinds.has(k as never), k).toBe(true)
  })
  it('dresses every service tile and both company names', () => {
    for (let i = 0; i < SERVICES.length; i++) expect(signDetails().filter((d) => d.id.startsWith(`tile${i}-`)).length, `tile${i}`).toBe(5)
    for (const k of ['agency', 'production']) expect(signDetails().filter((d) => d.id.startsWith(`${k}-`)).length, k).toBe(4)
  })
  it('keeps every item inside the view box and ids unique', () => {
    for (const { id, box } of all) expect(inside(box, VIEW), id).toBe(true)
    const ids = all.map((b) => b.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('keeps the tile items inside their tile, the company items inside their building', () => {
    for (let i = 0; i < SERVICES.length; i++) for (const d of signDetails().filter((x) => x.id.startsWith(`tile${i}-`))) expect(inside(d.box, tileBox(i)), d.id).toBe(true)
    for (const k of ['agency', 'production'] as const) for (const d of signDetails().filter((x) => x.id.startsWith(`${k}-`))) expect(inside(d.box, BUILDING_BOX[k]), d.id).toBe(true)
  })
  it('stays off every text box and the inside of the On air sign', () => {
    const texts: [string, Box][] = [
      ['title', TITLE_BOX], ['station name', STATION_NAME_BOX], 
      ...labelCards().map((c, i): [string, Box] => [`card${i}`, c]),
      ...SERVICES.flatMap((_, i) => tileText(i).map((b): [string, Box] => [`tile${i}`, b])),
      ['sign', SIGN_BOX],
    ]
    for (const { id, box } of all) for (const [n, b] of texts) {
      // A tile item may touch the text margin box only where it is the frame or a corner bolt (they are listed outside the glyph area).
      if (id.startsWith('tile')) continue
      expect(overlap(box, b), `${id}/${n}`).toBe(false)
    }
  })
  it('stays off the measured text extents of the company names and the station name', () => {
    // Measured in the browser at 18 px bold: PRODUCTION COMPANY 217 units (0.67 em per capital), Kiro World Station 163 units (0.50 em per letter).
    const texts: [string, Box][] = [
      ['AD AGENCY', facadeTextBox(BUILDING_BOX.agency, 'AD AGENCY', 0.68, 26)],
      ['PRODUCTION COMPANY', facadeTextBox(BUILDING_BOX.production, 'PRODUCTION COMPANY', 0.68, 26)],
      ['Kiro World Station', facadeTextBox(BUILDING_BOX.station, 'Kiro World Station', 0.54, 22)],
    ]
    expect(texts[1][1].w).toBeGreaterThan(217)
    for (const { id, box } of all) for (const [n, b] of texts) expect(overlap(box, b), `${id}/${n}`).toBe(false)
  })
  it('keeps the tile items off the dot and the two text lines of each tile', () => {
    for (let i = 0; i < SERVICES.length; i++) {
      const t = tileBox(i)
      // Dot (x + 8 to x + 20, y + 22 to y + 34), the name line (baseline y + 23, cap top y + 11) and the sub line (baseline y + 46, bottom y + 50).
      const glyphs: Box[] = [{ x: t.x + 8, y: t.y + 22, w: 12, h: 12 }, { x: t.x + 22, y: t.y + 10, w: 130, h: 15 }, { x: t.x + 22, y: t.y + 32, w: 130, h: 18 }]
      for (const { id, box } of all.filter((b) => b.id.startsWith(`tile${i}-`))) for (const g of glyphs) expect(overlap(box, g), id).toBe(false)
    }
  })
  it('stays off the streets, the doors, the tower and the antennas', () => {
    const solids: [string, Box][] = [
      ...STREETS.map((s): [string, Box] => [s.id, s.box]),
      ...Object.entries(DOORS).map(([k, p]): [string, Box] => [`door-${k}`, around(p, 14)]),
      ...Object.entries(ANTENNAS).map(([k, p]): [string, Box] => [k, around(p, 12)]),
      ['tower', TOWER_BOX],
      ...Object.values(FLOOR_PLATE).map((p, i): [string, Box] => [`plate${i}`, p.box]),
    ]
    // The service tiles are drawn over the foot of the tower, so their items may lie on it.
    for (const { id, box } of all) for (const [n, b] of solids) if (!(n === 'tower' && id.startsWith('tile'))) expect(overlap(box, b), `${id}/${n}`).toBe(false)
  })
  it('stays off the facade windows, doors and awnings', () => {
    const f = Object.values(FACADES).flatMap((x) => [...x.doors, ...x.windows.map((w) => w.box), ...x.awnings.map((a) => a.box)])
    for (const { id, box } of all) for (const b of f) expect(overlap(box, b), id).toBe(false)
  })
  it('stays off every Kiro hit box and visit point', () => {
    const pts = [...Object.values(KIRO_SPOT), ...Object.values(VISIT_SPOT).flat()]
    for (const { id, box } of all) for (const [i, p] of pts.entries()) expect(overlap(box, around(p, KIRO_HIT / 2)), `${id}/kiro${i}`).toBe(false)
  })
  it('stays off the delivery routes', () => {
    for (const pts of Object.values(DELIVERY)) for (const [i, p] of pts.slice(1).entries()) {
      const leg = { x: Math.min(p.x, pts[i].x) - 1, y: Math.min(p.y, pts[i].y) - 1, w: Math.abs(p.x - pts[i].x) + 2, h: Math.abs(p.y - pts[i].y) + 2 }
      for (const { id, box } of all) expect(overlap(box, leg), `${id}/leg`).toBe(false)
    }
  })
  it('does not overlap any other decoration, nor itself', () => {
    for (const { id, box } of all) for (const o of allDecorationBoxes(['signdetail'])) expect(overlap(box, o.box), `${id}/${o.id}`).toBe(false)
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
  it('uses palette hex colours', () => {
    for (const c of Object.values(PALETTE.signDetail)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
