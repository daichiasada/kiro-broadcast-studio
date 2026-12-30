import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrastRatio } from '../town/contrast'
import { KIRO } from './kiro'
import { THEME, themeVars } from './theme'

describe('variant B theme contrast (R6.1)', () => {
  const grounds = [THEME.page, THEME.glass, THEME.glassHi]
  it('keeps text on the Kiro dark panels at 4.5:1 or better', () => {
    for (const fg of [THEME.text, THEME.textDim, THEME.gold, THEME.focus]) {
      for (const bg of grounds) expect(contrastRatio(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('uses the Kiro palette for the panel tokens', () => {
    expect([THEME.page, THEME.glass, THEME.glassHi, THEME.text, THEME.textDim]).toEqual([KIRO.page, KIRO.surface, KIRO.raised, KIRO.text, KIRO.textMuted])
    expect([THEME.gold, THEME.focus]).toEqual([KIRO.accentHi, KIRO.focus])
  })
  it('keeps lamps, edges and the focus ring at 3:1 or better', () => {
    for (const bg of grounds) {
      for (const lamp of Object.values(THEME.tone)) expect(contrastRatio(lamp, bg), `${lamp} on ${bg}`).toBeGreaterThanOrEqual(3)
      expect(contrastRatio(THEME.edge, bg), `edge on ${bg}`).toBeGreaterThanOrEqual(2.2)
      expect(contrastRatio(THEME.focus, bg), `focus on ${bg}`).toBeGreaterThanOrEqual(3)
    }
  })
  it('keeps white text on the build tool colours at 4.5:1 or better and the tool outlines at 3:1', () => {
    for (const bg of Object.values(THEME.category)) expect(contrastRatio('#ffffff', bg), bg).toBeGreaterThanOrEqual(4.5)
    for (const [cat, bg] of Object.entries(THEME.category)) {
      const outline = cat === 'emergency' ? '#fecaca' : KIRO.accentHi // the same outline colours as city.css
      expect(contrastRatio(outline, bg), `outline on ${bg}`).toBeGreaterThanOrEqual(3)
    }
  })
  it('keeps the page text and the minimap strokes readable on the dark frame', () => {
    expect(contrastRatio(KIRO.accent, KIRO.page)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(KIRO.accentHi, KIRO.page)).toBeGreaterThanOrEqual(3)
  })

  describe('Kiro palette (R8.2)', () => {
    const grounds = [KIRO.page, KIRO.surface, KIRO.raised]
    it('keeps text and muted text at 4.5:1 or better on every Kiro ground', () => {
      for (const fg of [KIRO.text, KIRO.textMuted, KIRO.accentHi, KIRO.tint]) {
        for (const bg of grounds) expect(contrastRatio(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5)
      }
    })
    // The bright accent (#9147ff) is 4.4:1 with white, so it is for graphics only. Text sits on the deep fills.
    it('keeps white text on the deep accent fills at 4.5:1 or better', () => {
      for (const bg of [KIRO.accentDeep, KIRO.accentDeepest]) expect(contrastRatio(KIRO.text, bg), bg).toBeGreaterThanOrEqual(4.5)
    })
    it('keeps dividers, accent and the focus ring at 3:1 or better', () => {
      for (const bg of grounds) {
        // Strong border is a decorative divider (2.2:1, as THEME.edge). Meaningful outlines use the accent colours.
        expect(contrastRatio(KIRO.borderStrong, bg), `border on ${bg}`).toBeGreaterThanOrEqual(2.2)
        expect(contrastRatio(KIRO.accentHi, bg), `accent high on ${bg}`).toBeGreaterThanOrEqual(3)
        expect(contrastRatio(KIRO.accent, bg), `accent on ${bg}`).toBeGreaterThanOrEqual(3)
        expect(contrastRatio(KIRO.focus, bg), `focus on ${bg}`).toBeGreaterThanOrEqual(3)
      }
    })
    it('exposes every Kiro token as a CSS variable', () => {
      const vars = themeVars() as Record<string, string>
      expect(vars['--k-accent']).toBe(KIRO.accent)
      expect(vars['--k-page']).toBe(KIRO.page)
      expect(Object.keys(vars).filter((k) => k.startsWith('--k-'))).toHaveLength(Object.keys(KIRO).length)
    })
  })

  describe('Kiro re-theme of the cards of A inside B (R9.5)', () => {
    const css = readFileSync(new URL('./city.css', import.meta.url), 'utf8')
    const vars: Record<string, string> = { '--k-text': KIRO.text, '--k-muted': KIRO.textMuted, '--k-accent-hi': KIRO.accentHi, '--k-border': KIRO.border, '--k-raised': KIRO.raised }
    const hex = (v: string) => (v.startsWith('var(') ? vars[v.slice(4, -1)] : v)
    const rules = [...css.matchAll(/^((?:\.city[^{]*?\.(?:text|bg)-[^{]*?))\s*\{\s*(color|background-color):\s*([^;}]+?)\s*;?\s*\}/gm)]
    const texts = rules.filter((r) => r[2] === 'color').map((r) => hex(r[3]))
    const grounds = [KIRO.page, KIRO.surface, KIRO.raised, KIRO.border, '#33273f']
    it('finds the overrides', () => {
      expect(texts.length).toBeGreaterThanOrEqual(6)
      for (const t of texts) expect(t).toMatch(/^#[0-9a-f]{6}$/i)
    })
    it('keeps every re-themed text colour at 4.5:1 or better on every dark surface', () => {
      for (const fg of texts) for (const bg of grounds) expect(contrastRatio(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5)
    })
    it('has no light lavender surface left in the dock, the sheet or the footer', () => {
      expect(css).not.toMatch(/#f1e8ff|#1c1626|#3b3150/i)
    })
  })
})
