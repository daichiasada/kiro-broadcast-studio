import { KIROS, roomById, type RoomId } from '../catalog'
import type { StationState } from '../state/kiroMachine'
import { DELIVER_MS, REPORT_MS } from '../useCmPipeline'
import { DELIVER_PROGRAM_MS, REPORT_PROGRAM_MS } from '../useProduction'
import type { Tile } from '../awsServices'
import { KiroCharacter } from './KiroCharacter'
import { bubbleFor, type AmbientBubble } from '../ambient'
import type { HabitPlay } from '../useAlive'
import { CM_SHELF, CUTAWAY_VIEW, DELIVERY, DOORS, FEET, KIRO_SPOT, SKY_BUBBLE, MIN_TOWN_PX, PROGRAM_SHELF, VIEW, VISIT_SPOT, roomBox, shelfSlot, type FloorId, type Point, type Shelf, type TownBuildingId } from '../town/layout'
import { PALETTE } from '../town/palette'
import { C, P, R } from './townShapes'
import { TownRoofDetails, TownSkyDetails } from './TownRoofs'
import { signalOf } from '../town/signal'
import { ServiceTiles, SkyBackdrop } from './TownSky'
import { RadioTower } from './RadioTower'
import { TownScenery } from './TownScenery'
import { OnAirSign, TownBuilding, TownGround, TownHouses, type TvState } from './TownBuildings'
import type { Block } from '../useChannel'
import { TownInteriors } from './TownInteriors'
import { TownFacades } from './TownFacades'
import { TownTexture } from './TownTexture'
import { TownShops } from './TownShops'
import { TownStreet } from './TownStreet'
import { TownGroundDetails } from './TownGroundDetails'
import { TownTileProps } from './TownTileProps'
import { TownPark } from './TownPark'
import { TownParkExtra, TownParkGround } from './TownParkExtra'
import { TownFlags } from './TownFlags'
import { TownPosters } from './TownPosters'
import { TownPlants } from './TownPlants'
import { TownGarden } from './TownGarden'
import { TownHomeExterior } from './TownHomeExterior'
import { TownSignDetail } from './TownSignDetail'
import { TownLines } from './TownLines'
import { TownSkyExtras } from './TownSkyExtras'
import { TownRooftop } from './TownRooftop'
import { TownRoadTexture } from './TownRoadTexture'
import { TownStreetside } from './TownStreetside'
import { TownFloors } from './TownFloors'
import { TownRoomDetail } from './TownRoomDetail'
import { TownLobby } from './TownLobby'
import { TownStation } from './TownStation'
import { SLOT_RADIUS, STROKE, RADIUS } from '../town/style'

export { STATION_SIGN } from './TownBuildings'

/** Kiros are drawn at this scale in the town; the figure is about 90 units tall. */
/** The camera zoom takes 350 ms (R16.11: 400 ms or less). */
const CAMERA_MS = 350
const KIRO_SCALE = 0.6
/** A shelving unit behind the items of one shelf: a frame, one slot per item and a bottom board. Decoration only. */
function Rack({ shelf }: { shelf: Shelf }) {
  const { x, y, w, h } = shelf.rack
  const sw = shelf.step - 4
  return (
    <g aria-hidden="true">
      {R(x + 1, y + 1, w - 2, h - 2, PALETTE.rackFill, RADIUS, PALETTE.rackEdge, STROKE)}
      {Array.from({ length: shelf.count }, (_, i) => R(shelf.x0 + i * shelf.step - sw / 2, y + 4, sw, h - 9, PALETTE.interior.rack, SLOT_RADIUS, undefined, undefined, i))}
      {R(x + 1, y + h - 5, w - 2, 4, PALETTE.rackEdge)}
    </g>
  )
}

function Tape() {
  return (
    <g transform="translate(-14 -9)">
      {R(undefined, undefined, 28, 18, PALETTE.tape, 3, PALETTE.tapeEdge)}
      {C(9, 9, 3.5, PALETTE.cardFill)}
      {C(19, 9, 3.5, PALETTE.cardFill)}
    </g>
  )
}

/** A film reel: a program delivered by the production company. */
function Reel() {
  return (
    <g transform="translate(-12 -12)">
      {C(12, 12, 12, PALETTE.reel, PALETTE.reelEdge, 2)}
      {C(12, 12, 3, PALETTE.cardFill)}
      {[0, 72, 144, 216, 288].map((a) => C(12 + 7 * Math.cos((a * Math.PI) / 180), 12 + 7 * Math.sin((a * Math.PI) / 180), 1.8, PALETTE.cardFill, undefined, undefined, a))}
    </g>
  )
}

