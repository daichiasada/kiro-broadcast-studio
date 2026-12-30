import type { CSSProperties } from 'react'
import { PALETTE } from '../town/palette'
import { KIRO } from './kiro'

/**
 * Tokens of the city-sim chrome (variant B). Colours that already exist in the town come from PALETTE; the dark glass
 * and bevel colours are new and are checked against the text colours in theme.test.ts (3:1 or better).
 */
export const THEME = {
  page: '#0b1220',
  glass: '#13203a',
  glassHi: '#1c2d4f',
  edge: '#475569',
  bevelHi: '#64748b',
  bevelLo: '#020617',
  text: '#f8fafc',
  textDim: '#cbd5e1',
  gold: '#fbbf24',
  focus: '#fde68a',
  /** Lamp colours reuse the service tile colours of the town. */
  tone: { on: PALETTE.tile.on, warn: PALETTE.tile.warn, off: PALETTE.tile.off, alert: PALETTE.tile.alert },
  /** Tool tile accents per build menu category. */
  category: { broadcast: '#7c3aed', agency: '#ea580c', emergency: '#dc2626', system: '#475569' },
  /** Touch target on a phone (R6.2). */
  touch: 44,
} as const

/** CSS custom properties for the shell root; city.css reads them. */
export function themeVars(): CSSProperties {
  return {
    '--c-page': THEME.page,
    '--c-glass': THEME.glass,
    '--c-glass-hi': THEME.glassHi,
    '--c-edge': THEME.edge,
    '--c-bevel-hi': THEME.bevelHi,
    '--c-bevel-lo': THEME.bevelLo,
    '--c-text': THEME.text,
    '--c-dim': THEME.textDim,
    '--c-gold': THEME.gold,
    '--c-focus': THEME.focus,
    '--c-on': THEME.tone.on,
    '--c-warn': THEME.tone.warn,
    '--c-off': THEME.tone.off,
    '--c-alert': THEME.tone.alert,
    '--c-sky': PALETTE.sky,
    '--c-ground': PALETTE.ground,
    '--k-page': KIRO.page,
    '--k-surface': KIRO.surface,
    '--k-raised': KIRO.raised,
    '--k-border': KIRO.border,
    '--k-border-strong': KIRO.borderStrong,
    '--k-text': KIRO.text,
    '--k-muted': KIRO.textMuted,
    '--k-accent': KIRO.accent,
    '--k-accent-hi': KIRO.accentHi,
    '--k-accent-deep': KIRO.accentDeep,
    '--k-accent-deepest': KIRO.accentDeepest,
    '--k-tint': KIRO.tint,
    '--k-focus': KIRO.focus,
    '--touch': `${THEME.touch}px`,
  } as CSSProperties
}
