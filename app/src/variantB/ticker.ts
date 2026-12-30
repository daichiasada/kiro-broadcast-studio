import { kiroBySlug } from '../catalog'
import type { HealthEvent } from '../health'
import type { LogEntry } from '../useEvents'

export interface TickerItem { id: string; text: string; tone: 'info' | 'warn' | 'alert' }

export const TICKER_MAX = 12

const nameOf = (slug: string) => kiroBySlug(slug)?.name ?? slug

/** The news line items from data the app already has: health events first, then the status lines, then the newest event log lines. */
export function tickerItems(input: { lines: readonly string[]; log: readonly LogEntry[]; health: readonly HealthEvent[] }): TickerItem[] {
  const out: TickerItem[] = []
  for (const e of input.health) {
    const level = e.level === 'info' ? 'info' : e.level === 'disruption' ? 'alert' : 'warn'
    out.push({ id: `h:${e.id}`, tone: level, text: `${e.drill ? 'Drill: ' : 'AWS Health: '}${e.serviceName} in ${e.regionName}. ${e.summary}` })
  }
  input.lines.forEach((l, i) => { if (l.trim()) out.push({ id: `s:${i}`, tone: 'info', text: l }) })
  for (const l of input.log.slice(0, 6)) out.push({ id: `l:${l.id}`, tone: 'info', text: `${nameOf(l.kiro_slug)}: ${l.message}` })
  return out.slice(0, TICKER_MAX)
}
