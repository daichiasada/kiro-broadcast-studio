import { BUILDINGS, KIROS, ROOMS, roomById, type BuildingId, type RoomId } from '../catalog'
import type { StationState } from '../state/kiroMachine'
import { DELIVER_MS, REPORT_MS } from '../useCmPipeline'
import { DELIVER_PROGRAM_MS, REPORT_PROGRAM_MS } from '../useProduction'
import type { Tile, TileState } from '../awsServices'
import { KiroCharacter } from './KiroCharacter'
import { bubbleFor, type AmbientBubble } from '../ambient'
import type { HabitPlay } from '../useAlive'

const W = 900
const ROOM_H = 182
/** Height of the sky above the buildings, where the Engineer Kiro lives. */
const SKY_H = 176
const HEIGHT = 1306
/** The Engineer Kiro stands on the cloud, 98 units below the top of the sky. */
const CLOUD_FEET = 98 - SKY_H

/**
 * Layout, in SVG units (inside the group that is shifted down by the sky).
 * Top row: ad agency and production company. Middle: the station. Bottom: the viewers' homes.
 */
const BUILDING_RECT: Record<Exclude<BuildingId, 'sky'>, { x: number; y: number; w: number; h: number }> = {
  agency: { x: 10, y: 10, w: 435, h: 216 },
  production: { x: 455, y: 10, w: 435, h: 216 },
  station: { x: 10, y: 262, w: 880, h: 596 },
  home: { x: 10, y: 902, w: 880, h: 216 },
}
const ROOM_RECT: Record<RoomId, { x: number; y: number; w: number }> = {
  agency: { x: 24, y: 34, w: 407 },
  production: { x: 469, y: 34, w: 407 },
  programming: { x: 24, y: 286, w: 852 },
  gateway: { x: 24, y: 476, w: 852 },
  infra: { x: 24, y: 666, w: 852 },
  home1: { x: 24, y: 926, w: 279 },
  home2: { x: 310, y: 926, w: 279 },
  home3: { x: 596, y: 926, w: 279 },
  cloud: { x: 24, y: -SKY_H, w: 852 },
}

const TILE_COLOR: Record<TileState, string> = { on: '#16a34a', warn: '#d97706', off: '#6b7280', alert: '#dc2626' }

function Tape({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="28" height="18" rx="3" fill="#f59e0b" stroke="#92400e" />
      <circle cx="9" cy="9" r="3.5" fill="#fff" />
      <circle cx="19" cy="9" r="3.5" fill="#fff" />
    </g>
  )
}

/** A film reel: a program delivered by the production company. */
function Reel({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx="12" cy="12" r="12" fill="#6366f1" stroke="#312e81" strokeWidth="2" />
      <circle cx="12" cy="12" r="3" fill="#fff" />
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx={12 + 7 * Math.cos((a * Math.PI) / 180)} cy={12 + 7 * Math.sin((a * Math.PI) / 180)} r="1.8" fill="#fff" />
      ))}
    </g>
  )
}

function Envelope({ color }: { color: string }) {
  return (
    <>
      <rect width="26" height="18" rx="2" fill="#fff" stroke={color} strokeWidth="2" />
      <path d="M0 0 L13 10 L26 0" fill="none" stroke={color} strokeWidth="2" />
    </>
  )
}

interface Props {
  station: StationState
  selected: string | null
  tv: 'show' | 'cm' | 'standby' | 'news'
  tiles: Tile[]
  emergency: boolean
  tape: 'hidden' | 'desk' | 'transit'
  shelf: number
  report: boolean
  reel: 'hidden' | 'desk' | 'transit'
  programShelf: number
  programReport: boolean
  bubbles: Record<string, string>
  blinking: Record<string, boolean>
  habit: HabitPlay | null
  ambient: AmbientBubble | null
  onSelect: (slug: string) => void
}

