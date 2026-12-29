import { BUILDINGS, kiroBySlug, roomById, type RoomId } from '../catalog'
import type { StationState } from '../state/kiroMachine'

export interface Tip { title: string; lines: string[] }

const FLOOR: Partial<Record<RoomId, string>> = { programming: '3F Programming', gateway: '2F Gateway', infra: '1F Master and infrastructure' }
const STATE_TEXT = { idle: 'Idle', move: 'Walking', work: 'Working', alert: 'Alert', happy: 'Happy' } as const
const BUILDING_ID = { agency: 'agency', production: 'production', station: 'station' } as const

/** What the hover card of a Kiro or a building says. Only existing catalog and station data (R3.6). */
export function tipFor(target: { kiro?: string | null; building?: string | null }, station: StationState, hint = true): Tip | null {
  if (target.kiro) {
    const k = kiroBySlug(target.kiro)
    const rt = station[target.kiro]
    if (!k || !rt) return null
    const room = roomById(rt.room)
    return { title: k.name, lines: [k.role, `Floor: ${FLOOR[rt.room] ?? room.name}`, `State: ${STATE_TEXT[rt.state]}`] }
  }
  if (target.building && target.building in BUILDING_ID) {
    const b = BUILDINGS.find((x) => x.id === target.building)
    if (!b) return null
    const inside = Object.entries(station).filter(([, rt]) => roomById(rt.room).building === b.id)
    const alerts = inside.filter(([, rt]) => rt.state === 'alert').length
    return { title: b.name, lines: [`Kiros inside: ${inside.length}`, alerts ? `Alerts: ${alerts}` : 'No alerts', ...(hint ? ['Select to open the cutaway'] : [])] }
  }
  return null
}

/** The compact summary of the current selection (info panel). Null for nothing, or for a service tile (the sheet covers it). */
export function selectionSummary(selected: string | null, station: StationState): Tip | null {
  if (!selected) return null
  if (selected.startsWith('bld:')) return tipFor({ building: selected.slice(4) }, station, false)
  if (selected.startsWith('svc:')) return null
  return tipFor({ kiro: selected }, station)
}
