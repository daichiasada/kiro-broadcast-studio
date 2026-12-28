import { describe, expect, it } from 'vitest'
import { HABIT_IDS } from '../persona'
import { GHOST_EYES } from './kiroGhost'
import { eyeShape, habitPose } from './kiroExpressions'

describe('eyeShape (R15.6)', () => {
  it('maps the Kiro state to an eye shape', () => {
    expect(eyeShape('idle', false).shape).toBe('normal')
    expect(eyeShape('move', false).shape).toBe('normal')
    expect(eyeShape('work', false).shape).toBe('focused')
    expect(eyeShape('happy', false).shape).toBe('happy')
    expect(eyeShape('alert', false).shape).toBe('wide')
  })

  it('closes the eyes while blinking, except in the happy state (R15.9)', () => {
    for (const s of ['idle', 'move', 'work', 'alert'] as const) expect(eyeShape(s, true).shape).toBe('closed')
    expect(eyeShape('happy', true).shape).toBe('happy')
  })

  it('derives the normal eyes from the traced icon', () => {
    const { eyes } = eyeShape('idle', false)
    expect(eyes).toHaveLength(2)
    eyes.forEach((e, i) => {
      expect(e).toEqual({ kind: 'ellipse', ...GHOST_EYES[i] })
    })
  })

  it('keeps two eyes in every shape, wide taller than normal, closed flatter', () => {
    for (const s of ['idle', 'work', 'happy', 'alert'] as const) expect(eyeShape(s, false).eyes).toHaveLength(2)
    const ry = (shape: ReturnType<typeof eyeShape>) => {
      const e = shape.eyes[0]
      return e.kind === 'ellipse' ? e.ry : 0
    }
    expect(ry(eyeShape('alert', false))).toBeGreaterThan(ry(eyeShape('idle', false)))
    expect(ry(eyeShape('work', false))).toBeLessThan(ry(eyeShape('idle', false)))
    expect(ry(eyeShape('idle', true))).toBeLessThan(2)
    expect(eyeShape('happy', false).eyes.every((e) => e.kind === 'arc')).toBe(true)
  })
})

describe('habitPose (R15.10)', () => {
  it('is neutral at t=0 and t=1 for every habit', () => {
    for (const h of HABIT_IDS) {
      for (const t of [0, 1]) {
        const p = habitPose(h, t)
        expect(p.eyeDx, `${h} ${t}`).toBe(0)
        expect(p.eyeDy, `${h} ${t}`).toBe(0)
        for (const v of Object.values(p.props)) expect(v, `${h} ${t}`).toEqual({ dx: 0, dy: 0, rot: 0 })
      }
    }
  })

  it('stays within small bounds for every habit at every step', () => {
    for (const h of HABIT_IDS) {
      for (let i = 0; i <= 120; i++) {
        const p = habitPose(h, i / 120)
        expect(Math.abs(p.eyeDx), h).toBeLessThanOrEqual(3)
        expect(Math.abs(p.eyeDy), h).toBeLessThanOrEqual(4)
        for (const v of Object.values(p.props)) {
          expect(Math.abs(v.dx), h).toBeLessThanOrEqual(20)
          expect(Math.abs(v.dy), h).toBeLessThanOrEqual(20)
          expect(Math.abs(v.rot), h).toBeLessThanOrEqual(90)
        }
      }
    }
  })

  it('actually moves something in the middle of every habit', () => {
    for (const h of HABIT_IDS) {
      const moved = [0.2, 0.25, 0.5, 0.75].some((t) => {
        const p = habitPose(h, t)
        return p.eyeDx !== 0 || p.eyeDy !== 0 || Object.values(p.props).some((v) => v.dx !== 0 || v.dy !== 0 || v.rot !== 0)
      })
      expect(moved, h).toBe(true)
    }
  })

  it('is a pure function and clamps t outside 0..1 to neutral', () => {
    expect(habitPose('clap', 0.4)).toEqual(habitPose('clap', 0.4))
    expect(habitPose('look-around', -1).eyeDx).toBe(0)
    expect(habitPose('look-around', 2).eyeDx).toBe(0)
  })

  it('looks left, then right, in look-around', () => {
    expect(habitPose('look-around', 0.25).eyeDx).toBeLessThan(0)
    expect(habitPose('look-around', 0.75).eyeDx).toBeGreaterThan(0)
  })

  it('moves only the prop of its own habit', () => {
    expect(Object.keys(habitPose('turn-wrench', 0.5).props)).toEqual(['wrench'])
    expect(habitPose('turn-wrench', 0.5).props.wrench?.rot).toBe(90)
  })
})
