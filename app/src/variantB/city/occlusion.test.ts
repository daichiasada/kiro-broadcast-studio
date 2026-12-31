import { describe, expect, it } from 'vitest'
import { STATION_DEPTH, centreOf } from './CityMap'
import { APERTURES, CLOUD_DECK, POD_H, ROOM_BOUNDS, TREES, VOLUMES, YARD_TREES, corners, insidePoly, iso, type Pt, type Volume } from './grid'

/**
 * R12: an opening in a building front must not be covered by anything drawn after it. The scene sorts its items by depth
 * (CityMap `scene`), so this test rebuilds that order from the same depths and checks the silhouette of every later item
 * against the opening polygons of ROOM_BOUNDS. The cloud deck, its pods and the trees are drawn after the scene.
 */
type RoomId = keyof typeof APERTURES
// The cloud Kiro stands on the deck itself (drawn last), so the cloud has no opening to keep clear.
const OWNER: Record<RoomId, string> = {
  agency: 'agency', production: 'production', home1: 'home1', home2: 'home2', home3: 'home3', programming: 'station', gateway: 'station', infra: 'station',
}
/** The tower is drawn inside the station item. */
const depthOfVolume = (v: Volume): number => (v.id === 'station' || v.id.startsWith('tower') ? STATION_DEPTH : centreOf(v))

const hull = (points: Pt[]): Pt[] => {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y)
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
  const build = (list: Pt[]) => { const out: Pt[] = []; for (const q of list) { while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop(); out.push(q) } return out.slice(0, -1) }
  return [...build(p), ...build([...p].reverse())]
}
const silhouette = (v: Volume): Pt[] => hull([...corners(v.rect, v.z ?? 0), ...corners(v.rect, (v.z ?? 0) + v.h)])

/** Points over the opening polygon (a parallelogram, corners first). */
const samples = (poly: Pt[]): Pt[] => {
  const [tl, tr, , bl] = poly
  const out: Pt[] = []
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) {
    const u = i / 10
    const w = j / 10
    out.push({ x: tl.x + (tr.x - tl.x) * u + (bl.x - tl.x) * w, y: tl.y + (tr.y - tl.y) * u + (bl.y - tl.y) * w })
  }
  return out
}
/** True when the convex shape covers part of the opening (interior samples only, so a shared edge does not count). */
const covers = (shape: Pt[], room: RoomId): boolean => {
  const open = ROOM_BOUNDS[room]
  return samples(open).some((p) => insidePoly(shape, p)) || shape.some((q) => insidePoly(open, q))
}
/** The crown of the tree sprite in the scene defs: an ellipse of 11 by 12 units centred 20 units above the foot, as a 16 sided polygon, plus the 12 unit trunk. */
const treeBox = ([gx, gy]: [number, number]): Pt[] => {
  const q = iso(gx, gy)
  const crown = Array.from({ length: 16 }, (_, i) => ({ x: q.x + 11 * Math.cos((i * Math.PI) / 8), y: q.y - 20 + 12 * Math.sin((i * Math.PI) / 8) }))
  return hull([...crown, { x: q.x - 2, y: q.y + 2 }, { x: q.x + 2, y: q.y + 2 }])
}

describe('nothing drawn after a room opening covers it (R12)', () => {
  const rooms = Object.keys(APERTURES) as RoomId[]
  it('detects the owner itself when it is drawn later (the check can fail)', () => {
    for (const room of rooms) expect(covers(silhouette(VOLUMES.find((v) => v.id === OWNER[room])!), room), room).toBe(true)
  })
  for (const room of rooms) {
    it(`${room}: no later volume, tree, pod or the deck covers the opening`, () => {
      const owner = VOLUMES.find((v) => v.id === OWNER[room])!
      const from = depthOfVolume(owner)
      for (const v of VOLUMES) {
        if (v === owner || depthOfVolume(v) <= from) continue
        expect(covers(silhouette(v), room), `${v.id} (depth ${depthOfVolume(v).toFixed(2)}) over ${room} (depth ${from.toFixed(2)})`).toBe(false)
      }
      for (const t of [...TREES, ...YARD_TREES]) {
        if (t[0] + t[1] > from) expect(covers(treeBox(t), room), `tree ${t} over ${room}`).toBe(false)
      }
      const d = CLOUD_DECK
      expect(covers(hull([...corners(d.rect, d.z - d.thick), ...corners(d.rect, d.z + POD_H)]), room), `cloud deck and pods over ${room}`).toBe(false)
    })
  }
})
