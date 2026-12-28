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
  /** Internal events are triggered by the app, not by a button. */
  internal?: boolean
  /** Kiros outside the AI-written set (agency, viewers, producers) get fixed lines. */
  extras: ExtraStep[]
}

export const EVENTS = raw as unknown as Record<EventType, EventDef>
export const EVENT_TYPES = Object.keys(EVENTS) as EventType[]
