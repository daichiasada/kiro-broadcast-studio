import type { KeyboardEvent, ReactNode } from 'react'
import type { Tile } from '../../awsServices'
import { signText } from '../../town/status'
import { PALETTE } from '../../town/palette'
import type { TownBuildingId } from '../../town/layout'
import type { TvState } from '../../components/TownBuildings'
import { CITY, KIRO } from '../kiro'
import { Block, HALO, at, faces, frontPlate, frontText, pts, silhouette, sidePlate } from './draw'
import { ENTITIES, FLOORS, FLOOR_FACE_GY, FLOOR_H, HOME_TV, ORIGIN, RACK_HEIGHT, TILE_SLOTS, VOLUMES, iso, type Pt } from './grid'

/** The words the TV shows, as in variant A. */
export const TV_TEXT: Record<TvState, string> = { show: 'SHOW', cm: 'CM', standby: 'STANDBY', news: 'NEWS' }
/** Station name, as in variant A. */
export const STATION_NAME = 'Kiro World Station'
const BUILDING_LABEL: Record<TownBuildingId, string> = { agency: 'Ad Agency', production: 'Production Company', station: 'Broadcast Station' }
const vol = (id: string) => VOLUMES.find((v) => v.id === id)!
const press = (f: () => void) => (e: KeyboardEvent) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f() }
}

export interface Pick { selected: string | null; onSelect: (slug: string) => void }

/** One clickable building: a real button with A's label and data attribute. The ring shows selection and keyboard focus. */
function Hit({ id, open, ring, selected, onSelect, children }: Pick & { id: TownBuildingId; open: boolean; ring: Pt[]; children: ReactNode }) {
  const pick = () => onSelect(`bld:${id}`)
  const on = selected === `bld:${id}`
  return (
    <g data-building={id} role="button" tabIndex={0} aria-label={`${BUILDING_LABEL[id]}, open the inside view`} aria-expanded={open} className="city-hit" onClick={pick} onKeyDown={press(pick)}>
      {children}
      <polygon className="city-ring" points={pts(ring)} fill="none" stroke={on ? KIRO.focus : 'none'} strokeWidth={4} strokeLinejoin="round" />
    </g>
  )
}

function Door({ id }: { id: 'agency' | 'production' | 'station' }) {
  const [gx, gy] = ENTITIES[id].doorTile!
  const onFront = id === 'station'
  const poly = onFront ? frontPlate(gx - 0.2, gx + 0.2, gy, 0, 24) : sidePlate(gx, gy - 0.3, gy + 0.3, 0, 20)
  return <polygon points={pts(poly)} fill={KIRO.page} stroke={CITY.zone.broadcast.edge} strokeWidth={1.5} />
}

function Billboard({ text, gx, gy, z }: { text: string; gx: number; gy: number; z: number }) {
  return <text transform={frontText(iso(gx, gy, z))} fontSize={14} fontWeight={700} fill={KIRO.text} {...HALO} strokeWidth={3}>{text}</text>
}

/** Ad agency or production company: a block with its name on the front and a door on the side. */
export function Company({ id, open, selected, onSelect }: Pick & { id: 'agency' | 'production'; open: boolean }) {
  const e = ENTITIES[id]
  const f = e.footprint
  return (
    <Hit id={id} open={open} selected={selected} onSelect={onSelect} ring={silhouette(f, e.height)}>
      <Block v={vol(id)} />
      <Billboard text={id === 'agency' ? 'Ad agency' : 'Production co.'} gx={f.gx + 0.2} gy={f.gy + f.gh} z={e.height - 18} />
      <Door id={id} />
    </Hit>
  )
}

function Tape({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(0.55)`}>
      <rect x={-14} y={-9} width={28} height={18} rx={3} fill={PALETTE.tape} stroke={PALETTE.tapeEdge} />
      <circle cx={-5} cy={0} r={3.5} fill={KIRO.page} />
      <circle cx={5} cy={0} r={3.5} fill={KIRO.page} />
    </g>
  )
}
function Reel({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(0.55)`}>
      <circle r={12} fill={PALETTE.reel} stroke={PALETTE.reelEdge} strokeWidth={2} />
      <circle r={3} fill={KIRO.page} />
    </g>
  )
}

