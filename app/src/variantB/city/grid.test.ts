import { describe, expect, it } from 'vitest'
import { ROOMS } from '../../catalog'
import {
  CITY_VIEW, CLOUD_DECK, COLS, DELIVERY_TILE, DISTRICTS, ENTITIES, HOME_TV, INTERSECTIONS, APERTURES, DECK_SPOTS, HOME_WALL, standPoint, ROOM_BOUNDS, LANES, MIN_CITY_PX, POND, ROADS, ROWS,
  TILE_SLOTS, TILE_SLOT_COUNT, TREES, VOLUMES, isRoad, iso, overlaps, type Rect,
} from './grid'

const inside = (r: Rect, o: Rect) => r.gx >= o.gx && r.gy >= o.gy && r.gx + r.gw <= o.gx + o.gw && r.gy + r.gh <= o.gy + o.gh
const grid: Rect = { gx: 0, gy: 0, gw: COLS, gh: ROWS }
const onMap = (p: { x: number; y: number }) => p.x >= 0 && p.y >= 0 && p.x <= CITY_VIEW.w && p.y <= CITY_VIEW.h

describe('city grid (R9.1)', () => {
  it('is 16 x 12 tiles and the map box holds every corner of the land', () => {
    expect([COLS, ROWS]).toEqual([16, 12])
    for (const p of [iso(-0.5, -0.5), iso(COLS + 0.5, -0.5), iso(COLS + 0.5, ROWS + 0.5), iso(-0.5, ROWS + 0.5)]) expect(onMap(p)).toBe(true)
    expect(MIN_CITY_PX).toBeGreaterThan(0)
  })
  it('projects the +gx axis down-right and the +gy axis down-left', () => {
    const o = iso(0, 0)
    expect(iso(1, 0).x).toBeGreaterThan(o.x)
    expect(iso(1, 0).y).toBeGreaterThan(o.y)
    expect(iso(0, 1).x).toBeLessThan(o.x)
    expect(iso(0, 0, 10).y).toBe(o.y - 10)
  })
  it('has two vertical and two horizontal roads with four intersections', () => {
    expect(ROADS).toHaveLength(4)
    expect(INTERSECTIONS).toHaveLength(4)
    for (const i of INTERSECTIONS) expect(isRoad(i.gx, i.gy)).toBe(true)
    expect(LANES.length).toBeGreaterThanOrEqual(12)
  })
})

describe('districts and blocks (R9.2)', () => {
  it('names the five required districts and a park, inside the grid and off the roads', () => {
    const zones = new Set(DISTRICTS.map((d) => d.zone))
    for (const z of ['broadcast', 'agency', 'production', 'residential', 'cloud', 'park']) expect(zones.has(z as never), z).toBe(true)
    for (const d of DISTRICTS) {
      expect(inside(d.rect, grid), d.id).toBe(true)
      for (let x = d.rect.gx; x < d.rect.gx + d.rect.gw; x++) for (let y = d.rect.gy; y < d.rect.gy + d.rect.gh; y++) expect(isRoad(x, y), `${d.id} ${x},${y}`).toBe(false)
    }
    for (let i = 0; i < DISTRICTS.length; i++) for (let j = i + 1; j < DISTRICTS.length; j++) expect(overlaps(DISTRICTS[i].rect, DISTRICTS[j].rect), `${DISTRICTS[i].id} ${DISTRICTS[j].id}`).toBe(false)
  })
  it('keeps every block inside its own district and no two blocks overlap', () => {
    const own = new Map<string, Rect[]>()
    for (const d of DISTRICTS) own.set(d.zone, [...(own.get(d.zone) ?? []), d.rect])
    for (const v of VOLUMES) expect(own.get(v.zone)!.some((r) => inside(v.rect, r)), v.id).toBe(true)
    for (let i = 0; i < VOLUMES.length; i++) for (let j = i + 1; j < VOLUMES.length; j++) {
      const [a, b] = [VOLUMES[i], VOLUMES[j]]
      if ((a.z ?? 0) !== (b.z ?? 0)) continue
      expect(overlaps(a.rect, b.rect), `${a.id} ${b.id}`).toBe(false)
    }
  })
  it('puts every entity in its district with a door on a visible face', () => {
    for (const e of Object.values(ENTITIES)) {
      const d = DISTRICTS.find((x) => x.id === e.district)!
      expect(inside(e.footprint, d.rect), e.id).toBe(true)
      expect(e.anchor.y).toBeLessThan(e.base.y)
      if (!e.doorTile) { expect(e.id).toBe('tower'); continue }
      const [gx, gy] = e.doorTile
      const f = e.footprint
      const eq = (a: number, b: number) => Math.abs(a - b) < 1e-9
      const onRight = eq(gx, f.gx + f.gw) && gy >= f.gy && gy <= f.gy + f.gh
      const onLeft = eq(gy, f.gy + f.gh) && gx >= f.gx && gx <= f.gx + f.gw
      expect(onRight || onLeft, `${e.id} door`).toBe(true)
      expect(e.door).toEqual(iso(gx, gy))
    }
  })
  it('makes the station tower the tallest landmark, with a radio mast room above it', () => {
    const top = Math.max(...VOLUMES.map((v) => (v.z ?? 0) + v.h))
    expect((VOLUMES.find((v) => v.id === 'tower-top')!.z ?? 0) + VOLUMES.find((v) => v.id === 'tower-top')!.h).toBe(top)
    expect(onMap(iso(7, 1, top + 64))).toBe(true)
  })
  it('has three home lots with a TV each and seven pod slots on the cloud deck', () => {
    for (const id of ['home1', 'home2', 'home3'] as const) {
      expect(ENTITIES[id].district).toBe('residential')
      expect(onMap(HOME_TV[id])).toBe(true)
    }
    expect(TILE_SLOTS).toHaveLength(TILE_SLOT_COUNT)
    expect(TILE_SLOT_COUNT).toBe(7)
    const cloud = DISTRICTS.find((d) => d.id === 'cloud')!.rect
    for (const s of TILE_SLOTS) expect(inside(s.footprint, CLOUD_DECK.rect)).toBe(true)
    expect(inside(CLOUD_DECK.rect, cloud)).toBe(true)
    expect(VOLUMES.some((v) => v.id.startsWith('rack-'))).toBe(false)
    expect(new Set(TILE_SLOTS.map((s) => `${s.anchor.x},${s.anchor.y}`)).size).toBe(7)
  })
  it('keeps trees in the park and off the pond', () => {
    const park = DISTRICTS.find((d) => d.id === 'park')!.rect
    for (const [x, y] of TREES) {
      expect(inside({ gx: x, gy: y, gw: 0, gh: 0 }, park), `${x},${y}`).toBe(true)
      expect(overlaps(POND, { gx: x - 0.2, gy: y - 0.2, gw: 0.4, gh: 0.4 })).toBe(false)
    }
  })
})

