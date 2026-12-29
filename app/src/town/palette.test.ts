/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { TEXT_PAIRS, contrastRatio } from './contrast'
import { PALETTE } from './palette'

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
  })
  it('is symmetric and accepts short hex', () => {
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(21, 5)
    expect(contrastRatio('#123456', '#fedcba')).toBe(contrastRatio('#fedcba', '#123456'))
  })
  it('rejects a value that is not a hex colour', () => {
    expect(() => contrastRatio('red', '#fff')).toThrow()
  })
})

describe('palette', () => {
  it('has only hex colours', () => {
    const walk = (o: unknown): string[] => (typeof o === 'string' ? [o] : Object.values(o as object).flatMap(walk))
    for (const c of walk(PALETTE)) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
  it('declares text, outline, focus and TV pairs', () => {
    for (const k of ['text', 'outline', 'focus', 'tv']) expect(TEXT_PAIRS.some((p) => p.kind === k)).toBe(true)
    for (const s of ['SHOW', 'CM', 'STANDBY', 'NEWS']) expect(TEXT_PAIRS.some((p) => p.name === `TV state text on ${s}`)).toBe(true)
  })
  it('does not use red for the news glow or the news signal (R16.26)', () => {
    for (const c of [PALETTE.tvGlow.news, PALETTE.signal.news]) {
      const [r, g] = [1, 3].map((i) => parseInt(c.slice(i, i + 2), 16))
      expect(r - g).toBeLessThan(100)
    }
  })
  it('keeps the alternative focus colour in index.css equal to the palette (R16.28)', () => {
    const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
    const used = [...css.matchAll(/(?:stroke:|drop-shadow\([^)]*?)\s*(#[0-9a-f]{6})/gi)].map((m) => m[1].toLowerCase())
    expect(used).toContain(PALETTE.focusAlt)
    for (const c of used.filter((h) => h !== PALETTE.focus.toLowerCase())) expect(c).toBe(PALETTE.focusAlt)
  })
  for (const p of TEXT_PAIRS) {
    it(`${p.name} is ${p.min}:1 or more`, () => {
      const need = p.kind === 'text' ? 4.5 : 3
      expect(p.min).toBeGreaterThanOrEqual(need)
      expect(contrastRatio(p.fg, p.bg)).toBeGreaterThanOrEqual(p.min)
    })
  }
})
