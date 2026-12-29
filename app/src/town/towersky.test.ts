import { describe, expect, it } from 'vitest'
import { KIRO_SPOT, SIGN_BOX, SKY_BOX, TILE_ROW, TITLE_BOX, TOWER, TOWER_BOX, VIEW, hitBox, type Box } from './layout'
import { PALETTE } from './palette'
import { BIRDS, SKY_CLOUDS, cloudBox, sunBox } from './roofs'
import { MAIN_CLOUDS } from './skyextras'
import { allDecorationBoxes } from './allBoxes.testkit'
import { BEACON, HILLS, HORIZON_OPACITY, INSULATOR_YS, LATTICE_RUNS, SKYLINE, hillPath, insulatorRects, latticeBox, latticePath, skylineRects, towerHalfW, towerSkyBoxes } from './towersky'

const inside = (b: Box, o: Box) => b.x >= o.x && b.y >= o.y && b.x + b.w <= o.x + o.w && b.y + b.h <= o.y + o.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const all = towerSkyBoxes()

describe('tower and horizon details', () => {
  it('has lamps, insulators, hills and a skyline, and a faint horizon', () => {
    for (const id of ['beacon', 'hills0', 'skyline0', 'insulator0']) expect(all.some((b) => b.id === id), id).toBe(true)
    expect(insulatorRects()).toHaveLength(INSULATOR_YS.length * 2)
    expect(HORIZON_OPACITY).toBeLessThanOrEqual(0.5)
  })
  it('keeps the lattice inside the tower box, above the station roof and with a brace in every panel', () => {
    for (const ys of LATTICE_RUNS) {
      expect(inside(latticeBox(ys), TOWER_BOX)).toBe(true)
      expect(latticePath(ys).match(/L/g)).toHaveLength(ys.length - 1)
      for (const y of ys) expect(towerHalfW(y)).toBeGreaterThan(1)
    }
  })
  it('stays inside the view and off the tiles, title, sign, Engineer Kiro, sun, clouds and birds', () => {
    const clouds = [...MAIN_CLOUDS, ...SKY_CLOUDS].map((c) => ({ x: c.cx - c.rx - 1, y: c.cy - c.ry - 1, w: 2 * c.rx + 2, h: 2 * c.ry + 2 }))
    for (const { id, box } of all) {
      expect(inside(box, VIEW) && inside(box, { ...SKY_BOX, h: 240 }), id).toBe(true)
      const avoid: [string, Box][] = [['title', TITLE_BOX], ['sign', SIGN_BOX], ['engineer', hitBox(KIRO_SPOT.engineer)], ['sun', sunBox], ...BIRDS.map((b, i): [string, Box] => [`bird${i}`, b]), ...SKY_CLOUDS.map((c, i): [string, Box] => [`cloud${i}`, cloudBox(c)]), ...clouds.map((c, i): [string, Box] => [`maincloud${i}`, c])]
      avoid.push(['tiles', TILE_ROW])
      for (const [n, o] of avoid) expect(overlap(box, o), `${id}/${n}`).toBe(false)
    }
  })
  it('puts the lamps above the tip and the insulators on the tower edge below the tiles', () => {
    expect(BEACON.y + BEACON.h).toBeLessThanOrEqual(TOWER.topY)
    for (const b of insulatorRects()) {
      expect(b.y).toBeGreaterThanOrEqual(TILE_ROW.y + TILE_ROW.h)
      expect(Math.abs(b.x + b.w / 2 - TOWER.x)).toBeGreaterThan(towerHalfW(b.y) - 2)
    }
  })
  it('keeps the skyline blocks and the hill humps inside their boxes', () => {
    for (const r of SKYLINE) for (const b of skylineRects(r)) expect(inside(b, r)).toBe(true)
    for (const r of HILLS) for (const n of hillPath(r).match(/-?\d+(\.\d+)?/g)!.map(Number).filter((_, i) => i % 2 === 1)) expect(n >= r.y && n <= r.y + r.h || n === r.y - r.h).toBe(true)
  })
  it('does not overlap any other decoration, nor itself', () => {
    for (const { id, box } of all) for (const o of allDecorationBoxes(['towersky'])) expect(overlap(box, o.box), `${id}/${o.id}`).toBe(false)
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
  it('uses palette hex colours', () => {
    for (const c of Object.values(PALETTE.towerSky)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
