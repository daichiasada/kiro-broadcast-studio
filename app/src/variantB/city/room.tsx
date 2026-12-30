import { PALETTE } from '../../town/palette'
import type { TvState } from '../../components/TownBuildings'
import { KIRO, ROOM, type MatId } from '../kiro'
import { TV_TEXT } from './CityBuildings'
import { corners, iso } from './grid'
import { faces, frontPlate, pts, sidePlate } from './draw'
import type { Piece, RoomDef, WallItem } from './rooms'
import { SLAB_T } from './rooms'

/**
 * Drawing of one room box (R11.2). The room is drawn in the iso frame of the map (back corner at iso(0, 0)); the caller
 * moves it with a translate. Order: walls, floor, slab, wall items, then pieces and Kiros sorted by depth (CityCutaway).
 */
const LINE = { stroke: ROOM.ink, strokeWidth: 1, strokeLinejoin: 'round' } as const

function Cube({ gx, gy, z = 0, w, d, h, mat }: { gx: number; gy: number; z?: number; w: number; d: number; h: number; mat: MatId }) {
  const f = faces({ gx, gy, gw: w, gh: d }, z, h)
  const m = ROOM.mat[mat]
  return (
    <g {...LINE}>
      <polygon points={pts(f.left)} fill={m.left} />
      <polygon points={pts(f.right)} fill={m.right} />
      <polygon points={pts(f.top)} fill={m.top} />
    </g>
  )
}

/** The back wall plane gy = 0 and the left wall plane gx = 0 as plates; `u` runs along the wall. */
const plate = (wall: 'back' | 'left', u0: number, u1: number, z0: number, z1: number) => (wall === 'back' ? frontPlate(u0, u1, 0, z0, z1) : sidePlate(0, u0, u1, z0, z1))
/** Text on a wall plate reads left to right: down to the right on the back wall, up to the right on the left wall (which starts at the larger gy). */
const wallText = (wall: 'back' | 'left', u: number, z: number) => {
  const q = wall === 'back' ? iso(u, 0, z) : iso(0, u, z)
  return `matrix(1 ${wall === 'back' ? 0.5 : -0.5} 0 1 ${q.x.toFixed(1)} ${q.y.toFixed(1)})`
}

/** Back walls, the floor in a checker, the slab edge and the trim along the feet and tops of the walls. */
export function Shell({ r }: { r: RoomDef }) {
  const t = ROOM.theme[r.theme]
  const tiles = []
  for (let i = 0; i < r.w; i++) for (let j = 0; j < r.d; j++) tiles.push(<polygon key={`${i}-${j}`} points={pts(corners({ gx: i, gy: j, gw: 1, gh: 1 }))} fill={(i + j) % 2 ? t.floorAlt : t.floor} />)
  const top = (wall: 'back' | 'left') => (wall === 'back' ? [iso(0, 0, r.h), iso(r.w, 0, r.h)] : [iso(0, 0, r.h), iso(0, r.d, r.h)])
  return (
    <g data-room-shell={r.id}>
      <polygon points={pts(frontPlate(0, r.w, 0, 0, r.h))} fill={t.back} {...LINE} />
      <polygon points={pts(sidePlate(0, 0, r.d, 0, r.h))} fill={t.left} {...LINE} />
      <g {...LINE} strokeWidth={0.5}>{tiles}</g>
      <polygon points={pts([iso(r.w, 0), iso(r.w, r.d), iso(r.w, r.d, -SLAB_T), iso(r.w, 0, -SLAB_T)])} fill={ROOM.theme[r.theme].left} {...LINE} />
      <polygon points={pts([iso(0, r.d), iso(r.w, r.d), iso(r.w, r.d, -SLAB_T), iso(0, r.d, -SLAB_T)])} fill={ROOM.theme[r.theme].back} {...LINE} />
      <polygon points={pts(frontPlate(0, r.w, 0, 0, 5))} fill={t.trim} />
      <polygon points={pts(sidePlate(0, 0, r.d, 0, 5))} fill={t.trim} />
      {(['back', 'left'] as const).map((w) => <polyline key={w} points={pts(top(w))} fill="none" stroke={t.trim} strokeWidth={3} strokeLinecap="round" />)}
      <polyline points={pts([iso(r.w, r.d), iso(r.w, 0), iso(0, 0), iso(0, r.d)])} fill="none" stroke={t.trim} strokeWidth={2} strokeLinejoin="round" />
    </g>
  )
}

