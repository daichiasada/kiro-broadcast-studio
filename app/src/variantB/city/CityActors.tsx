import type { ReactNode } from 'react'
import { KIROS } from '../../catalog'
import { bubbleFor, type AmbientBubble } from '../../ambient'
import { KiroCharacter } from '../../components/KiroCharacter'
import type { StationState } from '../../state/kiroMachine'
import type { HabitPlay } from '../../useAlive'
import { PALETTE } from '../../town/palette'
import { KIRO } from '../kiro'
import { CITY_KIRO_SCALE, DELIVERY, KIRO_H, standPoint, type Pt } from './grid'

export { CITY_KIRO_SCALE }
/** Radius of the invisible tap area of a Kiro, in map units: 56 wide, 44 CSS px or more at the smallest map width (checked in city.test.tsx). */
export const HIT_R = 28
const BUBBLE_W = 240
const BUBBLE_H = 90

/**
 * Where a Kiro stands: the slot of its room inside the opening of the room (grid.ts APERTURES). Residents come first,
 * visitors after them, so a Kiro that walks to another room takes the next free slot there (the same idea as A's visit
 * index). Slots beyond the width of the opening wrap around and shift a little, so every point stays inside ROOM_BOUNDS.
 */
export function kiroPoint(slug: string, station: StationState): Pt {
  const room = station[slug].room
  const here = KIROS.filter((k) => station[k.slug].room === room)
  const ordered = [...here.filter((k) => k.homeRoom === room), ...here.filter((k) => k.homeRoom !== room)]
  const n = Math.max(0, ordered.findIndex((k) => k.slug === slug))
  return standPoint(room, n)
}

interface KirosProps {
  station: StationState
  selected: string | null
  bubbles: Record<string, string>
  blinking: Record<string, boolean>
  habit: HabitPlay | null
  ambient: AmbientBubble | null
  onSelect: (slug: string) => void
}

/** Every Kiro of the catalog as A's KiroCharacter, unchanged, then the speech bubbles on top so no Kiro covers them. */
export function CityKiros({ station, selected, bubbles, blinking, habit, ambient, onSelect }: KirosProps) {
  return (
    <>
      {/* Invisible enlarged tap areas under the figures: 54 map units wide, 45 CSS px or more at the smallest map width. The figure itself stays the keyboard button. */}
      {KIROS.map((k) => {
        const p = kiroPoint(k.slug, station)
        return (
          <g key={k.slug} className="kiro-pos" style={{ transform: `translate(${p.x}px, ${p.y}px)` }} aria-hidden="true">
            <circle data-kiro-hit={k.slug} cx={0} cy={-(KIRO_H * CITY_KIRO_SCALE) / 2} r={HIT_R} fill="transparent" className="city-kiro-hit" onClick={() => onSelect(k.slug)} />
          </g>
        )
      })}
      {KIROS.map((k) => {
        const rt = station[k.slug]
        const p = kiroPoint(k.slug, station)
        const habitHere = habit?.slug === k.slug ? habit : null
        return (
          <g key={k.slug} className="kiro-pos" style={{ transform: `translate(${p.x}px, ${p.y}px)` }}>
            <g transform={`scale(${CITY_KIRO_SCALE})`}>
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
            </g>
          </g>
        )
      })}
      {KIROS.map((k) => {
        const bubble = bubbleFor(k.slug, bubbles, ambient)
        if (!bubble) return null
        const p = kiroPoint(k.slug, station)
        return (
          <g key={k.slug} className="kiro-pos" style={{ transform: `translate(${p.x}px, ${p.y}px)` }}>
            <foreignObject x={-BUBBLE_W / 2} y={-KIRO_H * CITY_KIRO_SCALE - BUBBLE_H - 4} width={BUBBLE_W} height={BUBBLE_H} style={{ pointerEvents: 'none' }}>
              <div className="bubble-wrap">
                {bubble.ambient ? <div className="bubble" data-ambient="true" aria-live="off">{bubble.text}</div> : <div className="bubble" role="status">{bubble.text}</div>}
              </div>
            </foreignObject>
          </g>
        )
      })}
    </>
  )
}

const pathOf = (pts: Pt[]) => `path('${pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')}')`

/** One CSS transition of `offset-distance` along a road path (no timers, R9.6). Reduced motion removes it in index.css. */
function Traveller({ id, pts, at, ms, visible, children }: { id: string; pts: Pt[]; at: 0 | 1; ms: number; visible: boolean; children: ReactNode }) {
  return (
    <g
      data-traveller={id}
      data-visible={visible}
      aria-hidden="true"
      className="town-travel"
      style={{ offsetPath: pathOf(pts), offsetDistance: at === 1 ? '100%' : '0%', offsetRotate: '0deg', transition: at === 1 ? `offset-distance ${ms}ms ease-in-out` : 'none', opacity: visible ? 1 : 0 }}
    >
      {children}
    </g>
  )
}

const Tape = () => (
  <g transform="translate(-14 -9)">
    <rect width={28} height={18} rx={3} fill={PALETTE.tape} stroke={PALETTE.tapeEdge} />
    <circle cx={9} cy={9} r={3.5} fill={KIRO.page} />
    <circle cx={19} cy={9} r={3.5} fill={KIRO.page} />
  </g>
)
const Reel = () => (
  <g transform="translate(-12 -12)">
    <circle cx={12} cy={12} r={12} fill={PALETTE.reel} stroke={PALETTE.reelEdge} strokeWidth={2} />
    <circle cx={12} cy={12} r={3} fill={KIRO.page} />
  </g>
)
const Envelope = ({ color }: { color: string }) => (
  <g transform="translate(-13 -9)">
    <rect width={26} height={18} rx={2} fill={PALETTE.cardFill} stroke={color} strokeWidth={2} />
    <path d="M0 0 L13 10 L26 0" fill="none" stroke={color} strokeWidth={2} />
  </g>
)

export interface TravelProps {
  tape: 'hidden' | 'desk' | 'transit'
  report: boolean
  reel: 'hidden' | 'desk' | 'transit'
  programReport: boolean
  ms: { tape: number; report: number; reel: number; programReport: number }
}

/** The CM tape and the program reel drive from their door to the station; reports drive back on the same roads. */
export function CityTravellers({ tape, report, reel, programReport, ms }: TravelProps) {
  const back = (a: Pt[]) => [...a].reverse()
  return (
    <>
      <Traveller id="tape" pts={DELIVERY.agency} at={tape === 'transit' ? 1 : 0} ms={ms.tape} visible={tape !== 'hidden'}><Tape /></Traveller>
      <Traveller id="reel" pts={DELIVERY.production} at={reel === 'transit' ? 1 : 0} ms={ms.reel} visible={reel !== 'hidden'}><Reel /></Traveller>
      <Traveller id="report-agency" pts={back(DELIVERY.agency)} at={report ? 1 : 0} ms={ms.report} visible={report}><Envelope color={PALETTE.reportAgency} /></Traveller>
      <Traveller id="report-production" pts={back(DELIVERY.production)} at={programReport ? 1 : 0} ms={ms.programReport} visible={programReport}><Envelope color={PALETTE.reportProduction} /></Traveller>
    </>
  )
}
