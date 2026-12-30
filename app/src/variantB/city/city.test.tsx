import { readdirSync, readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { MIN_TEXT_PX } from '../../town/layout'
import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react'
import { KIROS } from '../../catalog'
import { initialStation } from '../../state/kiroMachine'
import type { Tile } from '../../awsServices'
import { KIRO } from '../kiro'
import { CityMap, LABEL_FONT, LEGEND_FONT } from './CityMap'
import { HIT_R, kiroPoint } from './CityActors'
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

type MapProps = Parameters<typeof CityMap>[0]
const tiles: Tile[] = [
  { id: 'amplify', name: 'AWS Amplify', sub: 'Hosting', state: 'on' },
  { id: 'postgres', name: 'PostgreSQL 17', sub: 'Data', state: 'on' },
  { id: 'auth', name: 'Better Auth', sub: 'Sign in', state: 'warn' },
  { id: 'bedrock', name: 'Amazon Bedrock', sub: 'Model', state: 'off' },
  { id: 'health', name: 'AWS Health', sub: 'Alert in Tokyo', state: 'alert' },
  { id: 'kiro', name: 'Kiro', sub: 'Agent', state: 'on' },
  { id: 'factory', name: 'Software factory', sub: 'Idle', state: 'off' },
]
const props = (over: Partial<MapProps> = {}): MapProps => ({
  station: initialStation(), selected: null, tv: 'show', tiles, emergency: false, tape: 'hidden', shelf: 0, report: false, reel: 'hidden',
  programShelf: 0, programReport: false, bubbles: {}, blinking: {}, habit: null, ambient: null, block: null, onSelect: vi.fn(), ...over,
})
const render = (over: Partial<MapProps> = {}) => renderToStaticMarkup(createElement(CityMap, props(over)))

describe('CityMap scene (R9.1, R9.2)', () => {
  const html = render()
  it('draws every district, the labelled ones with a name, and the legend', () => {
    for (const d of DISTRICTS) expect(html, d.id).toContain(`data-district="${d.id}"`)
    for (const d of DISTRICTS.filter((x) => x.label)) expect(html).toContain(d.name)
    expect(html).toContain('data-legend')
    for (const l of LEGEND) expect(html).toContain(l.name)
  })
  it('draws seven racks, three homes and the tower with its signal', () => {
    expect((html.match(/href="#city-rack"/g) ?? []).length).toBe(TILE_SLOT_COUNT)
    expect((html.match(/href="#city-home"/g) ?? []).length).toBe(3)
    expect(html).toContain('data-block="tower-top"')
    expect(html).toContain('data-signal="off"')
    expect(render({ block: { type: 'news' } as MapProps['block'] })).toContain('data-signal="news"')
    expect(render({ block: { type: 'program' } as MapProps['block'] })).toContain('data-signal="on"')
  })
  it('keeps map text at 11 CSS px or more at the smallest map width', () => {
    const scale = MIN_CITY_PX / CITY_VIEW.w
    expect(LABEL_FONT * scale).toBeGreaterThanOrEqual(MIN_TEXT_PX)
    expect(LEGEND_FONT * scale).toBeGreaterThanOrEqual(MIN_TEXT_PX)
  })
})

describe('CityMap content (R9.3)', () => {
  const html = render()
  it('has every Kiro of the catalog as a button with its label', () => {
    for (const k of KIROS) {
      expect(html, k.slug).toContain(`data-kiro="${k.slug}"`)
      expect(html).toContain(`aria-label="${k.name}, idle"`)
    }
    expect((html.match(/data-kiro="/g) ?? []).length).toBe(KIROS.length)
  })
  it('has the three buildings as buttons with the labels of A, the floors and the sign first', () => {
    for (const [id, label] of [['agency', 'Ad Agency'], ['production', 'Production Company'], ['station', 'Broadcast Station']]) {
      expect(html).toContain(`data-building="${id}"`)
      expect(html).toContain(`aria-label="${label}, open the inside view"`)
    }
    for (const f of ['programming', 'gateway', 'infra']) expect(html).toContain(`data-floor="${f}"`)
    expect(html).toContain('3F Programming')
    expect(html.indexOf('data-onair-sign')).toBeLessThan(html.indexOf('data-building="agency"'))
    expect(html).toContain('aria-label="On air: Stand by. Watch the broadcast"')
    expect(html).toContain('data-station-sign')
  })
  it('shows a TV in each home with the state word', () => {
    for (const tv of ['show', 'cm', 'standby', 'news'] as const) {
      const h = render({ tv })
      for (const id of ['home1', 'home2', 'home3']) expect(h).toContain(`data-tv="${id}"`)
      expect((h.match(new RegExp(`TV ${{ show: 'SHOW', cm: 'CM', standby: 'STANDBY', news: 'NEWS' }[tv]}<`, 'g')) ?? []).length).toBe(3)
    }
  })
  it('shows every service tile as a rack with a symbol, not only a colour', () => {
    for (const t of tiles) {
      expect(html).toContain(`data-tile="${t.id}"`)
      expect(html).toContain(`aria-label="${t.name}: ${t.sub}"`)
    }
    for (const g of ['\u2713', '\u25B2', '\u25CB', '!']) expect(html).toContain(g)
  })
  it('marks the selection and draws the emergency frame only in an emergency', () => {
    expect(html).not.toContain('emergency-frame')
    expect(render({ emergency: true })).toContain('emergency-frame')
    const ring = (h: string, id: string) => new RegExp(`data-building="${id}"[^]*?<polygon class="city-ring"[^>]*stroke="([^"]*)"`).exec(h)?.[1]
    expect(ring(html, 'station')).toBe('none')
    expect(ring(render({ selected: 'bld:station' }), 'station')).toBe(KIRO.focus)
    expect(ring(render({ selected: 'bld:station' }), 'agency')).toBe('none')
  })
  it('puts each Kiro in the room it is in, with visitors on their own slot', () => {
    const st = initialStation()
    const [a, b] = KIROS.filter((k) => k.homeRoom === 'infra')
    expect(kiroPoint(a.slug, st)).not.toEqual(kiroPoint(b.slug, st))
    const moved = { ...st, [a.slug]: { ...st[a.slug], room: 'agency' as const } }
    const agency = KIROS.find((k) => k.homeRoom === 'agency')!
    expect(kiroPoint(a.slug, moved)).not.toEqual(kiroPoint(agency.slug, moved))
    expect(kiroPoint(a.slug, moved)).not.toEqual(kiroPoint(a.slug, st))
  })
  it('shows the shelves and the travellers along the roads', () => {
    const h = render({ shelf: 3, programShelf: 2 })
    const cm = h.slice(h.indexOf('data-shelf="cm"'), h.indexOf('data-shelf="program"'))
    const prog = h.slice(h.indexOf('data-shelf="program"'), h.indexOf('data-station-sign'))
    expect(cm.match(/<rect/g)!.length).toBe(3)
    expect(prog.match(/<circle r="12"/g)!.length).toBe(2)
    expect(html).toContain('data-traveller="tape"')
    expect(html).toMatch(/data-traveller="tape" data-visible="false"/)
    const t = render({ tape: 'transit', report: true })
    expect(t).toMatch(/data-traveller="tape" data-visible="true"[^>]*offset-distance:100%/)
    expect(t).toMatch(/data-traveller="report-agency" data-visible="true"/)
    expect(t).toMatch(/data-traveller="reel" data-visible="false"/)
    expect(t).toContain('offset-path:path(')
  })
  it('shows bubbles of Kiros', () => {
    expect(render({ bubbles: { [KIROS[0].slug]: 'Hello city' } })).toContain('Hello city')
  })
})

/** Expands function components (none uses hooks) and collects the elements that have an onClick, with their props. */
function clickables(node: ReactNode, out: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(node)) { node.forEach((n) => clickables(n, out)); return out }
  if (!isValidElement(node)) return out
  const el = node as ReactElement<Record<string, unknown>>
  if (typeof el.type === 'function') return clickables((el.type as (p: unknown) => ReactNode)(el.props), out)
  if (typeof el.props.onClick === 'function') out.push(el.props)
  return clickables(el.props.children as ReactNode, out)
}

describe('CityMap interactions (R9.3)', () => {
  it('calls onSelect with the slug of A for every Kiro, building and tile, and onWatch for the sign', () => {
    const onSelect = vi.fn()
    const onWatch = vi.fn()
    const found = clickables(CityMap(props({ onSelect, onWatch })))
    for (const f of found) (f.onClick as () => void)()
    const called = onSelect.mock.calls.map((c) => c[0])
    for (const k of KIROS) expect(called).toContain(k.slug)
    for (const id of ['agency', 'production', 'station']) expect(called).toContain(`bld:${id}`)
    for (const t of tiles) expect(called).toContain(`svc:${t.id}`)
    // Each Kiro is clicked twice: its figure and its enlarged invisible tap area.
    expect(called).toHaveLength(KIROS.length * 2 + 3 + tiles.length)
    expect(onWatch).toHaveBeenCalledTimes(1)
  })
  it('opens a building with Enter and Space on the keyboard', () => {
    const onSelect = vi.fn()
    const b = clickables(CityMap(props({ onSelect }))).find((f) => f['data-building'] === 'agency')!
    const pd = vi.fn()
    ;(b.onKeyDown as (e: unknown) => void)({ key: 'Enter', preventDefault: pd })
    ;(b.onKeyDown as (e: unknown) => void)({ key: ' ', preventDefault: pd })
    ;(b.onKeyDown as (e: unknown) => void)({ key: 'a', preventDefault: pd })
    expect(onSelect).toHaveBeenCalledTimes(2)
    expect(onSelect).toHaveBeenCalledWith('bld:agency')
  })
})

describe('CityMap polish (#193)', () => {
  const html = render()
  it('gives every rack a label plate with a leader and keeps the rack a labelled button', () => {
    expect((html.match(/data-rack-label="/g) ?? []).length).toBe(tiles.length)
    for (const t of tiles) expect(html).toContain(`aria-label="${t.name}: ${t.sub}"`)
    for (const n of ['Amplify', 'PostgreSQL', 'Auth', 'Health', 'Kiro', 'factory', 'Bedrock']) expect(html).toContain(`>${n}</text>`)
  })
  it('keeps rack label plates apart: same row plates never overlap', () => {
    const rects = [...html.matchAll(/data-rack-label="[^"]+"[^]*?<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/g)].map((m) => ({ x: +m[1], y: +m[2], w: +m[3] }))
    expect(rects).toHaveLength(tiles.length)
    for (const a of rects) for (const b of rects) {
      if (a === b || Math.abs(a.y - b.y) >= 22) continue
      expect(a.x + a.w <= b.x || b.x + b.w <= a.x, `${a.x} and ${b.x}`).toBe(true)
    }
  })
  it('draws the station name on a signboard that is part of the station button', () => {
    expect(html).toMatch(/data-station-sign[^>]*>Kiro World Station</)
    expect(html).toContain('data-sign-board')
  })
  it('has an invisible tap area of 44 CSS px or more at the smallest map width around every Kiro', () => {
    expect((html.match(/data-kiro-hit="/g) ?? []).length).toBe(KIROS.length)
    expect(2 * HIT_R * (MIN_CITY_PX / CITY_VIEW.w)).toBeGreaterThanOrEqual(44)
  })
})
