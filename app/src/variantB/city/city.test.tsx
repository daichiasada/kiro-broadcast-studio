import { readdirSync, readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MIN_TEXT_PX } from '../../town/layout'
import { CityMap, LABEL_FONT, LEGEND_FONT } from './CityMap'
import { CITY_VIEW, DISTRICTS, LEGEND, MIN_CITY_PX, TILE_SLOT_COUNT } from './grid'

describe('city sources (R9.6)', () => {
  it('use no requestAnimationFrame, setInterval or setTimeout', () => {
    const dir = new URL('./', import.meta.url)
    const files = readdirSync(dir).filter((n) => /\.tsx?$/.test(n) && !/\.test\.tsx?$/.test(n))
    expect(files).toContain('CityMap.tsx')
    expect(files).toContain('grid.ts')
    for (const f of files) {
      const src = readFileSync(new URL(f, dir), 'utf8')
      expect(src, f).not.toMatch(/requestAnimationFrame|setInterval|setTimeout/)
    }
  })
})

describe('CityMap (R9.1, R9.2)', () => {
  const html = renderToStaticMarkup(<CityMap />)
  it('draws every district, the labelled ones with a name, and the legend', () => {
    for (const d of DISTRICTS) expect(html, d.id).toContain(`data-district="${d.id}"`)
    for (const d of DISTRICTS.filter((x) => x.label)) expect(html).toContain(d.name)
    expect(html).toContain('data-legend')
    for (const l of LEGEND) expect(html).toContain(l.name)
  })
  it('draws seven racks, three homes and the tower', () => {
    expect((html.match(/href="#city-rack"/g) ?? []).length).toBe(TILE_SLOT_COUNT)
    expect((html.match(/href="#city-home"/g) ?? []).length).toBe(3)
    expect(html).toContain('data-block="tower-top"')
    expect(html).toContain('city-beacon')
  })
  it('has no focusable element yet and names the map for assistive tech', () => {
    expect(html).not.toMatch(/tabindex|<a |<button/i)
    expect(html).toContain('role="img"')
  })
  it('keeps map text at 11 CSS px or more at the smallest map width', () => {
    const scale = MIN_CITY_PX / CITY_VIEW.w
    expect(LABEL_FONT * scale).toBeGreaterThanOrEqual(MIN_TEXT_PX)
    expect(LEGEND_FONT * scale).toBeGreaterThanOrEqual(MIN_TEXT_PX)
  })
})
