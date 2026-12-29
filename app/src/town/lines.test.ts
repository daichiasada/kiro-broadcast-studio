import { describe, expect, it } from 'vitest'
import { ANTENNAS, BUILDING_BOX, DELIVERY, DOORS, CM_SHELF, PROGRAM_SHELF, HOUSE_BOX, KIRO_HIT, KIRO_SPOT, SKY_BOX, STREETS, TOWER, VIEW, VISIT_SPOT, type Box, type Point } from './layout'
import { facadeItems } from './facades'
import { groundBoxes } from './ground'
import { INTERIOR_PROPS, interiorWindow } from './interiors'
import { PALETTE } from './palette'
import { flagBoxes } from './flags'
import { PIPE_POINTS, PIPE_PATH, POLES_D, WIRES_D, WIRE_W, lineBoxes, wirePath, poleParts, POLES, PIPE_W, wireBox, wirePoints, wires, pipeSegments, pipeElbows } from './lines'
import { plantBoxes } from './plants'
import { posterBoxes } from './posters'
import { parkBoxes } from './park'
import { roofBoxes, skyBoxes } from './roofs'
import { HOMES_SIGN, sceneryBoxes } from './scenery'
import { signageBoxes } from './signage'
import { streetBoxes } from './street'
import { tilePropBoxes } from './tileprops'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const hitBox = (p: Point): Box => ({ x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT })

// Geometry drawn elsewhere, copied here so this module stays clear of it (keep in step with TownBuildings.tsx).
const SIGN: Box = { x: 585, y: 190, w: 230, h: 34 }
const TOWER_BOX: Box = { x: TOWER.x - 14, y: TOWER.topY, w: 28, h: TOWER.baseY - TOWER.topY }
const TREES: Point[] = [
  { x: 880, y: 330 }, { x: 960, y: 395 }, { x: 1040, y: 320 }, { x: 1150, y: 390 }, { x: 1120, y: 290 },
  { x: 810, y: 260 }, { x: 810, y: 460 }, { x: 310, y: 250 },
]
const GROUND_PROPS: [string, Box][] = [
  ...TREES.map((t, i): [string, Box] => [`tree${i}`, { x: t.x - 16, y: t.y - 20, w: 32, h: 38 }]),
  ['bench', { x: 990, y: 395, w: 70, h: 14 }],
]

const all = lineBoxes()
const isOwn = (id: string, o: string) => id.startsWith('wire') && o.startsWith('pole')

