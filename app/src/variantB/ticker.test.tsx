import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { HealthEvent } from '../health'
import { initialStation } from '../state/kiroMachine'
import type { LogEntry } from '../useEvents'
import { Minimap } from './Minimap'
import { NewsTicker } from './NewsTicker'
import { SelectionCard } from './SelectionCard'
import { TICKER_MAX, tickerItems } from './ticker'
import { selectionSummary, tipFor } from './tooltip'

const ev = (o: Partial<HealthEvent> = {}): HealthEvent => ({ id: 'e1', regionCode: 'us-east-1', regionName: 'N. Virginia', service: 'EC2', serviceName: 'Amazon EC2', summary: 'Increased errors', headline: '', message: '', level: 'degradation', startedAt: 0, ...o })
const log = (id: number, slug = 'producer', message = 'Next up!'): LogEntry => ({ id, kiro_slug: slug, message, source: 'fallback' })

describe('tickerItems (R3.7)', () => {
  it('orders health events, status lines, then newest log lines', () => {
    const items = tickerItems({ lines: ['On air: Stand by', '', 'Next: none'], log: [log(2), log(1)], health: [ev(), ev({ id: 'e2', drill: true, level: 'disruption' })] })
    expect(items.map((i) => i.id)).toEqual(['h:e1', 'h:e2', 's:0', 's:2', 'l:2', 'l:1'])
    expect(items[0]).toMatchObject({ tone: 'warn', text: 'AWS Health: Amazon EC2 in N. Virginia. Increased errors' })
    expect(items[1]).toMatchObject({ tone: 'alert' })
    expect(items[1].text.startsWith('Drill: ')).toBe(true)
    expect(items[4].text).toBe('Programming Kiro: Next up!')
  })
  it('is capped and empty without data', () => {
    expect(tickerItems({ lines: [], log: [], health: [] })).toEqual([])
    expect(tickerItems({ lines: ['a', 'b', 'c'], log: Array.from({ length: 30 }, (_, i) => log(i)), health: Array.from({ length: 30 }, (_, i) => ev({ id: `x${i}` })) }).length).toBe(TICKER_MAX)
  })
})

describe('NewsTicker markup', () => {
  const items = tickerItems({ lines: ['On air: Stand by', '', ''], log: [log(1)], health: [] })
  it('has a labelled region, a duplicate hidden copy for the loop, a pause button and one polite line', () => {
    const html = renderToStaticMarkup(<NewsTicker items={items} />)
    expect(html).toContain('aria-label="News ticker"')
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('>Pause<')
    expect((html.match(/aria-live="polite"/g) ?? []).length).toBe(1)
    expect(html).toContain('Programming Kiro: Next up!')
  })
})

describe('tooltip and selection text (R3.6, R3.5)', () => {
  const st = initialStation()
  it('describes a Kiro from catalog and station', () => {
    const t = tipFor({ kiro: 'producer' }, st)
    expect(t?.title).toBe('Programming Kiro')
    expect(t?.lines).toContain('Floor: 3F Programming')
    expect(t?.lines).toContain('State: Idle')
  })
  it('describes a building and counts alerts', () => {
    const t = tipFor({ building: 'station' }, { ...st, gateway: { ...st.gateway, state: 'alert' } })
    expect(t?.title).toBe('KIRO BROADCAST STATION')
    expect(t?.lines).toContain('Alerts: 1')
    expect(t?.lines).toContain('Select to open the cutaway')
    expect(selectionSummary('bld:station', st)?.lines).not.toContain('Select to open the cutaway')
  })
  it('returns null for unknown targets and service tiles', () => {
    expect(tipFor({ kiro: 'nobody' }, st)).toBeNull()
    expect(tipFor({ building: 'moon' }, st)).toBeNull()
    expect(selectionSummary('svc:bedrock', st)).toBeNull()
    expect(selectionSummary(null, st)).toBeNull()
    expect(selectionSummary('bld:agency', st)?.title).toBe('AD AGENCY')
    expect(selectionSummary('ops', st)?.title).toBeTruthy()
  })
  it('SelectionCard renders the summary', () => {
    expect(renderToStaticMarkup(<SelectionCard tip={tipFor({ kiro: 'ops' }, st)} onClear={() => {}} />)).toContain('Selection summary')
    expect(renderToStaticMarkup(<SelectionCard tip={null} onClear={() => {}} />)).toBe('')
  })
})

describe('Minimap markup', () => {
  it('draws the three buildings and the view rectangle', () => {
    const html = renderToStaticMarkup(<Minimap view={{ x: 100, y: 0, w: 400, h: 720 }} onGo={() => {}} onNudge={() => {}} />)
    expect(html).toContain('data-minimap-view')
    expect(html).toContain('aria-label="Minimap')
    expect(html).toContain('x="100"')
  })
})
