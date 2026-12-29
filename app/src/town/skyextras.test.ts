import { describe, expect, it } from 'vitest'
import { KIRO_HIT, KIRO_SPOT, SIGN_BOX, SKY_BOX, TOWER_BOX, type Box, type Point } from './layout'
import { PALETTE } from './palette'
import { BIRDS, SKY_CLOUDS, cloudBox, sunBox } from './roofs'
import { allDecorationBoxes } from './allBoxes.testkit'
import { BALLOON, BALLOON_BASKET, BALLOON_STRINGS, CONTRAIL, FLOCK, MAIN_CLOUDS, balloonBox, cloudShade, shadedClouds, skyExtraBoxes } from './skyextras'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

// Text and cards in the sky band: the title (drawn at 18px from x 20) and the row of service tiles.
const TITLE: Box = { x: 20, y: 10, w: 470, h: 26 }
const TILE_ROW: Box = { x: 0, y: 116, w: 1200, h: 56 }
const all = skyExtraBoxes()

describe('sky extras', () => {
  it('has a contrail, a flock of at least three birds and a balloon', () => {
    expect(all.some((b) => b.id === 'contrail')).toBe(true)
    expect(FLOCK.length).toBeGreaterThanOrEqual(3)
    expect(all.some((b) => b.id === 'balloon')).toBe(true)
  })
  it('keeps every drawn extent inside the sky band, above the tiles and off the title, tower, sign and Engineer Kiro', () => {
    for (const { id, box } of all) {
      expect(inside(box, SKY_BOX), id).toBe(true)
      for (const [n, o] of [['tiles', TILE_ROW], ['title', TITLE], ['tower', TOWER_BOX], ['sign', SIGN_BOX], ['engineer', hitBox(KIRO_SPOT.engineer)], ['sun', sunBox]] as [string, Box][]) expect(overlap(box, o), `${id}/${n}`).toBe(false)
    }
  })
  it('stays off every cloud, including its outline, and off the existing birds', () => {
    const clouds = [...MAIN_CLOUDS, ...SKY_CLOUDS].map((c) => ({ ...cloudBox(c), x: c.cx - c.rx - 1, y: c.cy - c.ry - 1, w: 2 * c.rx + 2, h: 2 * c.ry + 2 }))
    for (const { id, box } of all) {
      for (const c of clouds) expect(overlap(box, c), `${id}/cloud`).toBe(false)
      for (const b of BIRDS) expect(overlap(box, b), `${id}/bird`).toBe(false)
    }
  })
  it('does not overlap any other decoration, nor itself', () => {
    const others = allDecorationBoxes(['skyextras'])
    for (const { id, box } of all) for (const o of others) expect(overlap(box, o.box), `${id}/${o.id}`).toBe(false)
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i].box, all[j].box), `${all[i].id}/${all[j].id}`).toBe(false)
  })
  it('keeps the contrail and balloon parts inside their boxes', () => {
    const t = all.find((b) => b.id === 'contrail')!.box
    for (const [x, y] of [[CONTRAIL.x0, CONTRAIL.y0], [CONTRAIL.x1, CONTRAIL.y1]]) expect(inside({ x: x - CONTRAIL.w / 2, y: y - CONTRAIL.w / 2, w: CONTRAIL.w, h: CONTRAIL.w }, t)).toBe(true)
    const b = balloonBox()
    expect(inside(BALLOON_BASKET, b)).toBe(true)
    expect(inside({ x: BALLOON.cx - BALLOON.rx, y: BALLOON.cy - BALLOON.ry, w: 2 * BALLOON.rx, h: 2 * BALLOON.ry }, b)).toBe(true)
    for (const [x1, y1, x2, y2] of BALLOON_STRINGS) for (const [x, y] of [[x1, y1], [x2, y2]]) expect(inside({ x, y, w: 0, h: 0 }, b)).toBe(true)
  })
  it('puts each cloud shade wholly inside its cloud', () => {
    expect(shadedClouds()).toHaveLength(MAIN_CLOUDS.length + SKY_CLOUDS.length)
    for (const c of shadedClouds()) {
      const s = cloudShade(c)
      // Every corner of the shade's bounding box lies inside the cloud ellipse only if the ellipse itself does: test the lowest and widest points.
      const inCloud = (x: number, y: number) => ((x - c.cx) / c.rx) ** 2 + ((y - c.cy) / c.ry) ** 2 <= 1
      for (let a = 0; a < 360; a += 5) {
        const r = (a * Math.PI) / 180
        expect(inCloud(s.cx + s.rx * Math.cos(r), s.cy + s.ry * Math.sin(r))).toBe(true)
      }
    }
  })
  it('uses palette hex colours', () => {
    for (const c of Object.values(PALETTE.skyExtras)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