function Envelope({ color }: { color: string }) {
  return (
    <g transform="translate(-13 -9)">
      {R(undefined, undefined, 26, 18, PALETTE.cardFill, 2, color, 2)}
      {P('M0 0 L13 10 L26 0', 'none', color, 2)}
    </g>
  )
}

const pathOf = (pts: Point[]) => `path('${pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ')}')`

/**
 * A traveller that follows a street path with one CSS transition of `offset-distance` (R16.9, R16.30).
 * `at` 0 is the start of the path and 1 the end. Reduced motion removes the transition in index.css.
 */
function Traveller({ pts, at, ms, visible, children }: { pts: Point[]; at: 0 | 1; ms: number; visible: boolean; children: React.ReactNode }) {
  return (
    <g
      aria-hidden="true"
      className="town-travel"
      style={{
        offsetPath: pathOf(pts),
        offsetDistance: at === 1 ? '100%' : '0%',
        offsetRotate: '0deg',
        transition: at === 1 ? `offset-distance ${ms}ms ease-in-out` : 'none',
        opacity: visible ? 1 : 0,
      }}
    >
      {children}
    </g>
  )
}

interface Props {
  station: StationState
  selected: string | null
  tv: TvState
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
  /** The block on air; it sets the tower signal. */
  block?: Block | null
  /** The building whose cutaway is open, or null for the whole town (R16.10). */
  openBuilding?: TownBuildingId | null
  /** The "On air: ..." status line shown on the sign above the station, and the action of its button (R16.17). */
  onAirLine?: string
  onWatch?: () => void
  onSelect: (slug: string) => void
}

const isFloor = (room: RoomId): room is FloorId => room === 'programming' || room === 'gateway' || room === 'infra'

