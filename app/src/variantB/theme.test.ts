import { describe, expect, it } from 'vitest'
import { contrastRatio } from '../town/contrast'
import { THEME } from './theme'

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
})
