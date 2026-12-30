import { describe, expect, it } from 'vitest'
import { ACTIVITY_AGENTS, ACTIVITY_GROUPS, buildRow, cleanTitle, rowsFromCall, SUMMARY_MAX, TEXT_MAX } from './activity'
import { KIROS } from './catalog'

describe('ACTIVITY_AGENTS', () => {
  it('lists only slugs that exist in KIROS, each in exactly one group', () => {
    const slugs = ACTIVITY_AGENTS.map((a) => a.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const a of ACTIVITY_AGENTS) {
      expect(KIROS.some((k) => k.slug === a.slug)).toBe(true)
      expect(ACTIVITY_GROUPS.filter((g) => g === a.group)).toHaveLength(1)
    }
  })
  it('marks only the Bedrock agents as llm', () => {
    expect(ACTIVITY_AGENTS.filter((a) => a.llm).map((a) => a.slug).sort()).toEqual(['cm_creator', 'gateway', 'ops', 'producer'])
  })
})

describe('buildRow', () => {
  it('never builds prompt or reply rows for agents with no Bedrock call', () => {
    for (const agent of ['master_control', 'program_creator', 'engineer', 'viewer1', 'viewer2', 'viewer3']) {
      for (const kind of ['llm_prompt', 'llm_reply'] as const) expect(buildRow({ agent, kind, summary: 'x', detail: { text: 'x' } })).toBeNull()
    }
    expect(buildRow({ agent: 'gateway', kind: 'llm_prompt', summary: 'x', detail: { text: 'p' } })).not.toBeNull()
  })
  it('cuts the summary to 200 and texts to 1000 with a truncated flag', () => {
    const r = buildRow({ agent: 'gateway', kind: 'llm_reply', summary: 'a'.repeat(500), detail: { text: 'b'.repeat(1500) } })!
    expect(r.summary).toHaveLength(SUMMARY_MAX)
    expect(r.detail?.text).toHaveLength(TEXT_MAX)
    expect(r.detail?.truncated).toBe(true)
    const s = buildRow({ agent: 'gateway', kind: 'llm_reply', summary: 's', detail: { text: 'short' } })!
    expect(s.detail?.truncated).toBeUndefined()
  })
  it('drops unknown detail fields and redacts text', () => {
    const r = buildRow({ agent: 'gateway', kind: 'decision', summary: 'mail a@b.com', detail: { text: 'id 0b6f6a1e-3c1d-4f6e-9a77-0d2f1c9e8b11', token: 'secret', status: 502 } })!
    expect(r.detail).toEqual({ text: 'id [redacted]', status: 502 })
    expect(r.summary).toBe('mail [redacted]')
  })
  it('rejects unknown agents and kinds', () => {
    expect(buildRow({ agent: 'nobody', kind: 'decision', summary: 'x' })).toBeNull()
    expect(buildRow({ agent: 'gateway', kind: 'bogus' as never, summary: 'x' })).toBeNull()
  })
})

describe('rowsFromCall', () => {
  it('stores the pair under each agent on success', () => {
    const inputs = rowsFromCall(['gateway', 'ops'], { ok: true, label: 'Spike', trace: { prompt: 'Event: x', reply: '{}', latency_ms: 10, status: 200, template: 'react' } })
    expect(inputs.map((i) => `${i.agent}:${i.kind}`)).toEqual(['gateway:api_call', 'gateway:llm_prompt', 'gateway:llm_reply', 'ops:api_call', 'ops:llm_prompt', 'ops:llm_reply'])
  })
  it('gives an error row without a reply on failure', () => {
    const inputs = rowsFromCall(['gateway'], { ok: false, label: 'Spike', trace: { prompt: 'p', error: 'Error', status: 502 } })
    expect(inputs.map((i) => i.kind)).toEqual(['api_call', 'llm_prompt', 'error'])
    expect(inputs[2].summary).toBe('Error (HTTP 502)')
  })
  it('still gives one error row when no trace came back', () => {
    expect(rowsFromCall(['gateway'], { ok: false, label: 'Spike' }).map((i) => i.kind)).toEqual(['api_call', 'error'])
  })
})

describe('cleanTitle', () => {
  it('redacts and cuts a feed title', () => {
    expect(cleanTitle(`Issue for ops@corp.com ${'x'.repeat(300)}`)).toHaveLength(SUMMARY_MAX)
    expect(cleanTitle('Mail ops@corp.com')).toBe('Mail [redacted]')
  })
})