export function Station({ station, selected, tv, tiles, emergency, tape, shelf, report, reel, programShelf, programReport, bubbles, blinking, habit, ambient, onSelect }: Props) {
  // Kiros visiting another room are spread out so they do not overlap.
  const offsetIn = (slug: string) => {
    const room = station[slug].room
    const peers = KIROS.filter((k) => station[k.slug].room === room && k.homeRoom !== room)
    return peers.findIndex((k) => k.slug === slug)
  }
  const tvFill = tv === 'cm' ? '#fde68a' : tv === 'standby' ? '#d1d5db' : tv === 'news' ? '#fca5a5' : '#bfdbfe'
  const tvText = tv === 'cm' ? 'CM' : tv === 'standby' ? 'STANDBY' : tv === 'news' ? 'NEWS' : 'SHOW'

  return (
    <svg
      viewBox={`0 0 ${W} ${HEIGHT}`}
      className="w-full max-w-4xl"
      role="img"
      aria-label="Four buildings: an ad agency, a production company, a broadcast station with three floors and the viewers' homes, with the Engineer Kiro in the cloud above"
    >
      {/* Sky: the Engineer Kiro builds the world from up here */}
      <rect x="10" y="4" width={W - 20} height={SKY_H - 14} rx="14" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="2" strokeDasharray="6 5" />
      <text x="26" y="24" fontSize="12" fontWeight="700" fill="#0369a1">THE CLOUD · the AWS services this world runs on (click a tile)</text>
      <g aria-hidden="true" fill="#fff" stroke="#bae6fd" strokeWidth="2">
        <ellipse cx="450" cy="100" rx="96" ry="16" />
        <ellipse cx="400" cy="92" rx="40" ry="18" />
        <ellipse cx="505" cy="92" rx="46" ry="18" />
        <ellipse cx="790" cy="60" rx="64" ry="14" />
        <ellipse cx="130" cy="70" rx="60" ry="14" />
      </g>
      {/* The AWS services this world really runs on. Click a tile to learn what it does here. */}
      {tiles.map((t, i) => {
        const x = 24 + i * 142
        const color = TILE_COLOR[t.state]
        const isSel = selected === `svc:${t.id}`
        return (
          <g
            key={t.id}
            role="button"
            tabIndex={0}
            aria-label={`${t.name}: ${t.sub}`}
            className="svc-tile"
            onClick={() => onSelect(`svc:${t.id}`)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onSelect(`svc:${t.id}`)
              }
            }}
          >
            <rect x={x} y="118" width="134" height="40" rx="8" fill="#fff" stroke={isSel ? '#4c1d95' : color} strokeWidth={isSel ? 4 : 3} />
            <circle cx={x + 14} cy="138" r="6" fill={color} className={t.state === 'alert' ? 'beacon-alert' : undefined} />
            <text x={x + 26} y="134" fontSize="11" fontWeight="700" fill="#0f172a">{t.name}</text>
            <text x={x + 26} y="149" fontSize="10" fill="#374151">{t.sub}</text>
          </g>
        )
      })}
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

        {/* What travels between the buildings */}
        <g fontSize="12" fill="#6d28d9" fontWeight="600" textAnchor="middle">
          <text x="110" y="248">CM material ↓</text>
          <text x="330" y="248">↑ Airing report</text>
          <text x="560" y="248">Program reel ↓</text>
          <text x="790" y="248">↑ Program report</text>
          <text x="450" y="892">Broadcast signal ↓</text>
        </g>

        {ROOMS.filter((r) => r.building !== 'sky').map((r) => {
          const rr = ROOM_RECT[r.id]
          return (
            <g key={r.id}>
              <rect x={rr.x} y={rr.y} width={rr.w} height={ROOM_H} rx="8" fill={r.color} stroke="#00000030" />
              <text x={rr.x + 16} y={rr.y + 24} fontSize="16" fontWeight="700" fill="#374151">
                {r.name}
                {(r.building === 'agency' || r.building === 'production') && (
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
              <rect x={rr.x + 190} y={rr.y + 96} width="72" height="56" rx="6" fill="#374151" />
              <rect x={rr.x + 196} y={rr.y + 102} width="60" height="44" rx="3" fill={tvFill} />
              <text x={rr.x + 226} y={rr.y + 128} textAnchor="middle" fontSize="9" fontWeight="700" fill="#1e3a8a">{tvText}</text>
            </g>
          )
        })}

        {/* CM tapes and program reels waiting on the station's shelves */}
        <g aria-hidden="true">
          <text x="40" y="378" fontSize="11" fill="#6b7280">CM shelf</text>
          {Array.from({ length: Math.min(shelf, 5) }, (_, i) => (
            <Tape key={i} x={40 + i * 34} y={384} />
          ))}
          <text x="600" y="378" fontSize="11" fill="#6b7280">Program shelf</text>
          {Array.from({ length: Math.min(programShelf, 6) }, (_, i) => (
            <Reel key={i} x={600 + i * 30} y={384} />
          ))}
        </g>

        {/* The CM tape travelling from the agency to the station */}
        <g
          aria-hidden="true"
          style={{
            transform: tape === 'transit' ? `translate(${40 + shelf * 34}px, 384px)` : 'translate(290px, 178px)',
            transition: tape === 'transit' ? `transform ${DELIVER_MS}ms ease-in-out` : 'none',
            opacity: tape === 'hidden' ? 0 : 1,
          }}
        >
          <Tape x={0} y={0} />
        </g>
        {/* The program reel travelling from the production company to the station */}
        <g
          aria-hidden="true"
          style={{
            transform: reel === 'transit' ? `translate(${600 + programShelf * 30}px, 384px)` : 'translate(780px, 168px)',
            transition: reel === 'transit' ? `transform ${DELIVER_PROGRAM_MS}ms ease-in-out` : 'none',
            opacity: reel === 'hidden' ? 0 : 1,
          }}
        >
          <Reel x={0} y={0} />
        </g>

        {/* Reports travelling from the station back to the agency and to the production company */}
        <g
          aria-hidden="true"
          style={{
            transform: report ? 'translate(330px, 150px)' : 'translate(150px, 340px)',
            transition: report ? `transform ${REPORT_MS}ms ease-in-out` : 'none',
            opacity: report ? 1 : 0,
          }}
        >
          <Envelope color="#6d28d9" />
        </g>
        <g
          aria-hidden="true"
          style={{
            transform: programReport ? 'translate(790px, 150px)' : 'translate(640px, 340px)',
            transition: programReport ? `transform ${REPORT_PROGRAM_MS}ms ease-in-out` : 'none',
            opacity: programReport ? 1 : 0,
          }}
        >
          <Envelope color="#be185d" />
        </g>

        {KIROS.map((k) => {
          const rt = station[k.slug]
          const away = rt.room !== k.homeRoom
          const rr = ROOM_RECT[rt.room]
          const x = away ? 330 + offsetIn(k.slug) * 110 : k.homeX
          const inSky = rt.room === 'cloud'
          const y = inSky ? CLOUD_FEET : rr.y + 170
          const bubble = bubbleFor(k.slug, bubbles, ambient)
          const habitHere = habit?.slug === k.slug ? habit : null
          const bw = roomById(k.homeRoom).building === 'home' ? 190 : 200
          return (
            <g key={k.slug} className="kiro-pos" style={{ transform: `translate(${x}px, ${y}px)` }}>
              <KiroCharacter
                name={k.name}
                slug={k.slug}
                persona={k.persona}
                state={rt.state}
                blinking={!!blinking[k.slug]}
                habit={habitHere?.id}
                habitT={habitHere?.t}
                selected={selected === k.slug}
                onClick={() => onSelect(k.slug)}
              />
              <text x="0" y="18" textAnchor="middle" fontSize="12" fill="#374151">{k.name}</text>
              {bubble && (
                <foreignObject x={inSky ? 48 : -bw / 2} y={inSky ? -95 : -140} width={bw} height="55">
                  <div className="bubble-wrap">
                    {bubble.ambient ? (
                      <div className="bubble" data-ambient="true" aria-live="off">{bubble.text}</div>
                    ) : (
                      <div className="bubble" role="status">{bubble.text}</div>
                    )}
                  </div>
                </foreignObject>
              )}
            </g>
          )
        })}
      </g>
      {emergency && (
        <rect x="4" y="4" width={W - 8} height={HEIGHT - 8} rx="18" fill="none" stroke="#dc2626" strokeWidth="8" className="emergency-frame" pointerEvents="none" aria-hidden="true" />
      )}
    </svg>
  )
}
