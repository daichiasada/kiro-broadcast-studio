import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { buildRow, type ActivityRow, type RowInput } from '../activity'
import { ActivityView, nextTabIndex, type ActivityTab } from './ActivityPanel'

const rows = (inputs: RowInput[]) => {
  const out: Record<string, ActivityRow[]> = {}
  for (const i of inputs) {
    const r = buildRow(i)
    if (r) (out[r.agent] ??= []).push(r)
  }
  return out
}
const view = (r: Record<string, ActivityRow[]>, agent = 'gateway', tab: ActivityTab = 'conversation') =>
  renderToStaticMarkup(<ActivityView rows={r} agent={agent} tab={tab} onAgent={() => {}} onTab={() => {}} onClose={() => {}} />)

describe('nextTabIndex', () => {
  it('moves with arrows, wraps, and handles Home and End', () => {
    expect(nextTabIndex('ArrowRight', 0, 2)).toBe(1)
    expect(nextTabIndex('ArrowRight', 1, 2)).toBe(0)
    expect(nextTabIndex('ArrowLeft', 0, 2)).toBe(1)
    expect(nextTabIndex('Home', 1, 2)).toBe(0)
    expect(nextTabIndex('End', 0, 2)).toBe(1)
    expect(nextTabIndex('a', 0, 2)).toBeNull()
  })
})

describe('ActivityView', () => {
  it('has the labelled region, the groups, the roles and the privacy line', () => {
    const html = view({})
    expect(html).toContain('data-activity')
    expect(html).toContain('role="tablist"')
    expect(html).toContain('role="tab"')
    expect(html).toContain('role="tabpanel"')
    for (const g of ['Ad agency', 'Production company', 'Station', 'Cloud']) expect(html).toContain(g)
    expect(html).toContain('Nothing here is shared with other guests.')
    expect(html).toContain('clears when you reload')
  })
  it('shows an empty state that names the trigger', () => {
    expect(view({})).toContain('Nothing yet. Press Gateway Spike to see Gateway Kiro react.')
  })
  it('shows one conversation row with its source badge', () => {
    const html = view(rows([{ agent: 'gateway', kind: 'conversation', summary: 'Spike!', source: 'fallback', detail: { text: 'Spike!' } }]))
    expect(html).toContain('Spike!')
    expect(html).toContain('Fallback')
  })
  it('pairs prompt and reply under a closed disclosure, with Shortened', () => {
    const html = view(
      rows([
        { agent: 'gateway', kind: 'llm_prompt', summary: 'p', source: 'bedrock', ref: 'r', detail: { text: 'Event: x' + 'a'.repeat(1200) } },
        { agent: 'gateway', kind: 'llm_reply', summary: 'r', source: 'bedrock', ref: 'r', detail: { text: '{}' } },
      ]),
      'gateway',
      'actions',
    )
    expect(html).toContain('<details')
    expect(html).not.toContain('<details open')
    expect(html).toContain('Show prompt / reply')
    expect(html).toContain('Bedrock')
    expect(html).toContain('Shortened')
  })
  it('shows an error row and the Fallback badge', () => {
    const html = view(rows([{ agent: 'gateway', kind: 'error', summary: 'Error (HTTP 502)', source: 'fallback' }]), 'gateway', 'actions')
    expect(html).toContain('Error (HTTP 502)')
    expect(html).toContain('Fallback')
  })
  it('says an agent without Bedrock has no prompt', () => {
    expect(view({}, 'master_control', 'actions')).toContain('makes no Bedrock call')
  })
  it('renders at most 50 rows', () => {
    const many = rows(Array.from({ length: 80 }, (_, i) => ({ agent: 'gateway', kind: 'conversation' as const, summary: `m${i}`, detail: { text: `m${i}` } })))
    const html = view(many)
    expect(html.match(/data-row="conversation"/g)).toHaveLength(50)
    expect(html).toContain('m79')
    expect(html).not.toContain('>m29<')
  })
})
