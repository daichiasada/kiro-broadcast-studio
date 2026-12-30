import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { KIROS, ROOMS } from '../../catalog'
import { initialStation } from '../../state/kiroMachine'
import { PALETTE } from '../../town/palette'
import { contrastRatio } from '../../town/contrast'
import { KIRO, ROOM } from '../kiro'
import { CUT_FONT, CityCutaway, cutawayKiroPoint, cutawayMinPx, type CutawayProps } from './CityCutaway'
import { TV_TEXT } from './CityBuildings'
import { CUTAWAY_ROOMS, ROOM_DEFS, ROOM_KIRO_SCALE, cutawayOf, cutawayPlan, roomSpot, type CutawayId, type RoomKey } from './rooms'

const props = (over: Partial<CutawayProps> = {}): CutawayProps => ({
  station: initialStation(), selected: null, tv: 'show', tiles: [], emergency: false, tape: 'hidden', shelf: 0, report: false, reel: 'hidden',
  programShelf: 0, programReport: false, bubbles: {}, blinking: {}, habit: null, ambient: null, block: null, onSelect: vi.fn(), openBuilding: 'station', ...over,
})
const render = (over: Partial<CutawayProps> = {}) => renderToStaticMarkup(createElement(CityCutaway, props(over)))
const IDS = Object.keys(CUTAWAY_ROOMS) as CutawayId[]

describe('room data (R11, R12)', () => {
  it('has a room for every room of the catalog but the cloud, with furniture and a door', () => {
    for (const r of ROOMS.filter((x) => x.id !== 'cloud')) {
      const d = ROOM_DEFS[r.id as RoomKey]
      expect(d, r.id).toBeTruthy()
      expect(d.pieces.filter((q) => q.kind !== 'rug').length, r.id).toBeGreaterThanOrEqual(3)
      expect(d.wall.some((w) => w.kind === 'door'), r.id).toBe(true)
      expect(d.wall.some((w) => w.kind === 'window' || w.kind === 'screens'), r.id).toBe(true)
    }
    expect(cutawayOf('cloud')).toBeNull()
  })
  it('stacks three floors in the station and one room elsewhere', () => {
    expect(CUTAWAY_ROOMS.station).toEqual(['programming', 'gateway', 'infra'])
    for (const id of ['agency', 'production', 'home1', 'home2', 'home3'] as const) expect(CUTAWAY_ROOMS[id]).toHaveLength(1)
  })
  it('keeps every Kiro spot inside the floor box and clear of furniture, for as many Kiros as exist', () => {
    for (const d of Object.values(ROOM_DEFS)) {
      for (let n = 0; n < KIROS.length; n++) {
        const [gx, gy] = roomSpot(d, n)
        expect(gx, `${d.id} ${n}`).toBeGreaterThanOrEqual(0.5)
        expect(gx).toBeLessThanOrEqual(d.w - 0.4)
        expect(gy).toBeGreaterThanOrEqual(0.5)
        expect(gy).toBeLessThanOrEqual(d.d - 0.2)
      }
      for (const [gx, gy] of [...d.spots, d.doorSpot]) {
        for (const q of d.pieces.filter((x) => x.kind !== 'rug' && !x.z)) {
          const inside = gx > q.gx - 0.15 && gx < q.gx + q.gw + 0.15 && gy > q.gy - 0.15 && gy < q.gy + q.gd + 0.15
          expect(inside, `${d.id} spot ${gx},${gy} in ${q.kind}`).toBe(false)
        }
      }
      expect(new Set(d.spots.map((s) => s.join())).size).toBe(d.spots.length)
    }
  })
  it('puts every Kiro point inside the plan of its cutaway', () => {
    for (const id of IDS) {
      const plan = cutawayPlan(id)
      for (const r of plan.rooms) for (let n = 0; n < KIROS.length; n++) {
        const q = cutawayKiroPoint(r, n)
        expect(q.x).toBeGreaterThan(0)
        expect(q.x).toBeLessThan(plan.w)
        expect(q.y).toBeGreaterThan(r.oy)
        expect(q.y).toBeLessThan(r.strip)
      }
    }
  })
  it('draws Kiros at about 0.55 to 0.6 of their size (R12.2)', () => {
    expect(ROOM_KIRO_SCALE).toBeGreaterThanOrEqual(0.55)
    expect(ROOM_KIRO_SCALE).toBeLessThanOrEqual(0.6)
  })
})

