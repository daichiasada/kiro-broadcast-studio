import { describe, expect, it } from 'vitest'
import type { Box } from './layout'
import { PALETTE } from './palette'
import { MIN_PROP, RADIUS, SIZE, SLOT_RADIUS, STROKE, deskWithMonitors, inset, isInside, isReadable, lamp, onFloor, propBox, shelfUnit, sofa, tv } from './style'

const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const bottom = (b: Box) => b.y + b.h

describe('style tokens', () => {
  it('uses the art direction values', () => {
    expect(STROKE).toBe(2)
    expect(RADIUS).toBe(4)
    expect(SLOT_RADIUS).toBe(2)
    expect(MIN_PROP).toBe(10)
  })
  it('keeps every prop size readable and no taller than a Kiro (54 units)', () => {
    for (const [k, s] of Object.entries(SIZE)) {
      expect(s.w, k).toBeGreaterThanOrEqual(k === 'lamp' ? 8 : MIN_PROP)
      expect(s.h, k).toBeLessThanOrEqual(54)
    }
  })
  it('adds the unified interior palette keys', () => {
    for (const k of ['wall', 'floor', 'sofa', 'rack'] as const) expect(PALETTE.interior[k]).toMatch(/^#[0-9a-f]{6}$/i)
  })
})

describe('box helpers', () => {
  it('puts a box on the floor line', () => {
    expect(bottom(onFloor(10, 200, 20, 30))).toBe(200)
  })
  it('rounds to whole units and checks size and containment', () => {
    expect(propBox(1.4, 2.6, 10.5, 9.4)).toEqual({ x: 1, y: 3, w: 11, h: 9 })
    expect(isReadable({ x: 0, y: 0, w: 10, h: 10 })).toBe(true)
    expect(isReadable({ x: 0, y: 0, w: 9, h: 40 })).toBe(false)
    expect(isInside(inset({ x: 0, y: 0, w: 20, h: 20 }, 3), { x: 0, y: 0, w: 20, h: 20 })).toBe(true)
    expect(isInside({ x: -1, y: 0, w: 5, h: 5 }, { x: 0, y: 0, w: 20, h: 20 })).toBe(false)
  })
})

describe('prop helpers', () => {
  it('stands the TV on its stand, centred, with the screen inside the body', () => {
    const t = tv(100, 300)
    expect(bottom(t.stand)).toBe(300)
    expect(bottom(t.body)).toBe(t.stand.y)
    expect(t.stand.x + t.stand.w / 2).toBe(t.body.x + t.body.w / 2)
    expect(isInside(t.screen, t.body)).toBe(true)
    expect(t.body.w).toBe(SIZE.tv.w)
    expect(tv(100, 300, 44).body.w).toBe(44)
  })
  it('builds a sofa of non-overlapping parts standing on the floor', () => {
    const s = sofa(50, 300)
    expect(Math.max(...Object.values(s).map(bottom))).toBe(300)
    expect(overlap(s.back, s.seat)).toBe(false)
    expect(overlap(s.armL, s.seat)).toBe(false)
    expect(overlap(s.armR, s.seat)).toBe(false)
    expect(s.armR.x + s.armR.w - s.armL.x).toBe(SIZE.sofa.w)
  })
  it('builds a lamp whose pole ends on the floor under the shade', () => {
    const l = lamp(40, 300)
    expect(bottom(l.pole)).toBe(300)
    expect(l.shade.y).toBe(300 - SIZE.lamp.h)
    expect(isInside(l.pole, { x: l.shade.x, y: l.shade.y, w: l.shade.w, h: SIZE.lamp.h })).toBe(true)
  })
  it('builds a shelf with cols x rows slots inside the frame and apart', () => {
    const { frame, slots } = shelfUnit(20, 300, 3, 2)
    expect(slots).toHaveLength(6)
    expect(bottom(frame)).toBe(300)
    for (const s of slots) expect(isInside(s, frame)).toBe(true)
    for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++) expect(overlap(slots[i], slots[j])).toBe(false)
  })
  it('builds a desk with evenly spread monitors resting on the top', () => {
    const d = deskWithMonitors(0, 300, 3)
    expect(bottom(d.top)).toBe(300)
    expect(d.screens).toHaveLength(3)
    for (const s of d.screens) {
      expect(bottom(s)).toBe(d.top.y)
      expect(s.x).toBeGreaterThanOrEqual(d.top.x)
      expect(s.x + s.w).toBeLessThanOrEqual(d.top.x + d.top.w)
    }
    for (let i = 1; i < 3; i++) expect(d.screens[i].x).toBeGreaterThanOrEqual(d.screens[i - 1].x + d.screens[i - 1].w)
  })
})
