import raw from '../shared/events.json'
import type { KiroState, RoomId } from './catalog'

export type EventType = keyof typeof raw
export interface Step { slug: string; state: KiroState; room?: RoomId }
export interface ExtraStep { slug: string; state: KiroState; message: string }
export interface Line { kiro_slug: string; message: string }
export interface EventDef {
  label: string
  steps: Step[]
  arrive?: Step[]
  fallback: Line[]
  /** Optional buttons for events that come in several lengths. */
  variants?: { label: string; seconds: 15 | 30 }[]
  /** Kiros outside the AI-written set (agency, viewers, producers) get fixed lines. */
  extras: ExtraStep[]
}

export const EVENTS = raw as unknown as Record<EventType, EventDef>
export const EVENT_TYPES = Object.keys(EVENTS) as EventType[]
