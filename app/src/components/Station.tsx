import { KIROS, ROOMS, roomById } from '../catalog'
import type { StationState } from '../state/kiroMachine'
import { KiroCharacter } from './KiroCharacter'

const W = 900
const FLOOR_H = 220
const TOP = 30

interface Props {
  station: StationState
  selected: string | null
  bubbles: Record<string, string>
  onSelect: (slug: string) => void
}

export function Station({ station, selected, bubbles, onSelect }: Props) {
  const height = TOP + ROOMS.length * FLOOR_H + 20
  // Kiros sharing a room are spread out so they do not overlap.
  const offsetIn = (slug: string) => {
    const room = station[slug].room
    const peers = KIROS.filter((k) => station[k.slug].room === room && k.homeRoom !== room)
    return peers.findIndex((k) => k.slug === slug)
  }

  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="w-full max-w-4xl" role="img" aria-label="Cross-section of a broadcast station with three floors">
      <rect x="10" y="10" width={W - 20} height={height - 20} rx="14" fill="#f5f3ff" stroke="#6d28d9" strokeWidth="4" />
      <text x={W / 2} y="26" textAnchor="middle" fontSize="14" fontWeight="700" fill="#4c1d95">KIRO BROADCAST STATION</text>
      {ROOMS.map((r) => {
        const y = TOP + r.floor * FLOOR_H
        return (
          <g key={r.id}>
            <rect x="24" y={y} width={W - 48} height={FLOOR_H - 8} rx="8" fill={r.color} stroke="#00000030" />
            <text x="40" y={y + 24} fontSize="16" fontWeight="700" fill="#374151">{r.name}</text>
            <text x="40" y={y + 42} fontSize="12" fill="#6b7280">Layer: {r.layer}</text>
          </g>
        )
      })}
      {KIROS.map((k) => {
        const rt = station[k.slug]
        const room = roomById(rt.room)
        const away = rt.room !== k.homeRoom
        const x = away ? 330 + offsetIn(k.slug) * 110 : k.homeX
        const y = TOP + room.floor * FLOOR_H + 200
        const bubble = bubbles[k.slug]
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
              <foreignObject x="-100" y="-155" width="200" height="55">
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
