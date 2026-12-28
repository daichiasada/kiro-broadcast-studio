import { describe, expect, it } from 'vitest'
import {
  AMBIENT_MAX_MS, AMBIENT_MIN_MS, BLINK_MAX_MS, BLINK_MIN_MS, HABIT_MAX_MS, HABIT_MIN_MS,
  bubbleFor, nextAmbientMs, nextBlinkMs, nextHabitMs, pickAmbient, type PickInput,
} from './ambient'
import ambientSource from './ambient.ts?raw'
import aliveSource from './useAlive.ts?raw'

describe('timing bounds (R15.9, R15.10, R15.11, R15.15)', () => {
  it('keeps every gap inside its range at both ends of the random source', () => {
    expect(nextBlinkMs(() => 0)).toBe(BLINK_MIN_MS)
    expect(nextBlinkMs(() => 0.999999)).toBeLessThanOrEqual(BLINK_MAX_MS)
    expect(nextHabitMs(() => 0)).toBe(HABIT_MIN_MS)
    expect(nextHabitMs(() => 0.999999)).toBeLessThanOrEqual(HABIT_MAX_MS)
    expect(nextAmbientMs(() => 0)).toBe(AMBIENT_MIN_MS)
    expect(nextAmbientMs(() => 0.999999)).toBeLessThanOrEqual(AMBIENT_MAX_MS)
  })
  it('respects the flash-rule floors', () => {
    expect(BLINK_MIN_MS).toBeGreaterThanOrEqual(2500)
    expect(HABIT_MIN_MS).toBeGreaterThanOrEqual(10000)
    expect(AMBIENT_MIN_MS).toBeGreaterThanOrEqual(12000)
  })
})

const base = (over: Partial<PickInput> = {}): PickInput => ({
  kiros: [
    { slug: 'a', smallTalk: ['a1', 'a2'] },
    { slug: 'b', smallTalk: ['b1', 'b2'] },
    { slug: 'c', smallTalk: ['c1'] },
  ],
  bubbles: {},
  states: { a: 'idle', b: 'idle', c: 'idle' },
  quiet: false,
  current: null,
  lastLine: {},
  ...over,
})

describe('pickAmbient (R15.11, R15.13)', () => {
  it('picks an idle Kiro and one of its lines', () => {
    const p = pickAmbient(base(), () => 0)
    expect(p).toEqual({ slug: 'a', line: 'a1' })
  })
  it('returns null while quiet', () => {
    expect(pickAmbient(base({ quiet: true }), () => 0)).toBeNull()
  })
  it('returns null while an ambient bubble is shown', () => {
    expect(pickAmbient(base({ current: { slug: 'a', line: 'a1' } }), () => 0)).toBeNull()
  })
  it('skips Kiros that are not idle or already have a bubble', () => {
    const input = base({ states: { a: 'work', b: 'idle', c: 'alert' }, bubbles: { b: 'hi' } })
    expect(pickAmbient(input, () => 0)).toBeNull()
    const only = base({ states: { a: 'work', b: 'idle', c: 'idle' }, bubbles: { c: 'hi' } })
    expect(pickAmbient(only, () => 0.99)?.slug).toBe('b')
  })
  it('never repeats the previous line of the same Kiro', () => {
    for (const r of [0, 0.3, 0.6, 0.99]) {
      const p = pickAmbient(base({ lastLine: { a: 'a1', b: 'b2' }, states: { a: 'idle', b: 'idle', c: 'work' } }), () => r)
      expect(p).not.toBeNull()
      expect(p!.line).toBe(p!.slug === 'a' ? 'a2' : 'b1')
    }
  })
  it('returns null when nobody can speak', () => {
    expect(pickAmbient(base({ kiros: [] }), () => 0)).toBeNull()
  })
})

describe('bubbleFor (R15.12)', () => {
  const amb = { slug: 'a', line: 'chat' }
  it('shows the ambient line when there is no event bubble', () => {
    expect(bubbleFor('a', {}, amb)).toEqual({ text: 'chat', ambient: true })
  })
  it('lets an event bubble win', () => {
    expect(bubbleFor('a', { a: 'news' }, amb)).toEqual({ text: 'news', ambient: false })
  })
  it('shows nothing for other Kiros', () => {
    expect(bubbleFor('b', {}, amb)).toBeNull()
  })
})

describe('alive behaviour is visual only (R15.17)', () => {
  for (const [name, src] of [['ambient.ts', ambientSource], ['useAlive.ts', aliveSource]] as const) {
    it(`${name} imports no backend, useStation or guest and never calls fetch`, () => {
      expect(src).not.toMatch(/from\s+['"][^'"]*(backend|useStation|guest)['"]/)
      expect(src).not.toMatch(/fetch\(/)
    })
  }
  it('useAlive takes no setKiro argument', () => {
    expect(aliveSource).not.toMatch(/setKiro/)
  })
})
