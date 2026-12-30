import { describe, expect, it } from 'vitest'
import { contrastRatio } from '../../town/contrast'
import { CITY, KIRO } from '../kiro'

const zones = Object.entries(CITY.zone)
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const dist = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]))
/** Hue angle in degrees. */
const hue = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => v / 255)
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
  if (d === 0) return -1
  const x = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return x * 60
}

describe('city palette (R8.2, R9)', () => {
  it('keeps district labels at 4.5:1 or better on the page and the surface', () => {
    for (const [z, t] of zones) for (const bg of [KIRO.page, KIRO.surface]) expect(contrastRatio(t.label, bg), `${z} label on ${bg}`).toBeGreaterThanOrEqual(4.5)
    for (const bg of [KIRO.page, KIRO.surface]) expect(contrastRatio(KIRO.textMuted, bg)).toBeGreaterThanOrEqual(4.5)
  })
  it('keeps zone edges at 3:1 or better against their ground, the land and the page', () => {
    for (const [z, t] of zones) for (const bg of [t.ground, CITY.land, KIRO.page]) expect(contrastRatio(t.edge, bg), `${z} edge on ${bg}`).toBeGreaterThanOrEqual(3)
  })
  it('keeps roofs readable on their ground and road marks on the road', () => {
    for (const [z, t] of zones) expect(contrastRatio(t.top, t.ground), `${z} roof`).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(CITY.lane, CITY.road)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(CITY.roadEdge, CITY.land)).toBeGreaterThanOrEqual(1.5)
  })
  it('keeps the zones apart from each other', () => {
    for (let i = 0; i < zones.length; i++) for (let j = i + 1; j < zones.length; j++) {
      expect(dist(zones[i][1].edge, zones[j][1].edge), `${zones[i][0]} vs ${zones[j][0]}`).toBeGreaterThanOrEqual(60)
      expect(dist(zones[i][1].top, zones[j][1].top), `${zones[i][0]} vs ${zones[j][0]} roof`).toBeGreaterThanOrEqual(40)
    }
  })
  it('stays inside the purple, magenta and teal range of the Kiro palette', () => {
    for (const [z, t] of zones) {
      if (z === 'downtown' || z === 'residential') continue // violet-tinted neutral and the light tint
      const h = hue(t.edge)
      const ok = (h >= 160 && h <= 340)
      expect(ok, `${z} hue ${h}`).toBe(true)
    }
  })
  it('uses dark violet ground', () => {
    expect(CITY.land).toBe(KIRO.surface)
  })
})
