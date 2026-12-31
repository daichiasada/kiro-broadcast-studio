import type { KeyboardEvent, ReactNode } from 'react'
import type { Tile } from '../../awsServices'
import { signText } from '../../town/status'
import { PALETTE } from '../../town/palette'
import type { TownBuildingId } from '../../town/layout'
import type { TvState } from '../../components/TownBuildings'
import { CITY, KIRO } from '../kiro'
import { Opening } from './Opening'
import { Block, HALO, at, faces, frontPlate, frontText, pts, silhouette, sidePlate } from './draw'
import { ENTITIES, FLOORS, FLOOR_FACE_GY, FLOOR_H, ORIGIN, CLOUD_DECK, POD_H, TILE_SLOTS, VOLUMES, iso, type Pt } from './grid'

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
      <Opening room={id} />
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
            <Opening room={fl.room} />
            <title>{fl.label}</title>
            <text data-floor-badge={fl.room} transform={frontText(iso(gx + 0.12, FLOOR_FACE_GY, fl.z + FLOOR_H / 2 - 5))} fontSize={14} fontWeight={700} fill={KIRO.text} stroke="none">{fl.label.slice(0, 2)}</text>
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
      <StationSign />
    </Hit>
  )
}

/** The signboard of the tower: a plate on two posts at the front edge of the hall roof, in front of the tower. */
function StationSign() {
  const { gx, gy } = ENTITIES.station.footprint
  const top = ENTITIES.station.height
  const c = iso(gx + 2, gy + 1, top)
  const w = 176
  const h = 28
  const y = c.y - 58
  return (
    <g data-sign-board>
      <path d={`M${c.x - w / 2 + 14} ${y + h}V${c.y - 4}M${c.x + w / 2 - 14} ${y + h}V${c.y - 4}`} stroke={KIRO.accentHi} strokeWidth={4} />
      <rect x={c.x - w / 2} y={y} width={w} height={h} rx={6} fill={KIRO.accentDeepest} stroke={KIRO.accentHi} strokeWidth={2} />
      <text data-station-sign x={c.x} y={y + 19} textAnchor="middle" fontSize={15} fontWeight={700} fill={KIRO.text}>{STATION_NAME}</text>
    </g>
  )
}

export type HomeId = 'home1' | 'home2' | 'home3'
const HOME_NAME: Record<HomeId, string> = { home1: 'Home 1', home2: 'Home 2', home3: 'Home 3' }
/** Handlers that open the home cutaway. B keeps this state itself (CityShell), so A is not touched. / 家の断面を開く。状態はBのCityShellが持つ(Aは変更しない)。 */
export interface HomeOpen { openHome: HomeId | null; onOpenHome: (id: HomeId) => void }

/**
 * A house with its TV on the right wall. The screen glow and the state word follow `tv`. It is one button (role, label,
 * focus ring) that opens the living room cutaway, like the station, agency and production company.
 * 家。TVの光と状態語はtvに従う。ボタンとして断面(リビング)を開く。
 */
export function Home({ id, tv, openHome, onOpenHome }: { id: HomeId; tv: TvState } & HomeOpen) {
  const e = ENTITIES[id]
  const p = at(Math.floor(e.footprint.gx), Math.floor(e.footprint.gy))
  const gx = e.footprint.gx + e.footprint.gw
  const gy = e.footprint.gy + e.footprint.gh / 2
  const open = () => onOpenHome(id)
  return (
    <g data-house={id} data-building={id} role="button" tabIndex={0} aria-label={`${HOME_NAME[id]}, open the living room`} aria-expanded={openHome === id} className="city-hit" onClick={open} onKeyDown={press(open)}>
      <use data-block={id} href="#city-home" x={ORIGIN.x + p.x} y={ORIGIN.y + p.y} />
      <Opening room={id} />
      <g data-tv={id} data-tv-state={tv}>
        <polygon points={pts(sidePlate(gx, gy - 0.5, gy + 0.5, 10, 36))} fill={KIRO.page} stroke={KIRO.tint} strokeWidth={1.5} />
        <polygon points={pts(sidePlate(gx, gy - 0.4, gy + 0.4, 13, 33))} fill={PALETTE.tvGlow[tv]} />
      </g>
      <polygon className="city-ring" points={pts(silhouette(e.footprint, e.height))} fill="none" stroke={openHome === id ? KIRO.focus : 'none'} strokeWidth={4} strokeLinejoin="round" />
    </g>
  )
}

