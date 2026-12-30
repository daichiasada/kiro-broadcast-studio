import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { HOUSE_BOX, KIRO_HIT, KIRO_SPOT, type Box, type HouseId } from './layout'
import { PALETTE } from './palette'
import { allDecorationBoxes } from './allBoxes.testkit'
import { HOME_TV, homeBoxes, homeInterior, houseWindow } from './homes'
import { TownHouses } from '../components/TownBuildings'

const inside = (i: Box, o: Box) => i.x >= o.x && i.y >= o.y && i.x + i.w <= o.x + o.w && i.y + i.h <= o.y + o.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const ids = Object.keys(HOUSE_BOX) as HouseId[]

describe('home living rooms', () => {
  it('gives every home a TV box inside the home and inside its visible interior', () => {
    for (const id of ids) {
      expect(inside(HOME_TV[id], HOUSE_BOX[id]), id).toBe(true)
      expect(inside(HOME_TV[id], homeInterior(id)), id).toBe(true)
    }
  })
  it('keeps the TV at least 30 x 22 units and wide enough for the state words', () => {
    for (const id of ids) {
      expect(HOME_TV[id].w, id).toBeGreaterThanOrEqual(30)
      expect(HOME_TV[id].h, id).toBeGreaterThanOrEqual(22)
      expect(HOME_TV[id].w, id).toBeGreaterThanOrEqual(80)
    }
  })
  it('keeps the TV off the window glass and the Kiro hit box of its home', () => {
    for (const id of ids) {
      expect(overlap(HOME_TV[id], houseWindow(id)), id).toBe(false)
      const spot = Object.values(KIRO_SPOT).filter((p) => inside({ x: p.x, y: p.y, w: 0, h: 0 }, HOUSE_BOX[id]))
      expect(spot.length, id).toBeGreaterThan(0)
      for (const p of spot) expect(overlap(HOME_TV[id], { x: p.x - KIRO_HIT / 2, y: p.y - KIRO_HIT / 2, w: KIRO_HIT, h: KIRO_HIT }), id).toBe(false)
    }
  })
  it('keeps the TV off every other decoration and off the other props of its home', () => {
    for (const id of ids) {
      for (const o of allDecorationBoxes(['homes'])) expect(overlap(HOME_TV[id], o.box), `${id}/${o.id}`).toBe(false)
      for (const o of homeBoxes().filter((b) => b.id !== `${id}-tv`)) expect(overlap(HOME_TV[id], o.box), `${id}/${o.id}`).toBe(false)
    }
  })
  it('keeps the sofa and the lamp inside the glass of their home and apart from each other', () => {
    for (const id of ids) {
      const parts = homeBoxes().filter((b) => b.id.startsWith(id) && !b.id.endsWith('-tv'))
      expect(parts.length, id).toBe(2)
      for (const p of parts) expect(inside(p.box, houseWindow(id)), p.id).toBe(true)
      expect(overlap(parts[0].box, parts[1].box), id).toBe(false)
    }
  })
  it('uses palette hex colours', () => {
    for (const v of Object.values(PALETTE.homeRoom)) expect(v).toMatch(/^#[0-9a-f]{6}$/i)
  })
  it('draws exactly one TV per home, with the state words on it', () => {
    for (const [state, word] of [['standby', 'STANDBY'], ['show', 'SHOW'], ['cm', 'CM'], ['news', 'NEWS']] as const) {
      const html = renderToStaticMarkup(<svg><TownHouses tv={state} /></svg>)
      const houses = html.split('<g data-house=').slice(1)
      expect(houses.length).toBe(3)
      houses.forEach((h, i) => {
        expect(h.match(/data-tv=/g)?.length, `${ids[i]}/${state}`).toBe(1)
        expect(h.match(/<text[^>]*>([^<]*)<\/text>/)?.[1]).toBe(word)
      })
      expect(html.match(/data-tv=/g)?.length).toBe(3)
    }
  })
})
