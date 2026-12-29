import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { RING_BURST_MS, RING_CYCLE_MS } from './signal'

// fs, not ?raw: Vite's CSS pipeline would turn a ?raw import of index.css into an empty module.
const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
const tower = Object.values(import.meta.glob('../components/RadioTower.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)[0] ?? ''

/** The body of the first rule whose selector line starts with `selector`. */
function rule(selector: string): string {
  const i = css.indexOf(selector + ' {')
  expect(i, selector).toBeGreaterThanOrEqual(0)
  return css.slice(i, css.indexOf('}', i))
}

// R16.5: slow rings, at most 5 s of motion, then still; static under reduced motion.
describe('ring motion in CSS and RadioTower', () => {
  it('finds the sources', () => {
    expect(css).toContain('@keyframes ring-out')
    expect(tower).toContain('data-ring')
  })
  it('lets the constants set duration and iteration count, never a CSS shorthand', () => {
    for (const sel of ['.ring', '.ring-flicker']) {
      const body = rule(sel)
      expect(body, sel).not.toMatch(/animation\s*:/)
      expect(body, sel).not.toMatch(/animation-duration|animation-iteration-count|infinite/)
    }
    expect(tower).toMatch(/animationDuration: `\$\{RING_CYCLE_MS\}ms`/)
    expect(tower).toMatch(/animationIterationCount: CYCLES\b/)
  })
  it('stops after RING_BURST_MS: finite cycles fit in the burst', () => {
    expect(tower).toMatch(/CYCLES = Math\.max\(1, Math\.floor\(RING_BURST_MS \/ RING_CYCLE_MS\)\)/)
    const cycles = Math.max(1, Math.floor(RING_BURST_MS / RING_CYCLE_MS))
    expect(cycles * RING_CYCLE_MS).toBeLessThanOrEqual(RING_BURST_MS)
  })
  it('does not use a fast ring keyframe animation anywhere else', () => {
    for (const m of css.matchAll(/animation[^;{}]*\bring-(?:out|flicker)\b[^;{}]*;/g)) {
      expect(m[0]).not.toMatch(/infinite/)
      for (const d of m[0].matchAll(/(\d*\.?\d+)(ms|s)\b/g)) {
        expect(Number(d[1]) * (d[2] === 's' ? 1000 : 1), m[0]).toBeGreaterThanOrEqual(1000)
      }
    }
  })
  it('turns ring and flicker animation off for reduced motion', () => {
    const blocks = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([^}]*)\}/g)].map((m) => m[1])
    expect(blocks.some((b) => /\[data-ring\]/.test(b) && /\.ring-flicker/.test(b) && /animation:\s*none/.test(b))).toBe(true)
  })
})
