import type { CSSProperties } from 'react'
import { PALETTE } from '../town/palette'
import { KIRO } from './kiro'

/**
 * Tokens of the city-sim chrome (variant B). Colours that already exist in the town come from PALETTE; the dark glass
 * and bevel colours are new and are checked against the text colours in theme.test.ts (3:1 or better).
 */
export const THEME = {
  page: KIRO.page,
  glass: KIRO.surface,
  glassHi: KIRO.raised,
  /** Subtle violet border of panels (decorative divider, 2.2:1 or better). */
  edge: '#6b5a8c',
  bevelHi: '#4a3d63',
  bevelLo: '#0f0d12',
  text: KIRO.text,
  textDim: KIRO.textMuted,
  /** Headings and key values: the light Kiro purple (was gold). */
  gold: KIRO.accentHi,
  focus: KIRO.focus,
  /** Lamp colours reuse the service tile colours of the town. */
  tone: { on: PALETTE.tile.on, warn: PALETTE.tile.warn, off: PALETTE.tile.off, alert: PALETTE.tile.alert },
  /** Tool tile fills per build menu category (white text on each, 4.5:1 or better): purple scale plus the alert red. */
  category: { broadcast: KIRO.accentDeep, agency: KIRO.accentDeepest, emergency: '#b91c1c', system: '#3d3648' },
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
