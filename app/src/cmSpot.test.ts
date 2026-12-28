import { describe, expect, it } from 'vitest'
import { buildScenes, pickUpdates, UPDATES } from './cmSpot'

describe('CM spot', () => {
  it('lasts exactly 15 or 30 seconds', () => {
    for (const s of [15, 30] as const) {
      const scenes = buildScenes(s, pickUpdates(s === 15 ? 1 : 3, 0))
      expect(scenes.reduce((n, x) => n + x.ms, 0)).toBe(s * 1000)
    }
  })
  it('shows 1 item in 15 s and 3 in 30 s', () => {
    expect(buildScenes(15, pickUpdates(1, 0)).filter((s) => s.kind === 'item')).toHaveLength(1)
    expect(buildScenes(30, pickUpdates(3, 0)).filter((s) => s.kind === 'item')).toHaveLength(3)
  })
  it('mixes Kiro and AWS in a 30 s spot and wraps around', () => {
    const picked = pickUpdates(3, 0)
    expect(new Set(picked.map((u) => u.product))).toEqual(new Set(['Kiro', 'AWS']))
    expect(pickUpdates(2, UPDATES.length - 1)).toHaveLength(2)
  })
  it('only has https sources and short copy', () => {
    for (const u of UPDATES) {
      expect(u.source.startsWith('https://')).toBe(true)
      expect(u.headline.length).toBeLessThanOrEqual(40)
      expect(u.blurb.length).toBeLessThanOrEqual(130)
    }
  })
})