/**
 * The station: a three-floor hall (programming, gateway, infrastructure) with the radio tower behind it. The shelves of
 * waiting CM tapes and program reels sit on the roof. Kiros are drawn by the caller, inside the floor bands.
 */
export function Station({ open, shelf, programShelf, selected, onSelect }: Pick & { open: boolean; shelf: number; programShelf: number }) {
  const e = ENTITIES.station
  const t = CITY.zone.broadcast
  const f = faces(e.footprint, 0, e.height)
  const { gx, gy } = e.footprint
  const top = e.height
  return (
    <Hit id="station" open={open} selected={selected} onSelect={onSelect} ring={silhouette(e.footprint, e.height)}>
      <Block v={vol('tower-base')} />
      <Block v={vol('tower-top')} />
      <g data-block="station" stroke={CITY.slabSide} strokeWidth={1} strokeLinejoin="round">
        <polygon points={pts(f.left)} fill={t.left} />
        <polygon points={pts(f.right)} fill={t.right} />
        {FLOORS.map((fl) => (
          <g key={fl.room} data-floor={fl.room}>
            <polygon points={pts(frontPlate(gx + 0.08, gx + 3.92, FLOOR_FACE_GY, fl.z + 2, fl.z + FLOOR_H - 2))} fill={t.ground} stroke={t.edge} strokeWidth={1.5} />
            <text transform={frontText(iso(gx + 0.2, FLOOR_FACE_GY, fl.z + FLOOR_H - 12))} fontSize={14} fontWeight={700} fill={KIRO.text} stroke="none">{fl.label}</text>
          </g>
        ))}
        <polygon points={pts(f.top)} fill={t.top} />
      </g>
      <Door id="station" />
      <g data-shelf="cm" aria-hidden="true">
        {Array.from({ length: shelf }, (_, i) => { const p = iso(gx + 0.5 + i * 0.7, gy + 0.3, top); return <Tape key={i} x={p.x} y={p.y - 4} /> })}
      </g>
      <g data-shelf="program" aria-hidden="true">
        {Array.from({ length: programShelf }, (_, i) => { const p = iso(gx + 0.5 + i * 0.6, gy + 0.7, top); return <Reel key={i} x={p.x} y={p.y - 4} /> })}
      </g>
      <text data-station-sign x={iso(gx + 3.4, gy + 0.3, top + 14).x} y={iso(gx + 3.4, gy + 0.3, top + 14).y} fontSize={14} fontWeight={700} fill={KIRO.text} {...HALO}>{STATION_NAME}</text>
    </Hit>
  )
}

/** A house with its TV on the right wall. The screen glow and the state word follow `tv`. */
export function Home({ id, tv }: { id: 'home1' | 'home2' | 'home3'; tv: TvState }) {
  const e = ENTITIES[id]
  const p = at(Math.round(e.footprint.gx - 0.3), Math.round(e.footprint.gy - 0.3))
  const gx = e.footprint.gx + e.footprint.gw
  const gy = e.footprint.gy + e.footprint.gh / 2
  const label = HOME_TV[id]
  return (
    <g data-house={id} aria-hidden="true">
      <use data-block={id} href="#city-home" x={ORIGIN.x + p.x} y={ORIGIN.y + p.y} />
      <g data-tv={id} data-tv-state={tv}>
        <polygon points={pts(sidePlate(gx, gy - 0.5, gy + 0.5, 10, 36))} fill={KIRO.page} stroke={KIRO.tint} strokeWidth={1.5} />
        <polygon points={pts(sidePlate(gx, gy - 0.4, gy + 0.4, 13, 33))} fill={PALETTE.tvGlow[tv]} />
        <text x={label.x - 16} y={label.y - 66} textAnchor="middle" fontSize={14} fontWeight={700} fill={KIRO.text} {...HALO}>{`TV ${TV_TEXT[tv]}`}</text>
      </g>
    </g>
  )
}

