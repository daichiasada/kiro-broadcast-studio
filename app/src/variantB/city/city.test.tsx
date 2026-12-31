import { readdirSync, readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { MIN_TEXT_PX } from '../../town/layout'
import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react'
import { KIROS } from '../../catalog'
import { initialStation } from '../../state/kiroMachine'
import type { Tile } from '../../awsServices'
import { KIRO, CITY } from '../kiro'
import { PALETTE } from '../../town/palette'
import { contrastRatio } from '../../town/contrast'
import { GLYPH_INK, Home } from './CityBuildings'
import { CityMap, LABEL_FONT, LEGEND_FONT } from './CityMap'
import { HIT_R, kiroPoint } from './CityActors'
import { BEAMS, CITY_VIEW, CLOUD_DECK, DISTRICTS, ENTITIES, LEGEND, MIN_CITY_PX, TILE_SLOTS, TILE_SLOT_COUNT, VOLUMES, iso } from './grid'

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
  it('draws seven pods on the cloud deck, no ground racks, three homes and the tower with its signal', () => {
    expect((html.match(/href="#city-pod"/g) ?? []).length).toBe(TILE_SLOT_COUNT)
    expect(html).not.toContain('city-rack')
    expect(html).not.toMatch(/data-block="rack-/)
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

describe('Cloud deck (R10, #177)', () => {
  const html = render()
  it('draws one deck with the seven service tiles on it, each a labelled button that selects svc:<id>', () => {
    expect(html).toContain('data-cloud-deck')
    expect(TILE_SLOT_COUNT).toBe(7)
    const onSelect = vi.fn()
    const tree = CityMap(props({ onSelect }))
    const buttons: { props: Record<string, unknown> }[] = []
    const walk = (n: ReactNode) => {
      if (!isValidElement(n)) { if (Array.isArray(n)) n.forEach(walk); return }
      const el = n as ReactElement<{ children?: ReactNode; role?: string; 'aria-label'?: string; onClick?: () => void; 'data-tile'?: string }>
      if (typeof el.type === 'function') { walk((el.type as (p: unknown) => ReactNode)(el.props)); return }
      if (el.props['data-tile']) buttons.push({ props: el.props as never })
      walk(el.props.children)
    }
    walk(tree.props.children)
    expect(buttons).toHaveLength(tiles.length)
    for (const t of tiles) {
      const b = buttons.find((x) => x.props['data-tile'] === t.id)!
      expect(b.props.role).toBe('button')
      expect(b.props['aria-label']).toBe(`${t.name}: ${t.sub}`)
      expect(b.props.tabIndex).toBe(0)
      ;(b.props.onClick as () => void)()
      expect(onSelect).toHaveBeenLastCalledWith(`svc:${t.id}`)
    }
    for (const t of tiles) expect(html).toContain(`data-tile="${t.id}" data-state="${t.state}"`)
  })
  it('floats above the ground: the deck is higher than every block of the cloud district, and pods stand on it', () => {
    const tallest = Math.max(...VOLUMES.filter((v) => v.zone === 'cloud').map((v) => (v.z ?? 0) + v.h))
    expect(CLOUD_DECK.z - CLOUD_DECK.thick).toBeGreaterThan(tallest)
    for (const s of TILE_SLOTS) expect(s.anchor.y).toBeLessThan(iso(s.footprint.gx, s.footprint.gy, tallest).y)
  })
  it('keeps the AWS Health lamp pulsing on the deck while the tile is in alert', () => {
    expect(html).toMatch(/data-tile="health"[^]*?class="beacon-alert"/)
  })
  it('links the deck to the station, agency and production with decorative beams that end on the roof corner nearest the cloud', () => {
    expect(BEAMS.map((b) => b.id).sort()).toEqual(['agency', 'production', 'station'])
    for (const b of BEAMS) {
      const f = ENTITIES[b.id].footprint
      expect(b.to).toEqual(iso(f.gx + f.gw, f.gy, ENTITIES[b.id].height))
      expect(b.from.y).toBeLessThanOrEqual(iso(CLOUD_DECK.rect.gx + CLOUD_DECK.rect.gw, CLOUD_DECK.rect.gy + CLOUD_DECK.rect.gh, CLOUD_DECK.z - CLOUD_DECK.thick).y)
    }
    expect(html).toMatch(/<g data-beams="true"[^>]*aria-hidden="true"/)
    expect(html).toMatch(/<g data-beams="true"[^>]*pointer-events="none"/)
    expect((html.match(/data-beam="/g) ?? []).length).toBe(3)
    expect((html.match(/data-beam-end="/g) ?? []).length).toBe(3)
    // The lines are drawn before the station hall, so its walls, floor badges and openings cover them.
    expect(html.indexOf('data-beams="true"')).toBeLessThan(html.indexOf('data-block="station"'))
  })
  it('stops the beam motion under prefers-reduced-motion', () => {
    const css = readFileSync(new URL('../city.css', import.meta.url), 'utf8')
    expect(css).toMatch(/\.city-beam \{ animation:/)
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.city-beacon, \.city-beam \{ animation: none; \}/)
  })
  it('keeps the tile symbol at 4.5:1 and the badge, the pod and the deck at 3:1 against what is behind them', () => {
    for (const [state, fill] of Object.entries(PALETTE.tile)) {
      expect(contrastRatio(GLYPH_INK[state as keyof typeof GLYPH_INK], fill), `${state} symbol`).toBeGreaterThanOrEqual(4.5)
    }
    // The badge fill alone is below 3:1 on the pod top (1.3 to 2.0), so its dark outline carries the shape.
    expect(contrastRatio(KIRO.accentDeepest, CITY.zone.cloud.top), 'badge outline on pod top').toBeGreaterThanOrEqual(3)
    expect(contrastRatio(CITY.zone.cloud.left, KIRO.tint)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(CITY.zone.cloud.right, KIRO.tint)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(KIRO.accentHi, KIRO.page)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(KIRO.tint, KIRO.page)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(KIRO.text, KIRO.accentDeepest)).toBeGreaterThanOrEqual(4.5)
  })
  it('keeps a tap area of 44 CSS px or more at the smallest map width around every pod', () => {
    const r = [...html.matchAll(/data-tile="[^"]+"[^]*?<circle cx="[\d.]+" cy="[\d.]+" r="([\d.]+)"/g)].map((m) => +m[1])
    expect(r).toHaveLength(tiles.length)
    for (const v of r) expect(2 * v * (MIN_CITY_PX / CITY_VIEW.w)).toBeGreaterThanOrEqual(44)
  })
})

describe('homes open their living room (owner: homes could not be opened)', () => {
  const IDS = ['home1', 'home2', 'home3'] as const
  it('draws each home as one focusable button with a label, aria-expanded and a focus ring', () => {
    const html = render({ openHome: 'home2', onOpenHome: vi.fn() })
    for (const id of IDS) {
      const g = html.slice(html.indexOf(`data-house="${id}"`) - 5, html.indexOf(`data-house="${id}"`) + 400)
      expect(g, id).toContain('role="button"')
      expect(g).toContain('tabindex="0"')
      expect(g).toContain(`data-building="${id}"`)
      expect(g).toContain(`aria-label="Home ${id.slice(4)}, open the living room"`)
      expect(g).toContain(`aria-expanded="${id === 'home2'}"`)
    }
    expect(html).toContain(`stroke="${KIRO.focus}"`)
  })
  it('opens the home with a click, Enter and Space, and ignores other keys', () => {
    for (const id of IDS) {
      const onOpenHome = vi.fn()
      const el = Home({ id, tv: 'show', openHome: null, onOpenHome }) as ReactElement<{ onClick: () => void; onKeyDown: (e: unknown) => void }>
      el.props.onClick()
      const prevent = vi.fn()
      el.props.onKeyDown({ key: 'Enter', preventDefault: prevent })
      el.props.onKeyDown({ key: ' ', preventDefault: prevent })
      el.props.onKeyDown({ key: 'a', preventDefault: prevent })
      expect(onOpenHome).toHaveBeenCalledTimes(3)
      expect(onOpenHome).toHaveBeenCalledWith(id)
      expect(prevent).toHaveBeenCalledTimes(2)
    }
  })
  it('is at least 44 CSS px wide and tall at the smallest map width', () => {
    const scale = MIN_CITY_PX / CITY_VIEW.w
    for (const id of IDS) {
      const f = ENTITIES[id].footprint
      const w = (f.gw + f.gh) * 32 * scale
      expect(w, id).toBeGreaterThanOrEqual(44)
    }
  })
  it('keeps the TV chip and the TV of each home on the map next to the button', () => {
    const html = render({ tv: 'cm', onOpenHome: vi.fn() })
    for (const id of IDS) {
      expect(html).toContain(`data-tv="${id}" data-tv-state="cm"`)
      expect(html).toContain(`data-tv-chip="${id}"`)
    }
  })
  it('puts the cloud Kiro on the deck, drawn after the deck so it stands on top of it', () => {
    const html = render()
    const k = KIROS.find((x) => x.homeRoom === 'cloud')!
    expect(html.indexOf('data-cloud-deck')).toBeGreaterThan(-1)
    expect(html.indexOf(`data-kiro="${k.slug}"`)).toBeGreaterThan(html.indexOf('data-cloud-deck'))
    const p = kiroPoint(k.slug, initialStation())
    expect(p.y).toBeLessThan(iso(CLOUD_DECK.rect.gx + CLOUD_DECK.rect.gw, CLOUD_DECK.rect.gy + CLOUD_DECK.rect.gh, CLOUD_DECK.z).y)
    const deckTop = iso(CLOUD_DECK.rect.gx, CLOUD_DECK.rect.gy, CLOUD_DECK.z).y
    expect(p.y).toBeGreaterThan(deckTop)
  })
})