/**
 * The TV state of the three homes as chips on the ground right under each front window, so the state reads next to the
 * opening. They are drawn after the scene (trees and houses never cover them). Each house is 32 map units lower than the
 * one before, so the chips, 22 high, never touch.
 */
export function HomeChips({ tv, onOpenHome }: { tv: TvState; onOpenHome?: (id: HomeId) => void }) {
  const word = `TV ${TV_TEXT[tv]}`
  const w = Math.round(word.length * 8.6 + 34)
  return (
    <g data-tv-chips aria-hidden="true">
      {(['home1', 'home2', 'home3'] as const).map((id) => {
        const e = ENTITIES[id]
        const f = iso(e.footprint.gx + e.footprint.gw / 2, e.footprint.gy + e.footprint.gh + 0.3)
        const cy = f.y + 6
        return (
          <g key={id} data-tv-chip={id} onClick={onOpenHome ? () => onOpenHome(id) : undefined} className={onOpenHome ? 'city-hit' : undefined}>
            <rect x={f.x - w / 2} y={cy} width={w} height={22} rx={6} fill={KIRO.surface} stroke={KIRO.accentHi} strokeWidth={1.5} />
            <rect x={f.x - w / 2 + 6} y={cy + 5} width={12} height={12} rx={2} fill={PALETTE.tvGlow[tv]} stroke={KIRO.tint} strokeWidth={1} />
            <text x={f.x + 9} y={cy + 16} textAnchor="middle" fontSize={14} fontWeight={700} fill={KIRO.text}>{word}</text>
          </g>
        )
      })}
    </g>
  )
}

/** Invisible tap area around a pod, in map units (54 wide, 45 CSS px at the smallest map width). */
const POD_HIT_R = 27
const GLYPH: Record<Tile['state'], string> = { on: '\u2713', warn: '\u25B2', off: '\u25CB', alert: '!' }
/** Ink of the symbol on the state colour of the badge: 4.5:1 or better on each (checked in city.test.tsx). */
export const GLYPH_INK: Record<Tile['state'], string> = { on: KIRO.page, warn: KIRO.page, off: KIRO.text, alert: KIRO.text }
const STATE_WORD: Record<Tile['state'], string> = { on: 'OK', warn: 'WARN', off: 'OFF', alert: 'ALERT' }
const shortName = (n: string) => n.replace(/^(AWS|Amazon|Better|Software) /, '').replace(/ \d+$/, '')

/**
 * One service tile as a pod on the cloud deck: status lamp on the front, a badge with a symbol, a hit area. The data
 * bindings (data-tile, data-state, role, aria-label, svc: selection, beacon-alert lamp of AWS Health) are the same as before the deck.
 */