describe('Kiro openings (R12)', () => {
  it('gives every room of the catalog but the cloud an opening in the front wall of its building', () => {
    for (const r of ROOMS.filter((x) => x.id !== 'cloud')) {
      const a = APERTURES[r.id as keyof typeof APERTURES]
      expect(a, r.id).toBeTruthy()
      expect(a.gx1 - a.gx0, r.id).toBeGreaterThan(1)
      expect(ROOM_BOUNDS[r.id], r.id).toHaveLength(4)
      for (const q of ROOM_BOUNDS[r.id]) expect(onMap(q), r.id).toBe(true)
    }
  })
  it('puts the cloud Kiro on the cloud deck: every spot is on the deck top, clear of the pods, and the bounds start at deck height', () => {
    const d = CLOUD_DECK.rect
    for (const [gx, gy] of DECK_SPOTS) {
      expect(gx, 'spot x on deck').toBeGreaterThan(d.gx)
      expect(gx).toBeLessThan(d.gx + d.gw)
      expect(gy).toBeGreaterThan(d.gy)
      expect(gy).toBeLessThan(d.gy + d.gh)
    }
    const spot = standPoint('cloud', 0)
    const floor = iso(DECK_SPOTS[0][0], DECK_SPOTS[0][1], CLOUD_DECK.z)
    expect(spot).toEqual(floor)
    expect(ROOM_BOUNDS.cloud.length).toBeGreaterThanOrEqual(4)
    // The first spot is not over any pod footprint.
    for (const t of TILE_SLOTS) expect(overlaps(t.footprint, { gx: DECK_SPOTS[0][0] - 0.3, gy: DECK_SPOTS[0][1] - 0.2, gw: 0.6, gh: 0.4 })).toBe(false)
  })
  it('keeps each home window in the front wall of its own home', () => {
    for (const id of ['home1', 'home2', 'home3'] as const) {
      const f = ENTITIES[id].footprint
      expect(APERTURES[id].gy).toBeCloseTo(f.gy + f.gh, 5)
      expect(APERTURES[id].gx0).toBeGreaterThan(f.gx)
      expect(APERTURES[id].gx1).toBeLessThan(f.gx + f.gw)
      expect(APERTURES[id].z1).toBeLessThan(HOME_WALL)
    }
  })
})

describe('delivery paths', () => {
  it('run from the sender door along road centre lines to the station door', () => {
    for (const from of ['agency', 'production'] as const) {
      const p = DELIVERY_TILE[from]
      expect(p[0]).toEqual(ENTITIES[from].doorTile)
      expect(p[p.length - 1]).toEqual(ENTITIES.station.doorTile)
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]]
        expect(a[0] === b[0] || a[1] === b[1], `${from} segment ${i} is axis aligned`).toBe(true)
        if (i >= 2 && i < p.length - 1) {
          const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
          expect(isRoad(Math.floor(mid[0]), Math.floor(mid[1])), `${from} segment ${i} on road`).toBe(true)
        }
      }
    }
  })
})
