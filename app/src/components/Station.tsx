import { BUILDINGS, KIROS, ROOMS, roomById, type BuildingId, type RoomId } from '../catalog'
import type { StationState } from '../state/kiroMachine'
import { KiroCharacter } from './KiroCharacter'

const W = 900
const ROOM_H = 182

/** Layout of each building and room, in SVG units. */
const BUILDING_RECT: Record<BuildingId, { x: number; y: number; w: number; h: number }> = {
  agency: { x: 10, y: 10, w: 435, h: 216 },
  home: { x: 455, y: 10, w: 435, h: 216 },
  station: { x: 10, y: 262, w: 880, h: 596 },
}
const ROOM_RECT: Record<RoomId, { x: number; y: number; w: number }> = {
  agency: { x: 24, y: 34, w: 407 },
  home: { x: 469, y: 34, w: 407 },
  programming: { x: 24, y: 286, w: 852 },
  gateway: { x: 24, y: 476, w: 852 },
  infra: { x: 24, y: 666, w: 852 },
}
const HEIGHT = 870

interface Props {
  station: StationState
  selected: string | null
  bubbles: Record<string, string>
  onSelect: (slug: string) => void
}

export function Station({ station, selected, bubbles, onSelect }: Props) {
  // Kiros visiting another room are spread out so they do not overlap.
  const offsetIn = (slug: string) => {
    const room = station[slug].room
    const peers = KIROS.filter((k) => station[k.slug].room === room && k.homeRoom !== room)
    return peers.findIndex((k) => k.slug === slug)
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${HEIGHT}`}
      className="w-full max-w-4xl"
      role="img"
      aria-label="Three buildings: an ad agency, a broadcast station with three floors, and the viewers' home"
    >
      {BUILDINGS.map((b) => {
        const r = BUILDING_RECT[b.id]
        return (
          <g key={b.id}>
            <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="14" fill="#f5f3ff" stroke="#6d28d9" strokeWidth="4" />
            <text x={r.x + r.w / 2} y={r.y + 16} textAnchor="middle" fontSize="14" fontWeight="700" fill="#4c1d95">
              {b.name}
            </text>
          </g>
        )
      })}

      {/* Flow between the buildings */}
      <g fontSize="12" fill="#6d28d9" fontWeight="600" textAnchor="middle">
        <text x="228" y="248">CM material ↓</text>
        <text x="672" y="248">↑ Broadcast signal</text>
      </g>

      {ROOMS.map((r) => {
        const rr = ROOM_RECT[r.id]
        return (
          <g key={r.id}>
            <rect x={rr.x} y={rr.y} width={rr.w} height={ROOM_H} rx="8" fill={r.color} stroke="#00000030" />
            <text x={rr.x + 16} y={rr.y + 24} fontSize="16" fontWeight="700" fill="#374151">
              {r.name}
              {r.building !== 'station' && (
                <tspan fontSize="12" fontWeight="400" fill="#6b7280">{`  ·  Layer: ${r.layer}`}</tspan>
              )}
            </text>
            {r.building === 'station' && (
              <text x={rr.x + 16} y={rr.y + 42} fontSize="12" fill="#6b7280">Layer: {r.layer}</text>
            )}
          </g>
        )
      })}

      {/* TV in the viewers' home */}
      <g aria-hidden="true">
        <rect x="786" y="129" width="76" height="60" rx="6" fill="#374151" />
        <rect x="792" y="135" width="64" height="46" rx="3" fill="#bfdbfe" />
        <text x="824" y="162" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e3a8a">ON AIR</text>
      </g>

      {KIROS.map((k) => {
        const rt = station[k.slug]
        const away = rt.room !== k.homeRoom
        const rr = ROOM_RECT[rt.room]
        const x = away ? 330 + offsetIn(k.slug) * 110 : k.homeX
        const y = rr.y + 170
        const bubble = bubbles[k.slug]
        const bw = roomById(k.homeRoom).building === 'home' ? 140 : 200
        return (
          <g key={k.slug} className="kiro-pos" style={{ transform: `translate(${x}px, ${y}px)` }}>
            <KiroCharacter
              name={k.name}
              color={k.color}
              state={rt.state}
              selected={selected === k.slug}
              onClick={() => onSelect(k.slug)}
            />
            <text x="0" y="18" textAnchor="middle" fontSize="12" fill="#374151">{k.name}</text>
            {bubble && (
              <foreignObject x={-bw / 2} y="-140" width={bw} height="55">
                <div className="bubble-wrap">
                  <div className="bubble" role="status">{bubble}</div>
                </div>
              </foreignObject>
            )}
          </g>
        )
      })}
    </svg>
  )
}
