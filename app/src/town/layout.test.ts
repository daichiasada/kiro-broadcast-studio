import { describe, expect, it } from 'vitest'
import { KIROS, ROOMS } from '../catalog'
import {
  ANTENNAS, FLOOR_BAND_H, PLANNING_BOARD, floorBand, type FloorId, BREAK_CORNER, BUILDING_BOX, CM_SHELF, CUTAWAY_VIEW, DELIVERY, DOORS, FLOOR_BOX, FLOOR_INSET, FLOOR_PLATE, FLOOR_SLAB, HOUSE_BOX,
  KIRO_SPOT, MAP_FONT, MASTER_ROOM, MIN_TEXT_PX, MIN_TOWN_PX, PROGRAM_SHELF, cutawayMinPx, RESIDENTIAL_BOX, SKY_BOX, STREETS, TOWER, VIEW, VISIT_SPOT, roomBox, shelfSlot,
  type Box, type Point, labelCard, hitBox } from './layout'

const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const pointIn = (p: Point, b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h

const blocks: [string, Box][] = [
  ...Object.entries(BUILDING_BOX),
  ...Object.entries(HOUSE_BOX),
]

describe('town boxes', () => {
  it('lie inside the view', () => {
    const all: [string, Box][] = [...blocks, ['sky', SKY_BOX], ['residential', RESIDENTIAL_BOX], ...STREETS.map((s): [string, Box] => [s.id, s.box])]
    for (const [id, b] of all) {
      expect(inside(b, VIEW), id).toBe(true)
    }
  })
  it('do not overlap each other', () => {
    for (let i = 0; i < blocks.length; i++) {
      for (let j = i + 1; j < blocks.length; j++) expect(overlap(blocks[i][1], blocks[j][1]), `${blocks[i][0]} / ${blocks[j][0]}`).toBe(false)
    }
  })
  it('keep buildings and houses out of the sky band and off the streets', () => {
    for (const [id, b] of blocks) {
      expect(overlap(b, SKY_BOX), id).toBe(false)
      for (const s of STREETS) expect(overlap(b, s.box), `${id} / ${s.id}`).toBe(false)
    }
  })
  it('puts the houses in the residential area', () => {
    for (const [id, b] of Object.entries(HOUSE_BOX)) expect(inside(b, RESIDENTIAL_BOX), id).toBe(true)
  })
  it('makes the station the widest building, centered in the middle third', () => {
    const { station, agency, production } = BUILDING_BOX
    expect(station.w).toBeGreaterThan(agency.w)
    expect(station.w).toBeGreaterThan(production.w)
    for (const h of Object.values(HOUSE_BOX)) expect(station.w).toBeGreaterThan(h.w)
    const cx = station.x + station.w / 2
    expect(cx).toBeGreaterThanOrEqual(VIEW.w / 3)
    expect(cx).toBeLessThanOrEqual((VIEW.w * 2) / 3)
  })
  it('stacks three floors of the same size inside the station', () => {
    const floors = Object.values(FLOOR_BOX)
    expect(floors).toHaveLength(3)
    for (const f of floors) {
      expect(inside(f, BUILDING_BOX.station)).toBe(true)
      expect(f.h).toBe(130)
    }
    for (let i = 0; i < floors.length; i++) for (let j = i + 1; j < floors.length; j++) expect(overlap(floors[i], floors[j])).toBe(false)
  })
  it('gives every cutaway camera the shape of the view, inside the view, around its building', () => {
    for (const [id, c] of Object.entries(CUTAWAY_VIEW)) {
      expect(inside(c, VIEW), id).toBe(true)
      expect(c.w / c.h).toBeCloseTo(VIEW.w / VIEW.h, 5)
      expect(inside(BUILDING_BOX[id as keyof typeof BUILDING_BOX], c), id).toBe(true)
    }
  })
})

describe('Kiro spots', () => {
  it('has a box for every RoomId, inside the view', () => {
    for (const r of ROOMS) expect(inside(roomBox(r.id), VIEW), r.id).toBe(true)
  })
  it('puts every Kiro slug at a spot inside its room, building or house', () => {
    for (const k of KIROS) {
      const spot = KIRO_SPOT[k.slug]
      expect(spot, k.slug).toBeDefined()
      expect(inside(hitBox(spot), roomBox(k.homeRoom)), k.slug).toBe(true)
    }
    expect(Object.keys(KIRO_SPOT).sort()).toEqual(KIROS.map((k) => k.slug).sort())
  })
  it('keeps hit boxes of Kiros apart', () => {
    const all = [...Object.entries(KIRO_SPOT).map(([k, p]) => [k, p] as [string, Point]), ...Object.entries(VISIT_SPOT).flatMap(([f, ps]) => ps.map((p, i) => [`${f}${i}`, p] as [string, Point]))]
    const homes = Object.entries(KIRO_SPOT)
    for (let i = 0; i < homes.length; i++) for (let j = i + 1; j < homes.length; j++) expect(overlap(hitBox(homes[i][1]), hitBox(homes[j][1])), `${homes[i][0]} / ${homes[j][0]}`).toBe(false)
    expect(all.length).toBeGreaterThan(homes.length)
  })
  it('gives each station floor visit spots inside that floor', () => {
    for (const [floor, spots] of Object.entries(VISIT_SPOT)) {
      expect(spots.length).toBeGreaterThanOrEqual(2)
      for (const s of spots) expect(inside(hitBox(s), FLOOR_BOX[floor as keyof typeof FLOOR_BOX]), floor).toBe(true)
    }
  })
})

describe('streets and deliveries', () => {
  const streetOf = (p: Point) => STREETS.filter((s) => pointIn(p, s.box))
  it('has at least two streets', () => {
    expect(STREETS.length).toBeGreaterThanOrEqual(2)
  })
  it('puts every door next to its building', () => {
    const near = (p: Point, b: Box) => Math.max(b.x - p.x, 0, p.x - (b.x + b.w)) <= 24 && p.y >= b.y && p.y <= b.y + b.h
    expect(near(DOORS.agency, BUILDING_BOX.agency)).toBe(true)
    expect(near(DOORS.production, BUILDING_BOX.production)).toBe(true)
    expect(near(DOORS.station, BUILDING_BOX.station)).toBe(true)
  })
  for (const id of ['agency', 'production'] as const) {
    it(`${id} delivery starts at its door, ends at the station door and stays on a street`, () => {
      const path = DELIVERY[id]
      expect(path[0]).toEqual(DOORS[id])
      expect(path[path.length - 1]).toEqual(DOORS.station)
      for (let i = 0; i < path.length; i++) {
        expect(streetOf(path[i]).length, `point ${i}`).toBeGreaterThan(0)
        if (i === 0) continue
        const [a, b] = [path[i - 1], path[i]]
        expect(a.x === b.x || a.y === b.y, `leg ${i} is straight`).toBe(true)
        // Both ends of a leg must share one street, so the whole leg lies on it.
        const shared = streetOf(a).filter((s) => streetOf(b).includes(s))
        expect(shared.length, `leg ${i}`).toBeGreaterThan(0)
      }
    })
  }
})

describe('tower and antennas', () => {
  it('stands on the station roof and reaches up into the sky band', () => {
    const s = BUILDING_BOX.station
    expect(TOWER.baseY).toBe(s.y)
    expect(TOWER.x).toBeGreaterThan(s.x)
    expect(TOWER.x).toBeLessThan(s.x + s.w)
    expect(TOWER.topY).toBeGreaterThanOrEqual(VIEW.y)
    expect(TOWER.topY).toBeLessThan(TOWER.baseY)
  })
  it('puts each antenna above its house, inside the residential area', () => {
    for (const [id, p] of Object.entries(ANTENNAS)) {
      const h = HOUSE_BOX[id as keyof typeof HOUSE_BOX]
      expect(p.x).toBeGreaterThan(h.x)
      expect(p.x).toBeLessThan(h.x + h.w)
      expect(p.y).toBeLessThan(h.y)
      expect(pointIn(p, RESIDENTIAL_BOX), id).toBe(true)
    }
  })
})

describe('map text size (R16.22)', () => {
  it('is 11 CSS px or more at the smallest town width', () => {
    expect((MAP_FONT * MIN_TOWN_PX) / VIEW.w).toBeGreaterThanOrEqual(11)
  })
  it('is 11 CSS px or more in every cutaway at its minimum width', () => {
    for (const id of Object.keys(CUTAWAY_VIEW) as (keyof typeof CUTAWAY_VIEW)[]) {
      expect((MAP_FONT * cutawayMinPx(id)) / CUTAWAY_VIEW[id].w, id).toBeGreaterThanOrEqual(MIN_TEXT_PX)
    }
  })
  // Pane width = phone viewport minus the page padding (p-3 in App.tsx, 12 px each side).
  const PAGE_PAD = 12
  const paneAt = (viewport: number) => viewport - 2 * PAGE_PAD
  it('fits the agency and production cutaways in a 390 px phone pane and crops only road edges of the station cutaway', () => {
    const PANE = paneAt(390)
    expect(cutawayMinPx('agency')).toBeLessThanOrEqual(PANE)
    expect(cutawayMinPx('production')).toBeLessThanOrEqual(PANE)
    // The narrowest supported phone (320 px) is only checked for the two buildings that fit whole; the station crops more there.
    expect(cutawayMinPx('agency')).toBeLessThanOrEqual(paneAt(320))
    expect(cutawayMinPx('production')).toBeLessThanOrEqual(paneAt(320))
    // Station: the svg is wider than the pane; centred on the building, the building plus 20 units each side stays visible.
    const view = CUTAWAY_VIEW.station
    const b = BUILDING_BOX.station
    const shownUnits = (PANE * view.w) / cutawayMinPx('station')
    const mid = b.x + b.w / 2
    expect(mid - shownUnits / 2).toBeLessThanOrEqual(b.x - 20)
    expect(mid + shownUnits / 2).toBeGreaterThanOrEqual(b.x + b.w + 20)
  })
})

describe('master control room', () => {
  const props = Object.entries(MASTER_ROOM) as [string, Box][]
  it('sits inside the infra floor', () => {
    for (const [name, b] of props) expect(inside(b, FLOOR_BOX.infra), name).toBe(true)
  })
  it('does not overlap any Kiro hit box', () => {
    for (const [name, b] of props)
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(b, hitBox(p)), `${name} vs ${slug}`).toBe(false)
  })
  it('keeps clear of the infra visit points and the floor label card', () => {
    const label = labelCard('infra')
    for (const [name, b] of props) {
      for (const p of VISIT_SPOT.infra) expect(pointIn(p, b), `${name} covers a visit point`).toBe(false)
      expect(overlap(b, label), `${name} vs label`).toBe(false)
    }
  })
  it('keeps the props apart and the lamp text legible', () => {
    expect(overlap(MASTER_ROOM.desk, MASTER_ROOM.monitors)).toBe(false)
    expect(overlap(MASTER_ROOM.lamp, MASTER_ROOM.monitors)).toBe(false)
    expect(overlap(MASTER_ROOM.hook, MASTER_ROOM.rack)).toBe(false)
    expect(overlap(MASTER_ROOM.desk, MASTER_ROOM.rack)).toBe(false)
    expect(MASTER_ROOM.lamp.h).toBeGreaterThanOrEqual(MAP_FONT)
  })
})