function Wall({ it, r }: { it: WallItem; r: RoomDef }) {
  const t = ROOM.theme[r.theme]
  const { wall, u0, u1, z0, z1, kind } = it
  const frame = <polygon points={pts(plate(wall, u0, u1, z0, z1))} fill="none" stroke={t.trim} strokeWidth={3} strokeLinejoin="round" />
  if (kind === 'window') {
    const mid = (u0 + u1) / 2
    const zm = (z0 + z1) / 2
    return (
      <g data-wall="window">
        <polygon points={pts(plate(wall, u0, u1, z0, z1))} fill={ROOM.glass} />
        <polygon points={pts(plate(wall, u0 + (u1 - u0) * 0.1, u0 + (u1 - u0) * 0.5, zm + 2, z1 - 5))} fill={ROOM.cloudPuff} opacity={0.5} />
        <path d={`M${pts([plate(wall, mid, mid, z0, z1)[0]])}L${pts([plate(wall, mid, mid, z0, z1)[3]])}M${pts([plate(wall, u0, u1, zm, zm)[0]])}L${pts([plate(wall, u0, u1, zm, zm)[1]])}`} stroke={t.trim} strokeWidth={2} />
        {frame}
      </g>
    )
  }
  if (kind === 'door') {
    const knob = wall === 'back' ? iso(u1 - 0.15, 0, z1 / 2) : iso(0, u1 - 0.15, z1 / 2)
    return (
      <g data-wall="door">
        <polygon points={pts(plate(wall, u0, u1, z0, z1))} fill={KIRO.page} />
        <polygon points={pts(plate(wall, u0 + 0.12, u1 - 0.12, 8, z1 - 8))} fill="none" stroke={t.trim} strokeWidth={1} opacity={0.8} />
        {frame}
        <circle cx={knob.x} cy={knob.y} r={2.5} fill={t.trim} />
      </g>
    )
  }
  if (kind === 'board') {
    const n = [KIRO.accentHi, ROOM.mat.pink.top, ROOM.mat.teal.top, ROOM.mat.leaf.top]
    const dz = (z1 - z0) / 3
    const du = (u1 - u0) / 3
    return (
      <g data-wall="board">
        <polygon points={pts(plate(wall, u0, u1, z0, z1))} fill={ROOM.mat.pale.top} />
        {[0, 1, 2, 3, 4].map((i) => {
          const a = u0 + du * 0.25 + (i % 3) * du
          const z = z0 + dz * 0.3 + (i < 3 ? dz : 0)
          return <polygon key={i} points={pts(plate(wall, a, a + du * 0.6, z, z + dz * 0.6))} fill={n[i % n.length]} />
        })}
        {frame}
      </g>
    )
  }
  if (kind === 'screens') {
    const cols = Math.round(u1 - u0)
    const cw = (u1 - u0) / cols
    const half = (z1 - z0) / 2
    return (
      <g data-wall="screens">
        <polygon points={pts(plate(wall, u0 - 0.05, u1 + 0.05, z0 - 3, z1 + 3))} fill={ROOM.mat.dark.right} stroke={t.trim} strokeWidth={2} />
        {Array.from({ length: cols * 2 }, (_, i) => {
          const c = i % cols
          const row = Math.floor(i / cols)
          const a = u0 + c * cw
          return <polygon key={i} points={pts(plate(wall, a + 0.04, a + cw - 0.04, z0 + row * half + 2, z0 + (row + 1) * half - 2))} fill={(c + row) % 3 === 0 ? ROOM.screenAlt : ROOM.screen} />
        })}
      </g>
    )
  }
  return (
    <g data-wall="lamp">
      <polygon points={pts(plate(wall, u0, u1, z0, z1))} fill={KIRO.accentDeepest} stroke={KIRO.accentHi} strokeWidth={2} strokeLinejoin="round" />
      <text transform={wallText(wall, u0 + 0.14, z0 + 7)} fontSize={13} fontWeight={700} fill={KIRO.text}>ON AIR</text>
    </g>
  )
}

export function WallItems({ r }: { r: RoomDef }) {
  return <g aria-hidden="true">{r.wall.map((it, i) => <Wall key={i} it={it} r={r} />)}</g>
}

/** Small icons of the deliveries: a CM tape and a program reel, drawn flat at a point. */
export const TapeIcon = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-9} y={-6} width={18} height={12} rx={2} fill={PALETTE.tape} stroke={PALETTE.tapeEdge} />
    <circle cx={-3.5} cy={0} r={2.2} fill={KIRO.page} />
    <circle cx={3.5} cy={0} r={2.2} fill={KIRO.page} />
  </g>
)
export const ReelIcon = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle r={8} fill={PALETTE.reel} stroke={PALETTE.reelEdge} strokeWidth={1.5} />
    <circle r={2.2} fill={KIRO.page} />
  </g>
)
export const EnvelopeIcon = ({ x, y, color }: { x: number; y: number; color: string }) => (
  <g transform={`translate(${x - 9} ${y - 6})`}>
    <rect width={18} height={12} rx={1.5} fill={PALETTE.cardFill} stroke={color} strokeWidth={1.5} />
    <path d="M0 0L9 7L18 0" fill="none" stroke={color} strokeWidth={1.5} />
  </g>
)

