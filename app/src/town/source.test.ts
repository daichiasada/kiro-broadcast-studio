import { describe, expect, it } from 'vitest'

// The town sources: the pure modules in src/town and the Town*.tsx components (R16.6, R16.27, R16.30).
const raw = {
  ...import.meta.glob('./*.ts', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob('../components/Town*.tsx', { query: '?raw', import: 'default', eager: true }),
} as Record<string, string>
const files = Object.entries(raw)
  .filter(([path]) => !path.endsWith('.test.ts') && !path.endsWith('/palette.ts'))
  .map(([path, src]) => ({ path, src }))

describe('town sources', () => {
  it('finds the town files', () => {
    const names = files.map((f) => f.path)
    for (const n of ['layout.ts', 'signal.ts', 'status.ts', 'Town.tsx', 'TownSky.tsx', 'TownBuildings.tsx']) expect(names.some((p) => p.endsWith(n)), n).toBe(true)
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
})