describe('break corner', () => {
  const props = Object.entries(BREAK_CORNER) as [string, Box][]
  const f = FLOOR_BOX.gateway
  it('sits inside the gateway floor', () => {
    for (const [name, b] of props) expect(inside(b, FLOOR_INSET(f)), name).toBe(true)
  })
  it('does not overlap any Kiro hit box', () => {
    for (const [name, b] of props)
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(b, hitBox(p)), `${name} vs ${slug}`).toBe(false)
  })
  it('keeps clear of the gateway visit boxes and the floor label card', () => {
    const label = labelCard('gateway')
    for (const [name, b] of props) {
      for (const p of VISIT_SPOT.gateway) expect(overlap(b, hitBox(p)), `${name} vs visit box`).toBe(false)
      expect(overlap(b, label), `${name} vs label`).toBe(false)
    }
  })
  it('keeps the props apart', () => {
    for (let i = 0; i < props.length; i++)
      for (let j = i + 1; j < props.length; j++) expect(overlap(props[i][1], props[j][1]), `${props[i][0]} vs ${props[j][0]}`).toBe(false)
  })
})

describe('master room inside the drawn infra floor', () => {
  it('keeps every prop inside the inset rect', () => {
    for (const [name, b] of Object.entries(MASTER_ROOM)) expect(inside(b, FLOOR_INSET(FLOOR_BOX.infra)), name).toBe(true)
  })
})

