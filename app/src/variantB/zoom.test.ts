import { describe, expect, it } from 'vitest'
import { VIEW } from '../town/layout'
import { anchorScroll, clampScroll, clampZoom, miniPoint, pinchZoom, recentre, stepZoom, viewRect, wheelZoom, ZOOM_MAX, ZOOM_MIN, type Metrics } from './viewport'

const m = (o: Partial<Metrics> = {}): Metrics => ({ scrollLeft: 0, scrollTop: 0, clientWidth: 400, clientHeight: 300, scrollWidth: 1200, scrollHeight: 900, ...o })

describe('zoom math (R3.3)', () => {
  it('clamps to the range', () => {
    expect(clampZoom(0.2)).toBe(ZOOM_MIN)
    expect(clampZoom(9)).toBe(ZOOM_MAX)
    expect(clampZoom(Number.NaN)).toBe(ZOOM_MIN)
    expect(clampZoom(1.5)).toBe(1.5)
  })
  it('steps in and out and stops at the ends', () => {
    expect(stepZoom(1, 1)).toBe(1.25)
    expect(stepZoom(1.25, -1)).toBe(1)
    expect(stepZoom(1, -1)).toBe(1)
    let z = 1
    for (let i = 0; i < 20; i++) z = stepZoom(z, 1)
    expect(z).toBe(ZOOM_MAX)
  })
  it('wheel and pinch zoom in the right direction and stay clamped', () => {
    expect(wheelZoom(1.5, -100)).toBeGreaterThan(1.5)
    expect(wheelZoom(1.5, 100)).toBeLessThan(1.5)
    expect(wheelZoom(1, 1e6)).toBe(ZOOM_MIN)
    expect(pinchZoom(1, 100, 200)).toBe(2)
    expect(pinchZoom(2, 100, 1000)).toBe(ZOOM_MAX)
    expect(pinchZoom(2, 0, 50)).toBe(2)
  })
  it('keeps scroll inside the content', () => {
    expect(clampScroll(-5, 1200, 400)).toBe(0)
    expect(clampScroll(5000, 1200, 400)).toBe(800)
    expect(clampScroll(10, 300, 400)).toBe(0)
  })
  it('keeps the focal point under the pointer when zooming', () => {
    // 100 px into a 400 px pane over content 1200 wide at scroll 300: fraction 1/3. After zoom the content is 2400 wide.
    const f = (300 + 100) / 1200
    expect(anchorScroll(f, 100, 2400, 400)).toBe(700)
  })
})

describe('minimap mapping (R3.4)', () => {
  it('shows the visible part in view box units', () => {
    const r = viewRect(m({ scrollLeft: 300, scrollTop: 150 }))
    expect(r).toEqual({ x: (300 / 1200) * VIEW.w, y: (150 / 900) * VIEW.h, w: (400 / 1200) * VIEW.w, h: (300 / 900) * VIEW.h })
  })
  it('covers the whole town when nothing scrolls', () => {
    expect(viewRect(m({ clientWidth: 1200, clientHeight: 900 }))).toEqual({ x: 0, y: 0, w: VIEW.w, h: VIEW.h })
  })
  it('recentres on a clicked point and clamps at the edges', () => {
    expect(recentre(0.5, 0.5, m())).toEqual({ left: 400, top: 300 })
    expect(recentre(0, 0, m())).toEqual({ left: 0, top: 0 })
    expect(recentre(1, 1, m())).toEqual({ left: 800, top: 600 })
    expect(recentre(2, -1, m())).toEqual({ left: 800, top: 0 })
  })
  it('maps pixels in the minimap to fractions', () => {
    expect(miniPoint(60, 30, { left: 10, top: 10, width: 100, height: 50 })).toEqual({ nx: 0.5, ny: 0.4 })
    expect(miniPoint(-5, 999, { left: 10, top: 10, width: 100, height: 50 })).toEqual({ nx: 0, ny: 1 })
  })
})