export function Pod({ index, tile, selected, onSelect }: Pick & { index: number; tile: Tile | undefined }) {
  const slot = TILE_SLOTS[index]
  const fp = slot.footprint
  const base = iso(fp.gx, fp.gy, CLOUD_DECK.z)
  const use = <use data-block={`pod-${index + 1}`} href="#city-pod" x={base.x} y={base.y} />
  if (!tile) return use
  const color = PALETTE.tile[tile.state]
  const pick = () => onSelect(`svc:${tile.id}`)
  const on = selected === `svc:${tile.id}`
  const lamp = iso(fp.gx + 0.4, fp.gy + fp.gh, CLOUD_DECK.z + 10)
  return (
    <g data-tile={tile.id} data-state={tile.state} role="button" tabIndex={0} aria-label={`${tile.name}: ${tile.sub}`} className="svc-tile city-hit" onClick={pick} onKeyDown={press(pick)}>
      {use}
      <circle cx={slot.anchor.x} cy={slot.anchor.y + 6} r={POD_HIT_R} fill="transparent" />
      <polygon className="city-ring" points={pts(silhouette(fp, POD_H, CLOUD_DECK.z))} fill="none" stroke={on ? KIRO.focus : 'none'} strokeWidth={4} strokeLinejoin="round" />
      <circle cx={lamp.x} cy={lamp.y} r={5} fill={color} stroke={KIRO.page} strokeWidth={1.5} className={tile.state === 'alert' ? 'beacon-alert' : undefined} />
      <circle cx={slot.anchor.x} cy={slot.anchor.y - 12} r={11} fill={color} stroke={KIRO.accentDeepest} strokeWidth={1.5} />
      <text x={slot.anchor.x} y={slot.anchor.y - 7} textAnchor="middle" fontSize={14} fontWeight={700} fill={GLYPH_INK[tile.state]}>{GLYPH[tile.state]}</text>
      <title>{`${tile.name}: ${STATE_WORD[tile.state]}`}</title>
    </g>
  )
}

/** The On air sign above the station. A button like A's sign, with the same label and handler. */
export function OnAirPlate({ line, onWatch, x, y }: { line: string; onWatch: () => void; x: number; y: number }) {
  const w = 250
  return (
    <g data-onair-sign role="button" tabIndex={0} aria-label={`${line}. Watch the broadcast`} className="city-hit city-sign" onClick={onWatch} onKeyDown={press(onWatch)}>
      <rect x={x} y={y - 11} width={w} height={56} fill="transparent" />
      <rect className="city-ring" x={x} y={y} width={w} height={34} rx={8} fill={KIRO.accentDeepest} stroke={KIRO.accentHi} strokeWidth={2} />
      <text x={x + 12} y={y + 22} fontSize={14} fontWeight={700} fill={KIRO.text}>{signText(line)}</text>
      <text x={x + w - 12} y={y + 22} textAnchor="end" fontSize={14} fontWeight={700} fill={KIRO.tint}>{'\u25B6 Watch'}</text>
    </g>
  )
}

const PLATE_H = 22
const PLATE_LEVELS = 3
const PLATE_STEP = 36
const PLATE_X0 = 700
/** Top row of the plates, above the back of the cloud deck. */
const PLATE_Y0 = 78
/** Width of a rack name plate for 14 px bold text. */
const plateWidth = (name: string) => Math.round(name.length * 8.4 + 18)

/**
 * The short names of the racks as a label strip in the sky above the cloud district: plates in three staggered rows, sorted
 * left to right like the racks, each tied to its rack by a leader line. The racks stay in the scene, the names never sit on top of them.
 */
export function RackNames({ tiles }: { tiles: Tile[] }) {
  const items = tiles.slice(0, TILE_SLOTS.length).map((t, i) => ({ id: t.id, name: shortName(t.name), at: TILE_SLOTS[i].anchor }))
  items.sort((a, b) => a.at.x - b.at.x || a.at.y - b.at.y)
  return (
    <g data-rack-names aria-hidden="true">
      {items.map((it, i) => {
        const cx = PLATE_X0 + i * PLATE_STEP
        const w = plateWidth(it.name)
        const y = PLATE_Y0 + (i % PLATE_LEVELS) * (PLATE_H + 6)
        return (
          <g key={it.id} data-rack-label={it.id}>
            <path d={`M${cx} ${y + PLATE_H}L${it.at.x} ${it.at.y - 24}`} stroke={KIRO.accentHi} strokeWidth={1.5} fill="none" />
            <circle cx={it.at.x} cy={it.at.y - 24} r={2.5} fill={KIRO.accentHi} />
            <rect x={cx - w / 2} y={y} width={w} height={PLATE_H} rx={5} fill={KIRO.surface} stroke={KIRO.accentHi} strokeWidth={1.5} />
            <text x={cx} y={y + 16} textAnchor="middle" fontSize={14} fontWeight={700} fill={KIRO.text}>{it.name}</text>
          </g>
        )
      })}
    </g>
  )
}
