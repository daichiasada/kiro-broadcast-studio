import { beforeEach, describe, expect, it } from 'vitest'
import { ACTIVITY_AGENTS, KEEP_PER_AGENT } from './activity'
import { getActivity, record, recordCall, resetActivity } from './useActivity'

beforeEach(resetActivity)

describe('activity store', () => {
  it('records one row per agent and drops unknown agents', () => {
    for (const a of ACTIVITY_AGENTS) record(a.slug, 'decision', 'x')
    record('nobody', 'decision', 'x')
    const snap = getActivity()
    expect(Object.keys(snap).sort()).toEqual(ACTIVITY_AGENTS.map((a) => a.slug).sort())
    for (const a of ACTIVITY_AGENTS) expect(snap[a.slug]).toHaveLength(1)
  })
  it('keeps the newest 200 rows per agent', () => {
    for (let i = 0; i < 230; i++) record('gateway', 'decision', `n${i}`)
    const rows = getActivity().gateway
    expect(rows).toHaveLength(KEEP_PER_AGENT)
    expect(rows[rows.length - 1].summary).toBe('n229')
  })
  it('stores a call under each speaker and redacts it', () => {
    recordCall(['gateway', 'ops'], { ok: true, label: 'Spike', trace: { prompt: 'mail a@b.com', reply: '{}' } })
    expect(getActivity().ops.map((r) => r.kind)).toEqual(['api_call', 'llm_prompt', 'llm_reply'])
    expect(getActivity().gateway[1].detail?.text).toBe('mail [redacted]')
  })
  it('never gives Master Control a prompt row', () => {
    recordCall(['master_control'], { ok: true, label: 'x', trace: { prompt: 'p', reply: 'r' } })
    expect(getActivity().master_control.map((r) => r.kind)).toEqual(['api_call'])
  })
})