interface FurnitureProps { piece: Piece; tv: TvState; counts: { cm: number; program: number } }

/** One piece, built from cuboids and plates. Decoration only; the TV and the shelves carry the data of the town. */
export function Furniture({ piece: q, tv, counts }: FurnitureProps) {
  const { gx, gy, gw, gd } = q
  const z = q.z ?? 0
  const mat = q.mat ?? 'pale'
  switch (q.kind) {
    case 'desk': {
      const h = q.h ?? 22
      const top = Math.min(4, h / 3)
      return (
        <g data-piece="desk">
          <Cube gx={gx} gy={gy} w={0.12} d={gd} h={h - top} mat={mat} />
          <Cube gx={gx + gw - 0.12} gy={gy} w={0.12} d={gd} h={h - top} mat={mat} />
          <Cube gx={gx} gy={gy} z={h - top} w={gw} d={gd} h={top} mat={mat} />
        </g>
      )
    }
    case 'counter':
      return <g data-piece="counter"><Cube gx={gx} gy={gy} w={gw} d={gd} h={q.h ?? 28} mat={mat} /></g>
    case 'monitor': {
      const f = frontPlate(gx + 0.05, gx + gw - 0.05, gy + 0.13, z + 5, z + 21)
      return (
        <g data-piece="monitor">
          <Cube gx={gx + gw / 2 - 0.08} gy={gy + 0.05} z={z} w={0.16} d={0.16} h={5} mat="dark" />
          <Cube gx={gx} gy={gy} z={z + 4} w={gw} d={0.12} h={18} mat="dark" />
          <polygon points={pts(f)} fill={ROOM.screen} />
        </g>
      )
    }
    case 'machine':
      return <g data-piece="machine"><Cube gx={gx} gy={gy} z={z} w={gw} d={gd} h={q.h ?? 18} mat={mat} /><polygon points={pts(frontPlate(gx + 0.08, gx + gw - 0.08, gy + gd, z + 8, z + 14))} fill={ROOM.screenOff} /></g>
    case 'cabinet': {
      const h = q.h ?? 60
      const lights = [0, 1, 2, 3].map((i) => iso(gx + gw, gy + gd * 0.5, 10 + i * (h - 16) / 3))
      return (
        <g data-piece="cabinet">
          <Cube gx={gx} gy={gy} w={gw} d={gd} h={h} mat={mat} />
          {lights.map((l, i) => <circle key={i} cx={l.x} cy={l.y} r={2} fill={i % 2 ? ROOM.screen : ROOM.screenAlt} />)}
        </g>
      )
    }
    case 'shelf': {
      const h = q.h ?? 54
      const n = q.slots ?? 4
      const x0 = gx + 0.12
      const step = (gw - 0.24) / n
      const face = frontPlate(gx + 0.08, gx + gw - 0.08, gy + gd, 8, h - 6)
      const filled = q.holds === 'cm' ? Math.min(counts.cm, n) : q.holds === 'program' ? Math.min(counts.program, n) : n
      return (
        <g data-piece="shelf" data-shelf={q.holds === 'cm' || q.holds === 'program' ? q.holds : undefined}>
          <Cube gx={gx} gy={gy} w={gw} d={gd} h={h} mat={mat} />
          <polygon points={pts(face)} fill={ROOM.mat.dark.right} />
          <polygon points={pts(frontPlate(gx + 0.08, gx + gw - 0.08, gy + gd, 8, 12))} fill={ROOM.mat.dark.top} />
          <polygon points={pts(frontPlate(gx + 0.08, gx + gw - 0.08, gy + gd, 31, 33))} fill={ROOM.mat.dark.top} />
          {Array.from({ length: n }, (_, i) => {
            const c = iso(x0 + step * (i + 0.5), gy + gd, 22)
            const on = i < filled
            if (q.holds === 'program' || q.holds === 'reels') return on ? <ReelIcon key={i} x={c.x} y={c.y} s={0.62} /> : <circle key={i} cx={c.x} cy={c.y} r={4} fill="none" stroke={ROOM.mat.slate.left} strokeWidth={1} />
            return on ? <TapeIcon key={i} x={c.x} y={c.y} s={q.holds === 'cm' ? 0.55 : 0.6} /> : <rect key={i} x={c.x - 5} y={c.y - 3} width={10} height={6} fill="none" stroke={ROOM.mat.slate.left} strokeWidth={1} />
          })}
        </g>
      )
    }
    case 'sofa':
      return (
        <g data-piece="sofa">
          <Cube gx={gx} gy={gy} w={gw} d={gd} h={12} mat={mat} />
          <Cube gx={gx} gy={gy} z={12} w={gw} d={0.25} h={22} mat={mat} />
          <Cube gx={gx} gy={gy + 0.25} z={12} w={0.25} d={gd - 0.25} h={10} mat={mat} />
          <Cube gx={gx + gw - 0.25} gy={gy + 0.25} z={12} w={0.25} d={gd - 0.25} h={10} mat={mat} />
        </g>
      )
    case 'tv': {
      const sx = gx + 0.25
      const y0 = gy + 0.12
      const y1 = gy + gd - 0.12
      const t = iso(sx, y1 - 0.1, 30)
      return (
        <g data-piece="tv">
          <Cube gx={gx} gy={gy} w={gw} d={gd} h={14} mat="slate" />
          <Cube gx={gx + 0.05} gy={y0} z={14} w={0.2} d={y1 - y0} h={44} mat="dark" />
          <polygon points={pts(sidePlate(sx, y0 + 0.07, y1 - 0.07, 17, 54))} fill={PALETTE.tvGlow[tv]} />
          <text transform={`matrix(1 -0.5 0 1 ${t.x.toFixed(1)} ${t.y.toFixed(1)})`} fontSize={13} fontWeight={700} fill={KIRO.page} textLength={TV_TEXT[tv].length > 4 ? 40 : undefined} lengthAdjust="spacingAndGlyphs">{TV_TEXT[tv]}</text>
        </g>
      )
    }
    case 'plant': {
      const c = iso(gx + gw / 2, gy + gd / 2, 12)
      return (
        <g data-piece="plant">
          <Cube gx={gx} gy={gy} w={gw} d={gd} h={12} mat="pink" />
          <ellipse cx={c.x - 7} cy={c.y - 12} rx={6} ry={13} fill={ROOM.mat.leaf.right} transform={`rotate(-25 ${c.x - 7} ${c.y - 12})`} {...LINE} />
          <ellipse cx={c.x + 7} cy={c.y - 12} rx={6} ry={13} fill={ROOM.mat.leaf.left} transform={`rotate(25 ${c.x + 7} ${c.y - 12})`} {...LINE} />
          <ellipse cx={c.x} cy={c.y - 17} rx={7} ry={15} fill={ROOM.mat.leaf.top} {...LINE} />
        </g>
      )
    }
    case 'lamp': {
      const h = q.h ?? 56
      const a = iso(gx + gw / 2, gy + gd / 2, z)
      const b = iso(gx + gw / 2, gy + gd / 2, z + h)
      return (
        <g data-piece="lamp">
          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={ROOM.mat.slate.top} strokeWidth={3} />
          <Cube gx={gx} gy={gy} z={z + h - 8} w={gw} d={gd} h={10} mat="pale" />
        </g>
      )
    }
    case 'rug':
      return (
        <g data-piece="rug" opacity={0.95}>
          <polygon points={pts(corners({ gx, gy, gw, gh: gd }, 0.5))} fill={ROOM.rug} stroke={ROOM.rugEdge} strokeWidth={2} strokeLinejoin="round" />
          <polygon points={pts(corners({ gx: gx + 0.2, gy: gy + 0.2, gw: gw - 0.4, gh: gd - 0.4 }, 0.5))} fill="none" stroke={ROOM.rugEdge} strokeWidth={1} />
        </g>
      )
    case 'tripod': {
      const c = iso(gx + gw / 2, gy + gd / 2)
      const top = iso(gx + gw / 2, gy + gd / 2, 34)
      return (
        <g data-piece="tripod">
          <path d={`M${top.x} ${top.y}L${c.x - 12} ${c.y + 4}M${top.x} ${top.y}L${c.x + 12} ${c.y + 4}M${top.x} ${top.y}L${c.x} ${c.y + 9}`} stroke={ROOM.mat.slate.top} strokeWidth={2.5} strokeLinecap="round" />
          <Cube gx={gx + 0.05} gy={gy + 0.05} z={34} w={0.4} d={0.3} h={14} mat="dark" />
          <Cube gx={gx + 0.45} gy={gy + 0.1} z={38} w={0.2} d={0.2} h={7} mat="slate" />
        </g>
      )
    }
    case 'clapper': {
      const stripe = iso(gx + gw / 2, gy + gd / 2, 20)
      return (
        <g data-piece="clapper">
          <Cube gx={gx} gy={gy} w={gw} d={gd} h={14} mat="slate" />
          <Cube gx={gx} gy={gy} z={14} w={gw} d={gd} h={6} mat="dark" />
          <circle cx={stripe.x} cy={stripe.y} r={2} fill={ROOM.mat.pale.top} />
        </g>
      )
    }
    default:
      return null
  }
}

/** Depth of a piece for the back-to-front order: its nearest corner. */
export const pieceDepth = (q: Piece): number => (q.kind === 'rug' ? -1 : q.gx + q.gw + q.gy + q.gd)