describe('lines', () => {
  it('has poles, wires, pipe segments, and elbows', () => {
    expect(POLES.length).toBeGreaterThanOrEqual(3)
    expect(wires()).toHaveLength((POLES.length - 1) * 2)
    expect(pipeSegments().length).toBeGreaterThanOrEqual(2)
    expect(pipeElbows()).toHaveLength(pipeSegments().length - 1)
  })
  it('keeps every item, including the sag of the wires, inside the view box', () => {
    for (const { id, box } of all) expect(inside(box, VIEW), id).toBe(true)
    for (const w of wires()) for (const p of wirePoints(w)) expect(inside({ x: p.x, y: p.y, w: 0, h: 0 }, VIEW)).toBe(true)
  })
  it('keeps the parts of a pole inside its box and the wires sagging outward', () => {
    for (const p of POLES) {
      const { stem, arm, insulators } = poleParts(p)
      for (const b of [stem, arm, ...insulators]) expect(inside(b, p)).toBe(true)
    }
    for (const w of wires()) {
      const box = wireBox(w)
      expect(box.w, 'sag').toBeGreaterThan(1)
      expect(box.h).toBeGreaterThan(40)
    }
    expect(PIPE_W).toBeLessThan(5)
  })
  it('stays off the buildings, the houses, the streets, the tower, the sign and the Homes sign', () => {
    const blocks: [string, Box][] = [
      ...Object.entries(BUILDING_BOX), ...Object.entries(HOUSE_BOX),
      ['sky', SKY_BOX], ['tower', TOWER_BOX], ['on air sign', SIGN], ['homes sign', HOMES_SIGN.box],
      ...STREETS.map((s): [string, Box] => [s.id, s.box]),
    ]
    for (const { id, box } of all) for (const [bid, b] of blocks) expect(overlap(box, b), `${id} / ${bid}`).toBe(false)
  })
  it('stays off the house antennas', () => {
    for (const { id, box } of all) for (const [k, a] of Object.entries(ANTENNAS)) expect(overlap(box, { x: a.x - 12, y: a.y - 10, w: 24, h: 30 }), `${id} / ${k}`).toBe(false)
  })
  it('stays off every Kiro hit box, visit point and the sky Kiro', () => {
    const skyCenter: Point = { x: SKY_BOX.x + SKY_BOX.w / 2, y: SKY_BOX.y + SKY_BOX.h / 2 }
    const pts = [...Object.values(KIRO_SPOT), ...Object.values(VISIT_SPOT).flat(), skyCenter]
    for (const { id, box } of all) for (const [i, p] of pts.entries()) expect(overlap(box, hitBox(p)), `${id} / kiro${i}`).toBe(false)
  })
  it('stays off the delivery routes of the tapes and the doors', () => {
    const legs: Box[] = [
      ...Object.values(DELIVERY).flatMap((pts) => pts.slice(1).map((p, i) => ({ x: Math.min(p.x, pts[i].x) - 1, y: Math.min(p.y, pts[i].y) - 1, w: Math.abs(p.x - pts[i].x) + 2, h: Math.abs(p.y - pts[i].y) + 2 }))),
      { x: DOORS.station.x, y: CM_SHELF.y - 10, w: 20, h: 20 },
      { x: DOORS.station.x, y: PROGRAM_SHELF.y - 10, w: 20, h: 20 },
    ]
    for (const { id, box } of all) for (const [i, l] of legs.entries()) expect(overlap(box, l), `${id} / leg${i}`).toBe(false)
  })
  it('stays off the existing trees and bench', () => {
    for (const { id, box } of all) for (const [k, b] of GROUND_PROPS) expect(overlap(box, b), `${id} / ${k}`).toBe(false)
  })
  it('stays off the other enrichments, including the posters, the flags, the park and the signage', () => {
    const others = [
      ...plantBoxes(), ...skyBoxes(), ...roofBoxes(), ...sceneryBoxes(), ...streetBoxes(), ...groundBoxes(), ...tilePropBoxes(), ...signageBoxes(), ...parkBoxes(), ...flagBoxes(), ...posterBoxes(),
      ...facadeItems().map((f, i) => ({ id: `facade${i}`, box: f.box })),
      ...(['agency', 'production'] as const).flatMap((k) => [{ id: `${k}-window`, box: interiorWindow(k) }, ...INTERIOR_PROPS[k].map((p, i) => ({ id: `${k}-prop${i}`, box: p.box }))]),
    ]
    for (const { id, box } of all) for (const o of others) expect(overlap(box, o.box), `${id} / ${o.id}`).toBe(false)
  })
  it('keeps the items apart from each other; a wire only touches the poles of its own line by design', () => {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i]
      const b = all[j]
      if (isOwn(a.id, b.id) || isOwn(b.id, a.id)) continue
      // Two wires of the same side meet end to end at the pole between them (wire i and i + 2).
      if (a.id.startsWith('wire') && b.id.startsWith('wire') && Number(b.id.slice(4)) - Number(a.id.slice(4)) === 2) continue
      // The pipe pieces are one connected run: segments, and elbows meet by design.
      if (/^(pipe|elbow)/.test(a.id) && /^(pipe|elbow)/.test(b.id)) continue
      expect(overlap(a.box, b.box), `${a.id}/${b.id}`).toBe(false)
    }
  })
  it('keeps the points of every wire off all boxes of the other modules', () => {
    const pts = wires().flatMap((w) => wirePoints(w))
    const blockers = [...Object.values(BUILDING_BOX), ...Object.values(HOUSE_BOX), TOWER_BOX, SIGN, ...STREETS.map((s) => s.box), ...GROUND_PROPS.map(([, b]) => b), ...plantBoxes().map((p) => p.box)]
    for (const p of pts) for (const b of blockers) expect(overlap({ x: p.x - 0.5, y: p.y - 0.5, w: 1, h: 1 }, b)).toBe(false)
  })
})

describe('line shapes', () => {
  const f = (v: number) => String(+v.toFixed(2))
  const rect = (b: Box) => `M${f(b.x)} ${f(b.y)}h${f(b.w)}v${f(b.h)}h${f(-b.w)}z`
  it('match the ready-made SVG data', () => {
    expect(WIRES_D).toBe(wires().map(wirePath).join(''))
    // Stems and crossarms first, then the insulators, all in one path.
    expect(POLES_D).toBe(POLES.map((p) => rect(poleParts(p).stem) + rect(poleParts(p).arm)).join('') + POLES.map((p) => poleParts(p).insulators.map(rect).join('')).join(''))
    expect(PIPE_POINTS).toBe(PIPE_PATH.map((p) => `${p.x},${p.y}`).join(' '))
    expect(WIRE_W).toBe(1)
  })
})

describe('line colours', () => {
  it('are palette hex colours', () => {
    for (const c of Object.values(PALETTE.lines)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
