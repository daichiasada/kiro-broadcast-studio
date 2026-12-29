import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// The town sources: the pure modules in src/town and the Town*.tsx components (R16.6, R16.27, R16.30).
const raw = {
  ...import.meta.glob('./*.ts', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob('../components/Town*.tsx', { query: '?raw', import: 'default', eager: true }),
} as Record<string, string>
// R16.6 and R16.30 also cover the four town-related components outside the Town*.tsx glob, and R16.6 covers index.css.
const extra = import.meta.glob('../components/{RadioTower,StatusStrip,OnAirDock,InfoSheet}.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const files = Object.entries({ ...raw, ...extra })
  .filter(([path]) => !path.endsWith('.test.ts') && !path.endsWith('/palette.ts'))
  .map(([path, src]) => ({ path, src }))

describe('town sources', () => {
  it('finds the town files', () => {
    const names = files.map((f) => f.path)
    for (const n of ['layout.ts', 'signal.ts', 'status.ts', 'Town.tsx', 'TownSky.tsx', 'TownBuildings.tsx', 'RadioTower.tsx', 'StatusStrip.tsx', 'OnAirDock.tsx', 'InfoSheet.tsx']) expect(names.some((p) => p.endsWith(n)), n).toBe(true)
  })
  it('keeps every hex colour in palette.ts (R16.6)', () => {
    for (const f of files) expect(f.src, f.path).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
  })
  it('has no per-frame JavaScript (R16.30)', () => {
    for (const f of files) {
      expect(f.src, f.path).not.toMatch(/requestAnimationFrame/)
      expect(f.src, f.path).not.toMatch(/setInterval/)
    }
  })
  it('does not import from media/ and names no logo file (R16.27)', () => {
    for (const f of files) {
      expect(f.src, f.path).not.toMatch(/from\s+['"][^'"]*media\//)
      expect(f.src, f.path).not.toMatch(/logo|kiro-icon|\.png|\.svg['"]/i)
    }
  })
  it('builds no day or night mode yet (R16.6)', () => {
    for (const f of files) expect(f.src, f.path).not.toMatch(/\b(day|night)\s*:|\b(isNight|isDay|dayNight|nightMode|dayMode)\b/i)
  })
})

// index.css is not part of palette.ts, so its hex colours are allowed only when listed here (R16.6, review-notes section on R16.6).
// Listed by value, not by line, so the check survives edits. Each is a focus ring, a card border/text colour or a hover shadow.
const CSS_HEX_ALLOWLIST = [
  '#7c3aed', // focus ring on .kiro and .svc-tile (index.css lines 4, 50)
  '#6d28d9', // speech bubble border (line 15)
  '#fff', // speech bubble background (line 15)
  '#1f2937', // speech bubble text (line 16)
  '#0003', // .svc-tile hover shadow (line 51)
  '#1d4ed8', // town building and sign focus ring (lines 54, 57)
]

describe('index.css colours', () => {
  // Read with fs: Vite's CSS pipeline would turn a ?raw import of index.css into an empty module.
  const src = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
  it('finds index.css', () => {
    expect(src).toContain('.kiro-body')
  })
  it('uses only the allowlisted hex colours (R16.6)', () => {
    const found = new Set((src.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).map((h) => h.toLowerCase()))
    const extraHex = [...found].filter((h) => !CSS_HEX_ALLOWLIST.includes(h))
    expect(extraHex).toEqual([])
  })
  it('has no day or night mode yet (R16.6)', () => {
    expect(src).not.toMatch(/prefers-color-scheme/)
    expect(src).not.toMatch(/\.(day|night)\b|data-(theme|mode|time)/i)
  })
  it('has no per-frame JavaScript hooks (R16.30)', () => {
    expect(src).not.toMatch(/requestAnimationFrame|setInterval/)
  })
})