describe('station room props stand on the floor band or hang on the wall', () => {
  const band = (f: FloorId) => floorBand(f)
  const stands = (b: Box, f: FloorId) => inside(b, band(f)) || (b.y < band(f).y && b.y + b.h <= band(f).y + band(f).h && b.y + b.h > band(f).y)
  it('puts the floor bands at the bottom of the drawn glass', () => {
    for (const f of ['programming', 'gateway', 'infra'] as const) {
      const g = FLOOR_INSET(FLOOR_BOX[f])
      expect(band(f).y + band(f).h).toBe(g.y + g.h)
      expect(band(f).h).toBe(FLOOR_BAND_H)
    }
  })
  it('stands the console desk, rack, sofa, table and coffee machine on their floor band', () => {
    for (const k of ['desk', 'rack'] as const) expect(stands(MASTER_ROOM[k], 'infra'), k).toBe(true)
    for (const k of ['sofa', 'table', 'coffee'] as const) expect(stands(BREAK_CORNER[k], 'gateway'), k).toBe(true)
  })
  it('hangs the monitor row, headset hook, ON AIR lamp and planning board on the wall above the band', () => {
    for (const k of ['monitors', 'hook', 'lamp'] as const) expect(MASTER_ROOM[k].y + MASTER_ROOM[k].h, k).toBeLessThanOrEqual(band('infra').y)
    expect(PLANNING_BOARD.y + PLANNING_BOARD.h).toBeLessThanOrEqual(band('programming').y)
  })
  it('keeps the planning board inside the programming floor, above the CM shelf, off every Kiro hit box, the label card and the plate', () => {
    expect(inside(PLANNING_BOARD, FLOOR_INSET(FLOOR_BOX.programming))).toBe(true)
    expect(PLANNING_BOARD.y + PLANNING_BOARD.h).toBeLessThanOrEqual(CM_SHELF.rack.y)
    expect(PLANNING_BOARD.x).toBeGreaterThanOrEqual(CM_SHELF.rack.x)
    expect(PLANNING_BOARD.x + PLANNING_BOARD.w).toBeLessThanOrEqual(CM_SHELF.rack.x + CM_SHELF.rack.w)
    for (const p of [...Object.values(KIRO_SPOT), ...VISIT_SPOT.programming]) expect(overlap(PLANNING_BOARD, hitBox(p))).toBe(false)
    expect(overlap(PLANNING_BOARD, labelCard('programming'))).toBe(false)
    expect(overlap(PLANNING_BOARD, FLOOR_PLATE.programming.box)).toBe(false)
  })
})