describe('CityCutaway content (R11.1, R11.6)', () => {
  it('shows the building button with the labels of A, its floors and their layers', () => {
    for (const [id, label] of [['agency', 'Ad Agency'], ['production', 'Production Company'], ['station', 'Broadcast Station']] as const) {
      const h = render({ openBuilding: id })
      expect(h).toContain(`data-building="${id}"`)
      expect(h).toContain(`aria-label="${label}, open the inside view"`)
      expect(h).toContain('aria-expanded="true"')
      expect(h).toContain(`data-cutaway="${id}"`)
      for (const room of CUTAWAY_ROOMS[id]) {
        const r = ROOMS.find((x) => x.id === room)!
        expect(h).toContain(`data-floor="${room}"`)
        expect(h).toContain(r.name.replace('&', '&amp;'))
        expect(h).toContain(`Layer: ${r.layer}`.replace('&', '&amp;'))
      }
      expect(h).not.toContain('data-town')
    }
  })
  it('keeps the station sign and draws every Kiro of the building once, as a labelled button', () => {
    const h = render()
    expect(h).toContain('data-station-sign')
    expect(h).toContain('Kiro World Station')
    const inStation = KIROS.filter((k) => ['programming', 'gateway', 'infra'].includes(k.homeRoom))
    for (const k of inStation) expect((h.match(new RegExp(`data-kiro="${k.slug}"`, 'g')) ?? []).length).toBe(1)
    expect(h).toContain('aria-label="Programming Kiro, idle"')
    expect(h).not.toContain('data-kiro="cm_creator"')
  })
  it('shows a visitor in the room it is in', () => {
    const st = initialStation()
    const h = render({ openBuilding: 'agency', station: { ...st, producer: { ...st.producer, room: 'agency' } } })
    expect(h).toContain('data-kiro="producer"')
    expect(h).toContain('data-kiro="cm_creator"')
  })
  it('shows a TV in each home with the same state word and glow as A', () => {
    for (const tv of ['show', 'cm', 'standby', 'news'] as const) {
      for (const id of ['home1', 'home2', 'home3'] as const) {
        const h = render({ openBuilding: id, tv })
        expect(h).toContain(`data-tv="${id}" data-tv-state="${tv}"`)
        expect(h).toContain(`>${TV_TEXT[tv]}<`)
        expect(h).toContain(`fill="${PALETTE.tvGlow[tv]}"`)
        expect(h).toContain(`data-kiro="${KIROS.find((k) => k.homeRoom === id)!.slug}"`)
      }
    }
  })
  it('shows the CM and program shelves with the counts of A, and no more than they hold', () => {
    const h = render({ shelf: 3, programShelf: 2 })
    const cm = h.slice(h.indexOf('data-shelf="cm"'), h.indexOf('data-shelf="program"'))
    const prog = h.slice(h.indexOf('data-shelf="program"'), h.indexOf('data-piece', h.indexOf('data-shelf="program"') + 10))
    expect((cm.match(/<rect x="-9"/g) ?? []).length).toBe(3)
    expect((prog.match(/<circle r="8"/g) ?? []).length).toBe(2)
    expect((render({ shelf: 9, programShelf: 9 }).match(/<rect x="-9"/g) ?? []).length).toBe(5)
  })
  it('shows deliveries: tape on the agency desk, in transit at the door, reports on the desks', () => {
    expect(render({ openBuilding: 'agency', tape: 'desk' })).toContain('data-traveller="tape"')
    expect(render({ openBuilding: 'agency', tape: 'transit' })).toMatch(/class="city-carry"/)
    expect(render({ openBuilding: 'agency' })).not.toContain('data-traveller')
    expect(render({ openBuilding: 'production', reel: 'desk', programReport: true })).toContain('data-traveller="report-production"')
    expect(render({ openBuilding: 'station', report: true })).toContain('data-traveller="report-agency"')
  })
  it('draws bubbles and the emergency frame', () => {
    expect(render({ bubbles: { producer: 'Hello rooms' } })).toContain('Hello rooms')
    expect(render()).not.toContain('emergency-frame')
    expect(render({ emergency: true })).toContain('emergency-frame')
  })
  it('selects the building with Enter and Space and a Kiro with a click', () => {
    const onSelect = vi.fn()
    const el = CityCutaway(props({ onSelect, openBuilding: 'agency' }))
    const g = (el.props.children as unknown[])[0] as { props: { onClick: () => void; onKeyDown: (e: unknown) => void } }
    g.props.onClick()
    g.props.onKeyDown({ key: 'Enter', preventDefault: vi.fn() })
    g.props.onKeyDown({ key: 'x', preventDefault: vi.fn() })
    expect(onSelect).toHaveBeenCalledTimes(2)
    expect(onSelect).toHaveBeenCalledWith('bld:agency')
  })
  it('keeps text at 11 CSS px or more at the smallest width', () => {
    for (const id of IDS) expect(CUT_FONT * (cutawayMinPx(id) / cutawayPlan(id).w)).toBeGreaterThanOrEqual(11)
  })
})

describe('room colours (R11.4)', () => {
  const tones = Object.entries(ROOM.theme)
  it('keeps the trim at 3:1 against the walls and the floor of its room', () => {
    for (const [n, t] of tones) for (const bg of [t.back, t.left, t.floor, t.floorAlt]) expect(contrastRatio(t.trim, bg), n).toBeGreaterThanOrEqual(3)
  })
  it('keeps the lit top of every furniture material at 3:1 against floors and walls', () => {
    for (const [n, t] of tones) for (const [m, c] of Object.entries(ROOM.mat)) {
      if (m === 'dark') continue
      for (const bg of [t.back, t.floor]) expect(contrastRatio(c.top, bg), `${m} on ${n}`).toBeGreaterThanOrEqual(3)
    }
  })
  it('keeps the window glass and screens at 3:1 against the walls, and screen text at 4.5:1', () => {
    for (const [n, t] of tones) for (const c of [ROOM.glass, ROOM.screen, ROOM.screenAlt]) expect(contrastRatio(c, t.back), n).toBeGreaterThanOrEqual(3)
    for (const g of Object.values(PALETTE.tvGlow)) expect(contrastRatio(KIRO.page, g)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(KIRO.text, KIRO.accentDeepest)).toBeGreaterThanOrEqual(4.5)
  })
  it('uses no raw hex colour in the room sources', () => {
    for (const f of ['room.tsx', 'rooms.ts', 'CityCutaway.tsx']) expect(readFileSync(new URL(f, import.meta.url), 'utf8'), f).not.toMatch(/#[0-9a-fA-F]{6}\b/)
  })
  it('stops the carried delivery under prefers-reduced-motion', () => {
    const css = readFileSync(new URL('../city.css', import.meta.url), 'utf8')
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.city-carry \{ animation: none; \}/)
  })
})