export function Town({ station, selected, tv, tiles, emergency, tape, shelf, report, reel, programShelf, programReport, bubbles, blinking, habit, ambient, block, openBuilding = null, onAirLine = 'On air: Stand by', onWatch = () => {}, onSelect }: Props) {
  // Kiros visiting another room are spread over the windows of that floor so they do not overlap.
  const visitIndex = (slug: string) => {
    const room = station[slug].room
    const peers = KIROS.filter((k) => station[k.slug].room === room && k.homeRoom !== room)
    return Math.max(0, peers.findIndex((k) => k.slug === slug))
  }
  const spotOf = (slug: string, room: RoomId, away: boolean): Point => {
    if (!away) return KIRO_SPOT[slug]
    const i = visitIndex(slug)
    if (isFloor(room)) {
      const spots = VISIT_SPOT[room]
      return spots[i % spots.length]
    }
    const b = roomBox(room)
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 }
  }

  const agencyPath = [...DELIVERY.agency, { x: DOORS.station.x, y: CM_SHELF.y }, shelfSlot(CM_SHELF, Math.min(shelf, CM_SHELF.count))]
  const programPath = [...DELIVERY.production, { x: DOORS.station.x, y: PROGRAM_SHELF.y }, shelfSlot(PROGRAM_SHELF, Math.min(programShelf, PROGRAM_SHELF.count))]
  const reversed = (pts: Point[]) => [...pts].reverse()

  // One camera for the whole map: a cutaway only changes this transform, so no element is created or copied (R16.12).
  const cam = openBuilding ? CUTAWAY_VIEW[openBuilding] : VIEW
  const k = VIEW.w / cam.w
  const camera = `translate(${-cam.x * k}px, ${-cam.y * k}px) scale(${k})`

  return (
    <svg
      data-town
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
      className="mx-auto w-full lg:max-h-[calc(100vh-170px)]"
      style={{ minWidth: MIN_TOWN_PX }}
      role="img"
      aria-label="Kiro Town: an ad agency, a production company, the Kiro World Station with three floors and a radio tower, three viewer houses, and the Engineer Kiro in the cloud above"
    >
      <g data-camera data-view={openBuilding ?? 'town'} style={{ transform: camera, transformOrigin: '0 0', transition: `transform ${CAMERA_MS}ms ease-in-out` }}>
      <SkyBackdrop />
      <TownGround />
      <TownRoadTexture />
      <TownParkGround />
      <TownScenery />
      <RadioTower signal={signalOf(block)} />
      <TownTileProps />
      <ServiceTiles tiles={tiles} selected={selected} onSelect={onSelect} />
      <TownSkyDetails />
      <TownSkyExtras />
      {/* Before the buildings in the tab order, so tabbing from the station still reaches its Kiros (R16.11) */}
      <OnAirSign line={onAirLine} onWatch={onWatch} />
      <TownBuilding id="agency" open={openBuilding === 'agency'} selected={selected} onSelect={onSelect} />
      <TownBuilding id="production" open={openBuilding === 'production'} selected={selected} onSelect={onSelect} />
      <TownBuilding id="station" open={openBuilding === 'station'} selected={selected} onSelect={onSelect} />
      <TownHouses tv={tv} />
      <TownInteriors />
      <TownStation />

      {/* CM tapes and program reels waiting on the station's shelves */}
      <g aria-hidden="true">
        <Rack shelf={CM_SHELF} />
        <Rack shelf={PROGRAM_SHELF} />
        {Array.from({ length: Math.min(shelf, CM_SHELF.count) }, (_, i) => {
          const p = shelfSlot(CM_SHELF, i)
          return <g key={i} transform={`translate(${p.x} ${p.y})`}><Tape /></g>
        })}
        {Array.from({ length: Math.min(programShelf, PROGRAM_SHELF.count) }, (_, i) => {
          const p = shelfSlot(PROGRAM_SHELF, i)
          return <g key={i} transform={`translate(${p.x} ${p.y})`}><Reel /></g>
        })}
      </g>

      {/* Roof details are drawn after the houses so the chimneys sit on the roofs */}
      <TownRoofDetails />
      <TownRooftop />

      {/* The CM tape and the program reel travel from their door along the street to the station */}
      <Traveller pts={agencyPath} at={tape === 'transit' ? 1 : 0} ms={DELIVER_MS} visible={tape !== 'hidden'}><Tape /></Traveller>
      <Traveller pts={programPath} at={reel === 'transit' ? 1 : 0} ms={DELIVER_PROGRAM_MS} visible={reel !== 'hidden'}><Reel /></Traveller>

      {/* Reports travel back along the same streets */}
      <Traveller pts={reversed(DELIVERY.agency)} at={report ? 1 : 0} ms={REPORT_MS} visible={report}><Envelope color={PALETTE.reportAgency} /></Traveller>
      <Traveller pts={reversed(DELIVERY.production)} at={programReport ? 1 : 0} ms={REPORT_PROGRAM_MS} visible={programReport}><Envelope color={PALETTE.reportProduction} /></Traveller>

      {/* Awnings, doors and windows on the facades, under the Kiros */}
      <TownFacades openBuilding={openBuilding} />
      {/* Glass streaks, brick rows and roof shading on the buildings and houses, low opacity, under the Kiros */}
      <TownTexture openBuilding={openBuilding} />
      <TownShops openBuilding={openBuilding} />
      <TownStreet />
      <TownGroundDetails />
      <TownSignDetail openBuilding={openBuilding} />
      <TownPark />
      <TownParkExtra />
      <TownFlags />
      <TownPosters />
      <TownPlants />
      <TownGarden />
      <TownHomeExterior />
      <TownLines />
      <TownStreetside />
      <TownLobby />
      <TownFloors />
      <TownRoomDetail />

      {KIROS.map((k) => {
        const rt = station[k.slug]
        const away = rt.room !== k.homeRoom
        const spot = spotOf(k.slug, rt.room, away)
        const inSky = rt.room === 'cloud'
        const bubble = bubbleFor(k.slug, bubbles, ambient)
        const habitHere = habit?.slug === k.slug ? habit : null
        const bw = roomById(k.homeRoom).building === 'home' ? 230 : 260
        return (
          <g key={k.slug} className="kiro-pos" style={{ transform: `translate(${spot.x}px, ${spot.y + FEET}px)` }}>
            <g transform={`scale(${KIRO_SCALE})`}>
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
            {bubble && (
              <foreignObject x={inSky ? SKY_BUBBLE.dx : -bw / 2} y={inSky ? SKY_BUBBLE.dy : -160} width={bw} height={SKY_BUBBLE.h}>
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
        <rect x="4" y="4" width={VIEW.w - 8} height={VIEW.h - 8} rx="18" fill="none" stroke={PALETTE.emergency} strokeWidth="8" className="emergency-frame" pointerEvents="none" aria-hidden="true" />
      )}
    </svg>
  )
}