describe('floor slabs and plates', () => {
  const floors = Object.keys(FLOOR_PLATE) as (keyof typeof FLOOR_PLATE)[]
  it('numbers the floors 3F, 2F, 1F from the top', () => {
    expect(floors.map((f) => FLOOR_PLATE[f].text)).toEqual(['3F', '2F', '1F'])
  })
  it('puts a slab on each floor boundary, inside the station and clear of Kiro hit boxes', () => {
    const slabs = Object.values(FLOOR_SLAB)
    expect(slabs).toHaveLength(2)
    const bounds = [FLOOR_BOX.gateway.y, FLOOR_BOX.infra.y]
    slabs.forEach((s, i) => {
      expect(inside(s, BUILDING_BOX.station)).toBe(true)
      expect(s.y).toBeLessThanOrEqual(bounds[i])
      expect(s.y + s.h).toBeGreaterThanOrEqual(bounds[i])
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(s, hitBox(p)), `slab ${i} vs ${slug}`).toBe(false)
    })
  })
  it('keeps each plate inside its floor, clear of Kiros, visit points, the label card, shelves and master room', () => {
    for (const f of floors) {
      const box = FLOOR_PLATE[f].box
      const fb = FLOOR_BOX[f]
      expect(inside(box, FLOOR_INSET(fb)), f).toBe(true)
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(box, hitBox(p)), `${f} vs ${slug}`).toBe(false)
      for (const p of VISIT_SPOT[f]) expect(pointIn(p, box), `${f} covers a visit point`).toBe(false)
      expect(overlap(box, labelCard(f)), `${f} vs label`).toBe(false)
      if (f === 'programming') for (const r of [CM_SHELF.rack, PROGRAM_SHELF.rack]) expect(overlap(box, r), 'shelves').toBe(false)
      if (f === 'infra') for (const [name, b] of Object.entries(MASTER_ROOM)) expect(overlap(box, b), name).toBe(false)
    }
  })
  it('fits the MAP_FONT text', () => {
    for (const f of floors) {
      const { box, text } = FLOOR_PLATE[f]
      expect(box.h).toBeGreaterThanOrEqual(MAP_FONT)
      expect(box.w).toBeGreaterThanOrEqual(text.length * MAP_FONT)
    }
  })
})

