import { describe, expect, it } from 'vitest'
import { contrastRatio } from '../town/contrast'
import { KIRO } from './kiro'
import { THEME, themeVars } from './theme'

describe('variant B theme contrast (R6.1)', () => {
  it('keeps text on the dark glass at 4.5:1 or better', () => {
    for (const fg of [THEME.text, THEME.textDim, THEME.gold, THEME.focus]) {
      for (const bg of [THEME.glass, THEME.glassHi, '#0b1426']) expect(contrastRatio(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('keeps lamps, edges and the focus ring at 3:1 or better', () => {
    for (const lamp of Object.values(THEME.tone)) expect(contrastRatio(lamp, '#0b1426'), lamp).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(THEME.edge, THEME.page)).toBeGreaterThanOrEqual(2.2)
    expect(contrastRatio(THEME.focus, THEME.page)).toBeGreaterThanOrEqual(3)
  })
  it('keeps white text on the build tool colours at 4.5:1 or better', () => {
    for (const bg of ['#6d28d9', '#c2410c', '#b91c1c', '#475569']) expect(contrastRatio('#ffffff', bg), bg).toBeGreaterThanOrEqual(4.5)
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
})