const GLYPH: Record<Tile['state'], string> = { on: '\u2713', warn: '\u25B2', off: '\u25CB', alert: '!' }
const STATE_WORD: Record<Tile['state'], string> = { on: 'OK', warn: 'WARN', off: 'OFF', alert: 'ALERT' }
const shortName = (n: string) => n.replace(/^(AWS|Amazon|Better|Software) /, '').replace(/ \d+$/, '')

/** One service tile as a rack of the data center: status lamp on the front, a badge with a symbol, the short name. */
export function Rack({ index, tile, selected, onSelect }: Pick & { index: number; tile: Tile | undefined }) {
  const slot = TILE_SLOTS[index]
  const fp = slot.footprint
  const p = at(Math.floor(fp.gx), Math.floor(fp.gy))
  const use = <use data-block={`rack-${index + 1}`} href="#city-rack" x={ORIGIN.x + p.x} y={ORIGIN.y + p.y} />
  if (!tile) return use
  const color = PALETTE.tile[tile.state]
  const pick = () => onSelect(`svc:${tile.id}`)
  const on = selected === `svc:${tile.id}`
  const lamp = iso(fp.gx + 0.4, fp.gy + fp.gh, 10)
  return (
    <g data-tile={tile.id} data-state={tile.state} role="button" tabIndex={0} aria-label={`${tile.name}: ${tile.sub}`} className="svc-tile city-hit" onClick={pick} onKeyDown={press(pick)}>
      {use}
      <polygon className="city-ring" points={pts(silhouette(fp, RACK_HEIGHT))} fill="none" stroke={on ? KIRO.focus : 'none'} strokeWidth={4} strokeLinejoin="round" />
      <circle cx={lamp.x} cy={lamp.y} r={5} fill={color} stroke={KIRO.page} strokeWidth={1.5} className={tile.state === 'alert' ? 'beacon-alert' : undefined} />
      <circle cx={slot.anchor.x} cy={slot.anchor.y - 12} r={9} fill={color} stroke={KIRO.text} strokeWidth={1.5} />
      <text x={slot.anchor.x} y={slot.anchor.y - 7.5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fff">{GLYPH[tile.state]}</text>
      <title>{`${tile.name}: ${STATE_WORD[tile.state]}`}</title>
    </g>
  )
}

/** The On air sign above the station. A button like A's sign, with the same label and handler. */
export function OnAirPlate({ line, onWatch, x, y }: { line: string; onWatch: () => void; x: number; y: number }) {
  const w = 250
  return (
    <g data-onair-sign role="button" tabIndex={0} aria-label={`${line}. Watch the broadcast`} className="city-hit city-sign" onClick={onWatch} onKeyDown={press(onWatch)}>
      <rect className="city-ring" x={x} y={y} width={w} height={34} rx={8} fill={KIRO.accentDeepest} stroke={KIRO.accentHi} strokeWidth={2} />
      <text x={x + 12} y={y + 22} fontSize={14} fontWeight={700} fill={KIRO.text}>{signText(line)}</text>
      <text x={x + w - 12} y={y + 22} textAnchor="end" fontSize={14} fontWeight={700} fill={KIRO.tint}>{'\u25B6 Watch'}</text>
    </g>
  )
}

/** The short names of the racks, drawn above everything so no tower or cooling stack hides them. */
export function RackNames({ tiles }: { tiles: Tile[] }) {
  return (
    <g data-rack-names aria-hidden="true">
      {tiles.slice(0, TILE_SLOTS.length).map((t, i) => (
        <text key={t.id} x={TILE_SLOTS[i].anchor.x + 10} y={TILE_SLOTS[i].anchor.y - 26} fontSize={14} fontWeight={700} fill={KIRO.text} {...HALO}>{shortName(t.name)}</text>
      ))}
    </g>
  )
}