describe('shelf racks', () => {
  const shelves = [['CM', CM_SHELF], ['program', PROGRAM_SHELF]] as const
  // Half sizes of the drawn items: tape 28 x 18, reel 24 x 24.
  const half = { CM: { w: 14, h: 9 }, program: { w: 12, h: 12 } }
  const slotBox = (name: 'CM' | 'program', i: number): Box => {
    const p = shelfSlot(name === 'CM' ? CM_SHELF : PROGRAM_SHELF, i)
    return { x: p.x - half[name].w, y: p.y - half[name].h, w: half[name].w * 2, h: half[name].h * 2 }
  }
  it('holds 5 tapes and 6 reels', () => {
    expect(CM_SHELF.count).toBe(5)
    expect(PROGRAM_SHELF.count).toBe(6)
  })
  it('contains every slot and stays inside the programming floor', () => {
    for (const [name, s] of shelves) {
      expect(inside(s.rack, FLOOR_BOX.programming), name).toBe(true)
      for (let i = 0; i < s.count; i++) expect(inside(slotBox(name, i), s.rack), `${name} slot ${i}`).toBe(true)
    }
  })
  it('does not overlap any Kiro hit box, visit point or the floor label card', () => {
    const label = labelCard('programming')
    for (const [name, s] of shelves) {
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(s.rack, hitBox(p)), `${name} vs ${slug}`).toBe(false)
      for (const p of VISIT_SPOT.programming) expect(pointIn(p, s.rack), `${name} covers a visit point`).toBe(false)
      expect(overlap(s.rack, label), `${name} vs label`).toBe(false)
    }
  })
  it('keeps the two racks apart', () => {
    expect(overlap(CM_SHELF.rack, PROGRAM_SHELF.rack)).toBe(false)
  })
  it('keeps the racks clear of the floor slabs and plates', () => {
    for (const [name, s] of shelves) {
      for (const [slab, b] of Object.entries(FLOOR_SLAB)) expect(overlap(s.rack, b), `${name} vs ${slab}`).toBe(false)
      for (const [floor, p] of Object.entries(FLOOR_PLATE)) expect(overlap(s.rack, p.box), `${name} vs ${floor} plate`).toBe(false)
    }
  })
  it('keeps the slot positions the tapes and reels had before the racks', () => {
    expect(shelfSlot(CM_SHELF, 0)).toEqual({ x: 380, y: 373 })
    expect(shelfSlot(CM_SHELF, 5)).toEqual({ x: 550, y: 373 })
    expect(shelfSlot(PROGRAM_SHELF, 0)).toEqual({ x: 602, y: 373 })
    expect(shelfSlot(PROGRAM_SHELF, 6)).toEqual({ x: 782, y: 373 })
  })
})

