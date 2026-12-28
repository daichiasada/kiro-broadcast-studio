import raw from '../shared/events.json'
import type { KiroState, PersonState, RoomId } from './catalog'

export type EventType = keyof typeof raw
export interface Step { slug: string; state: KiroState; room?: RoomId }
export interface PersonStep { slug: string; state: PersonState; message: string }
export interface Line { kiro_slug: string; message: string }
export interface EventDef {
  label: string
  steps: Step[]
  arrive?: Step[]
  fallback: Line[]
  people: PersonStep[]
}

export const EVENTS = raw as unknown as Record<EventType, EventDef>
export const EVENT_TYPES = Object.keys(EVENTS) as EventType[]
