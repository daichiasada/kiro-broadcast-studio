import { describe, expect, it } from 'vitest'
import { KIROS, ROOMS, type RoomId } from '../../catalog'
import { initialStation, type StationState } from '../../state/kiroMachine'
import { CITY_KIRO_SCALE, HIT_R, kiroPoint } from './CityActors'
import { cutawayKiroPoint, cutawayMinPx } from './CityCutaway'
import { CITY_VIEW, KIRO_H, MIN_CITY_PX, ROOM_BOUNDS, insidePoly, kiroBox, type Pt } from './grid'
import { CUTAWAY_ROOMS, ROOM_KIRO_SCALE, cutawayPlan, roomExtent, roomPoint, type CutawayId, type PlanRoom } from './rooms'

/** Every Kiro of the real catalog is inside its room (R12): in the map openings (ROOM_BOUNDS) and in the cutaway room boxes. */
const everyoneIn = (room: RoomId): StationState => Object.fromEntries(Object.entries(initialStation()).map(([slug, rt]) => [slug, { ...rt, room }]))
const IDS = ROOMS.map((r) => r.id)

describe('Kiros stand inside their rooms on the map (R12)', () => {
  const cases: [string, (r: RoomId) => StationState][] = [['all at home', () => initialStation()], ['everyone visiting the room', everyoneIn]]
  for (const [label, make] of cases) {
    for (const room of IDS) {
      it(`${room}: ${label}`, () => {
        const st = make(room)
        for (const k of KIROS) {
          const r = st[k.slug].room
          const p = kiroPoint(k.slug, st)
          expect(insidePoly(ROOM_BOUNDS[r], p), `${k.slug} feet in ${r}`).toBe(true)
          for (const c of kiroBox(p, CITY_KIRO_SCALE)) expect(insidePoly(ROOM_BOUNDS[r], c), `${k.slug} figure box in ${r}`).toBe(true)
        }
      })
    }
  }
  it('makes the infra room hold its two residents side by side', () => {
    const st = initialStation()
    const [a, b] = KIROS.filter((k) => k.homeRoom === 'infra').map((k) => kiroPoint(k.slug, st))
    expect(Math.abs(a.x - b.x)).toBeGreaterThan(20)
  })
  it('draws Kiros larger than the old 0.32', () => {
    expect(CITY_KIRO_SCALE).toBeGreaterThan(0.32)
  })
  it('keeps the tap area at 44 CSS px or more at the smallest map width and bubbles inside the view', () => {
    expect(2 * HIT_R * (MIN_CITY_PX / CITY_VIEW.w)).toBeGreaterThanOrEqual(44)
    for (const room of IDS) {
      const st = everyoneIn(room)
      for (const k of KIROS) {
        const p = kiroPoint(k.slug, st)
        expect(p.x - 120, `${k.slug} bubble left`).toBeGreaterThanOrEqual(0)
        expect(p.x + 120, `${k.slug} bubble right`).toBeLessThanOrEqual(CITY_VIEW.w)
        expect(p.y - KIRO_H * CITY_KIRO_SCALE - 94, `${k.slug} bubble top`).toBeGreaterThanOrEqual(0)
      }
    }
  })
})

/** The silhouette of a room box (floor, back walls up to the ceiling) in plan coordinates; convex. */
const roomHull = (r: PlanRoom): Pt[] => {
  const d = r.def
  const at = (gx: number, gy: number, z = 0): Pt => { const q = roomPoint(gx, gy, z); return { x: r.ox + q.x, y: r.oy + q.y } }
  return [at(0, d.d, d.h), at(0, 0, d.h), at(d.w, 0, d.h), at(d.w, 0), at(d.w, d.d), at(0, d.d)]
}
const floorDiamond = (r: PlanRoom): Pt[] => {
  const at = (gx: number, gy: number): Pt => { const q = roomPoint(gx, gy); return { x: r.ox + q.x, y: r.oy + q.y } }
  return [at(0, 0), at(r.def.w, 0), at(r.def.w, r.def.d), at(0, r.def.d)]
}

describe('Kiros stand inside their rooms in the cutaway (R12)', () => {
  const ids = Object.keys(CUTAWAY_ROOMS) as CutawayId[]
  it('keeps the tap area at 44 CSS px or more at the smallest cutaway width (R12.5)', () => {
    for (const id of ids) expect(2 * HIT_R * (cutawayMinPx(id) / cutawayPlan(id).w), id).toBeGreaterThanOrEqual(44)
  })
  it('has the floor diamond inside the hull of the room box', () => {
    for (const id of ids) for (const r of cutawayPlan(id).rooms) {
      const e = roomExtent(r.def)
      expect(e.up).toBeGreaterThan(0)
      for (const c of floorDiamond(r)) expect(insidePoly(roomHull(r), c), `${r.def.id}`).toBe(true)
    }
  })
  for (const id of ids) {
    for (const r of cutawayPlan(id).rooms) {
      it(`${r.def.id}: any number of Kiros, up to the whole catalog, stay inside the room box`, () => {
        for (let n = 0; n < KIROS.length; n++) {
          const p = cutawayKiroPoint(r, n)
          expect(insidePoly(floorDiamond(r), p), `${r.def.id} ${n} feet on the floor`).toBe(true)
          for (const c of kiroBox(p, ROOM_KIRO_SCALE)) expect(insidePoly(roomHull(r), c), `${r.def.id} ${n} figure box`).toBe(true)
        }
      })
    }
  }
})

describe('each home cutaway shows its TV and its Kiro inside the room (owner: homes must open)', () => {
  for (const id of ['home1', 'home2', 'home3'] as const) {
    it(`${id}: the TV stands inside the room box and the resident Kiro stands on its floor`, () => {
      const [r] = cutawayPlan(id).rooms
      const tv = r.def.pieces.find((q) => q.kind === 'tv')
      expect(tv, `${id} has a TV`).toBeTruthy()
      const hull = roomHull(r)
      const at = (gx: number, gy: number, z: number): Pt => { const q = roomPoint(gx, gy, z); return { x: r.ox + q.x, y: r.oy + q.y } }
      const top = tv!.z ?? 0
      for (const [gx, gy] of [[tv!.gx, tv!.gy], [tv!.gx + tv!.gw, tv!.gy], [tv!.gx + tv!.gw, tv!.gy + tv!.gd], [tv!.gx, tv!.gy + tv!.gd]]) {
        for (const z of [top, top + (tv!.h ?? 54)]) expect(insidePoly(hull, at(gx, gy, z)), `${id} TV corner ${gx},${gy},${z}`).toBe(true)
      }
      const kiro = KIROS.find((k) => k.homeRoom === id)!
      const st = initialStation()
      expect(st[kiro.slug].room, 'the viewer Kiro starts at home').toBe(id)
      const p = cutawayKiroPoint(r, 0)
      expect(insidePoly(floorDiamond(r), p)).toBe(true)
      for (const c of kiroBox(p, ROOM_KIRO_SCALE)) expect(insidePoly(hull, c)).toBe(true)
    })
  }
})