describe('station decorations do not overlap each other', () => {
  const decor: [string, Box][] = [
    ['planning board', PLANNING_BOARD],
    ['CM rack', CM_SHELF.rack],
    ['program rack', PROGRAM_SHELF.rack],
    ...Object.entries(FLOOR_SLAB).map(([k, b]): [string, Box] => [`slab ${k}`, b]),
    ...Object.entries(FLOOR_PLATE).map(([k, p]): [string, Box] => [`plate ${k}`, p.box]),
    ...Object.entries(BREAK_CORNER).map(([k, b]): [string, Box] => [`break ${k}`, b]),
    ...Object.entries(MASTER_ROOM).map(([k, b]): [string, Box] => [`master ${k}`, b]),
  ]
  it('keeps racks, slabs, plates, the break corner and the master room apart', () => {
    for (let i = 0; i < decor.length; i++)
      for (let j = i + 1; j < decor.length; j++) expect(overlap(decor[i][1], decor[j][1]), `${decor[i][0]} vs ${decor[j][0]}`).toBe(false)
  })
  it('keeps every decoration clear of every Kiro hit box', () => {
    for (const [name, b] of decor)
      for (const [slug, p] of Object.entries(KIRO_SPOT)) expect(overlap(b, hitBox(p)), `${name} vs ${slug}`).toBe(false)
  })
})

describe('cutaway label cards', () => {
  const rooms = ['programming', 'gateway', 'infra', 'agency', 'production'] as const
  const spotsIn = (room: (typeof rooms)[number]): [string, Point][] => [
    ...KIROS.filter((k) => k.homeRoom === room).map((k): [string, Point] => [k.slug, KIRO_SPOT[k.slug]]),
    ...(room === 'agency' || room === 'production' ? [] : VISIT_SPOT[room].map((p, i): [string, Point] => [`visit${i}`, p])),
  ]
  it('sits inside its room', () => {
    for (const r of rooms) expect(inside(labelCard(r), roomBox(r)), r).toBe(true)
  })
  it('does not overlap the hit box of any Kiro that stands or visits in that room', () => {
    for (const r of rooms) {
      expect(spotsIn(r).length, r).toBeGreaterThan(0)
      for (const [id, p] of spotsIn(r)) expect(overlap(labelCard(r), hitBox(p)), `${r} label vs ${id}`).toBe(false)
    }
  })
  it('does not overlap any Kiro hit box anywhere in the town', () => {
    const all = [...Object.entries(KIRO_SPOT), ...Object.entries(VISIT_SPOT).flatMap(([f, ps]) => ps.map((p, i): [string, Point] => [`${f}${i}`, p]))]
    for (const r of rooms) for (const [id, p] of all) expect(overlap(labelCard(r), hitBox(p)), `${r} label vs ${id}`).toBe(false)
  })
  it('keeps clear of the floor plates', () => {
    for (const f of ['programming', 'gateway', 'infra'] as const) expect(overlap(labelCard(f), FLOOR_PLATE[f].box), f).toBe(false)
  })
})
