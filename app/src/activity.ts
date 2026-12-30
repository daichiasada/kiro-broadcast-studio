import { redact } from '../shared/redact.mjs'

export type ActivityKind = 'conversation' | 'decision' | 'api_call' | 'llm_prompt' | 'llm_reply' | 'error'
export type ActivitySource = 'bedrock' | 'fallback' | 'fixed' | 'system'
export type ActivityGroup = 'Ad agency' | 'Production company' | 'Station' | 'Cloud'

export interface ActivityAgent {
  slug: string
  group: ActivityGroup
  /** True only for agents that make a real Bedrock call (R17.4). */
  llm: boolean
  /** One line that says what the view shows. */
  shows: string
  /** What to press to see something here (empty state, R17.15). */
  trigger: string
}

/** The agents of the R17 table, in display order. Viewers are not listed in phase A. */
export const ACTIVITY_AGENTS: ActivityAgent[] = [
  { slug: 'cm_creator', group: 'Ad agency', llm: true, shows: 'Updates gathered, the script and why it was accepted, delivery to the station.', trigger: 'Press "Make a CM now" to see CM Creator Kiro work.' },
  { slug: 'program_creator', group: 'Production company', llm: false, shows: 'Research, plan, produce and deliver steps.', trigger: 'Wait a few seconds: Program Creator Kiro starts on its own.' },
  { slug: 'producer', group: 'Station', llm: true, shows: 'CM and program picks, reports sent, and the reaction to events.', trigger: 'Press Gateway Spike to see Programming Kiro react.' },
  { slug: 'gateway', group: 'Station', llm: true, shows: 'What arrived at the station, spike reactions and errors.', trigger: 'Press Gateway Spike to see Gateway Kiro react.' },
  { slug: 'master_control', group: 'Station', llm: false, shows: 'On-air changes, the emergency order and fixed lines.', trigger: 'Wait for a program to go on air, or press the drill.' },
  { slug: 'ops', group: 'Station', llm: true, shows: 'Incident steps and scaling decisions.', trigger: 'Press Gateway Spike to see Ops Kiro react.' },
  { slug: 'engineer', group: 'Cloud', llm: false, shows: 'Fixed lines only. No real deploy is shown here.', trigger: 'Press the drill to hear Engineer Kiro.' },
]

export const ACTIVITY_GROUPS: ActivityGroup[] = ['Ad agency', 'Production company', 'Station', 'Cloud']
export const agentBySlug = (slug: string) => ACTIVITY_AGENTS.find((a) => a.slug === slug)

export const SUMMARY_MAX = 200
export const TEXT_MAX = 1000
export const KEEP_PER_AGENT = 200
export const SHOW_PER_AGENT = 50

/** Allowlisted detail of a row. Anything else is dropped. */
export interface ActivityDetail {
  text?: string
  truncated?: boolean
  template?: string
  status?: number
  latency_ms?: number
  error?: string
}
export interface ActivityRow {
  id: number
  at: number
  agent: string
  kind: ActivityKind
  summary: string
  source: ActivitySource
  ref?: string
  detail?: ActivityDetail
}

/** Sanitized trace returned by /api/cm and /api/react (R17.12). */
export interface Trace {
  template?: string
  prompt?: string
  reply?: string
  latency_ms?: number
  status?: number
  error?: string
}

const KINDS: ActivityKind[] = ['conversation', 'decision', 'api_call', 'llm_prompt', 'llm_reply', 'error']
const SOURCES: ActivitySource[] = ['bedrock', 'fallback', 'fixed', 'system']

const oneLine = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : undefined)

export function cut(text: string, max: number): { text: string; truncated: boolean } {
  const t = redact(text)
  return t.length > max ? { text: t.slice(0, max), truncated: true } : { text: t, truncated: false }
}

let seq = 0

export interface RowInput {
  agent: string
  kind: ActivityKind
  summary: string
  source?: ActivitySource
  ref?: string
  detail?: Record<string, unknown>
  at?: number
}

/** Builds one clean row, or null when the input is not allowed (unknown agent, or a prompt for an agent with no Bedrock call). */
export function buildRow(input: RowInput): ActivityRow | null {
  const agent = agentBySlug(input.agent)
  if (!agent || !KINDS.includes(input.kind)) return null
  if ((input.kind === 'llm_prompt' || input.kind === 'llm_reply') && !agent.llm) return null
  const summary = cut(oneLine(String(input.summary ?? '')), SUMMARY_MAX).text
  const source = input.source && SOURCES.includes(input.source) ? input.source : 'system'
  const row: ActivityRow = { id: ++seq, at: input.at ?? Date.now(), agent: agent.slug, kind: input.kind, summary, source }
  if (input.ref) row.ref = redact(input.ref).slice(0, 80)
  const d = input.detail
  if (d) {
    const out: ActivityDetail = {}
    if (typeof d.text === 'string') {
      const c = cut(d.text, TEXT_MAX)
      out.text = c.text
      if (c.truncated) out.truncated = true
    }
    if (typeof d.template === 'string') out.template = redact(d.template).slice(0, 60)
    if (typeof d.error === 'string') out.error = redact(d.error).slice(0, 60)
    const status = num(d.status)
    if (status !== undefined) out.status = status
    const latency = num(d.latency_ms)
    if (latency !== undefined) out.latency_ms = latency
    if (Object.keys(out).length) row.detail = out
  }
  return row
}

/**
 * Rows for one Bedrock call, from the server trace. `agents` are all agents the call speaks for
 * (an /api/react call is stored under each of its agents, R17.5). Without a trace, a failed call still
 * leaves one error row with no invented prompt.
 */
export function rowsFromCall(agents: string[], opts: { trace?: Trace | null; ok: boolean; ref?: string; label: string }): RowInput[] {
  const { trace, ok, ref, label } = opts
  const out: RowInput[] = []
  for (const agent of agents) {
    const detail = { template: trace?.template, status: trace?.status, latency_ms: trace?.latency_ms }
    out.push({ agent, kind: 'api_call', summary: `${label}: ${ok ? 'answered by Bedrock' : 'Bedrock was not available'}`, source: ok ? 'bedrock' : 'fallback', ref, detail })
    if (trace?.prompt) out.push({ agent, kind: 'llm_prompt', summary: 'Prompt sent to the model', source: ok ? 'bedrock' : 'fallback', ref, detail: { text: trace.prompt } })
    if (ok && trace?.reply) out.push({ agent, kind: 'llm_reply', summary: 'Reply from the model', source: 'bedrock', ref, detail: { text: trace.reply } })
    if (!ok) {
      const name = trace?.error ?? 'AI unavailable'
      out.push({ agent, kind: 'error', summary: trace?.status ? `${name} (HTTP ${trace.status})` : name, source: 'fallback', ref, detail: { error: name, status: trace?.status } })
    }
  }
  return out
}

/** A feed title shown in a decision row: cleaned and cut. Feed text never goes to a model (R17.20). */
export function cleanTitle(title: string): string {
  return cut(oneLine(title), SUMMARY_MAX).text
}
