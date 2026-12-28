import { BUILDINGS, KIROS, ROOMS, roomById, type BuildingId, type RoomId } from '../catalog'
import type { StationState } from '../state/kiroMachine'
import { DELIVER_MS, REPORT_MS } from '../useCmPipeline'
import { KiroCharacter } from './KiroCharacter'

const W = 900
const ROOM_H = 182
/** Height of the sky above the buildings, where the Engineer Kiro lives. */
const SKY_H = 120

/** Layout of each building and room, in SVG units. */
const BUILDING_RECT: Record<Exclude<BuildingId, 'sky'>, { x: number; y: number; w: number; h: number }> = {
  agency: { x: 10, y: 10, w: 290, h: 216 },
  home: { x: 310, y: 10, w: 580, h: 216 },
  station: { x: 10, y: 262, w: 880, h: 596 },
}
const ROOM_RECT: Record<RoomId, { x: number; y: number; w: number }> = {
  agency: { x: 24, y: 34, w: 262 },
  home1: { x: 324, y: 34, w: 180 },
  home2: { x: 511, y: 34, w: 180 },
  home3: { x: 698, y: 34, w: 180 },
  programming: { x: 24, y: 286, w: 852 },
  gateway: { x: 24, y: 476, w: 852 },
  infra: { x: 24, y: 666, w: 852 },
  cloud: { x: 24, y: -SKY_H, w: 852 },
}
const HEIGHT = 870 + 120
const CLOUD_FEET = -22

function Tape({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="28" height="18" rx="3" fill="#f59e0b" stroke="#92400e" />
      <circle cx="9" cy="9" r="3.5" fill="#fff" />
      <circle cx="19" cy="9" r="3.5" fill="#fff" />
    </g>
  )
}

interface Props {
  station: StationState
  selected: string | null
  tv: 'show' | 'cm'
  tape: 'hidden' | 'desk' | 'transit'
  shelf: number
  report: boolean
  bubbles: Record<string, string>
  onSelect: (slug: string) => void
}

export function Station({ station, selected, tv, tape, shelf, report, bubbles, onSelect }: Props) {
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
      aria-label="Three buildings: an ad agency, a broadcast station with three floors, and the viewers' homes, with the Engineer Kiro in the cloud above"
    >
      {/* Sky: the Engineer Kiro builds the world from up here */}
      <rect x="10" y="4" width={W - 20} height={SKY_H - 14} rx="14" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="2" strokeDasharray="6 5" />
      <text x="26" y="24" fontSize="12" fontWeight="700" fill="#0369a1">THE CLOUD · outside every building</text>
      <g aria-hidden="true" fill="#fff" stroke="#bae6fd" strokeWidth="2">
        <ellipse cx="450" cy="100" rx="96" ry="16" />
        <ellipse cx="400" cy="92" rx="40" ry="18" />
        <ellipse cx="505" cy="92" rx="46" ry="18" />
        <ellipse cx="120" cy="70" rx="60" ry="14" />
        <ellipse cx="780" cy="60" rx="70" ry="14" />
      </g>
      <g transform={`translate(0 ${SKY_H})`}>
      {BUILDINGS.map((b) => {
        if (b.id === 'sky') return null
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
        <text x="95" y="248">CM material ↓</text>
        <text x="215" y="248">↑ Airing report</text>
        <text x="600" y="248">↑ Broadcast signal</text>
      </g>

      {ROOMS.filter((r) => r.building !== 'sky').map((r) => {
        const rr = ROOM_RECT[r.id]
        return (
          <g key={r.id}>
            <rect x={rr.x} y={rr.y} width={rr.w} height={ROOM_H} rx="8" fill={r.color} stroke="#00000030" />
            <text x={rr.x + 16} y={rr.y + 24} fontSize="16" fontWeight="700" fill="#374151">
              {r.name}
              {r.building === 'agency' && (
                <tspan fontSize="12" fontWeight="400" fill="#6b7280">{`  ·  Layer: ${r.layer}`}</tspan>
              )}
            </text>
            {r.building === 'station' && (
              <text x={rr.x + 16} y={rr.y + 42} fontSize="12" fill="#6b7280">Layer: {r.layer}</text>
            )}
          </g>
        )
      })}

      {/* One TV in each viewer's home */}
      {ROOMS.filter((r) => r.building === 'home').map((r) => {
        const rr = ROOM_RECT[r.id]
        return (
          <g key={`tv-${r.id}`} aria-hidden="true">
            <rect x={rr.x + 128} y="139" width="44" height="34" rx="5" fill="#374151" />
            <rect x={rr.x + 132} y="143" width="36" height="26" rx="2" fill={tv === 'cm' ? '#fde68a' : '#bfdbfe'} />
            <text x={rr.x + 150} y="160" textAnchor="middle" fontSize="7" fontWeight="700" fill="#1e3a8a">{tv === 'cm' ? 'CM' : 'SHOW'}</text>
          </g>
        )
      })}

      {/* CM tapes waiting on the station's shelf */}
      <g aria-hidden="true">
        <text x="40" y="378" fontSize="11" fill="#6b7280">CM shelf</text>
        {Array.from({ length: Math.min(shelf, 5) }, (_, i) => (
          <Tape key={i} x={40 + i * 34} y={384} />
        ))}
      </g>
      {/* The CM tape travelling from the agency to the station */}
      <g
        aria-hidden="true"
        style={{
          transform:
            tape === 'transit' ? `translate(${40 + shelf * 34}px, 384px)` : 'translate(215px, 178px)',
          transition: tape === 'transit' ? `transform ${DELIVER_MS}ms ease-in-out` : 'none',
          opacity: tape === 'hidden' ? 0 : 1,
        }}
      >
        <Tape x={0} y={0} />
      </g>

      {/* The airing report travelling from the station back to the agency */}
      <g
        aria-hidden="true"
        style={{
          transform: report ? 'translate(250px, 150px)' : 'translate(120px, 340px)',
          transition: report ? `transform ${REPORT_MS}ms ease-in-out` : 'none',
          opacity: report ? 1 : 0,
        }}
      >
        <rect width="26" height="18" rx="2" fill="#fff" stroke="#6d28d9" strokeWidth="2" />
        <path d="M0 0 L13 10 L26 0" fill="none" stroke="#6d28d9" strokeWidth="2" />
      </g>

      {KIROS.map((k) => {
        const rt = station[k.slug]
        const away = rt.room !== k.homeRoom
        const rr = ROOM_RECT[rt.room]
        const x = away ? 330 + offsetIn(k.slug) * 110 : k.homeX
        const inSky = rt.room === 'cloud'
        const y = inSky ? CLOUD_FEET : rr.y + 170
        const bubble = bubbles[k.slug]
        const bw = roomById(k.homeRoom).building === 'home' ? 170 : 200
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
              <foreignObject x={inSky ? 48 : -bw / 2} y={inSky ? -95 : -140} width={bw} height="55">
                <div className="bubble-wrap">
                  <div className="bubble" role="status">{bubble}</div>
                </div>
              </foreignObject>
            )}
          </g>
        )
      })}
      </g>
    </svg>
  )
}
