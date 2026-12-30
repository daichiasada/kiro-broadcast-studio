import { useSyncExternalStore } from 'react'
import { buildRow, KEEP_PER_AGENT, rowsFromCall, type ActivityKind, type ActivityRow, type ActivitySource, type RowInput, type Trace } from './activity'

/**
 * In-session activity store (phase A1). Rows live in memory only: no network write, no storage.
 * At most KEEP_PER_AGENT rows are kept per agent; the panel renders the newest SHOW_PER_AGENT.
 */
let snapshot: Record<string, ActivityRow[]> = {}
const listeners = new Set<() => void>()

const emit = () => listeners.forEach((l) => l())

export function recordMany(inputs: RowInput[]) {
  const next = { ...snapshot }
  let changed = false
  for (const input of inputs) {
    const row = buildRow(input)
    if (!row) continue
    next[row.agent] = [...(next[row.agent] ?? []), row].slice(-KEEP_PER_AGENT)
    changed = true
  }
  if (!changed) return
  snapshot = next
  emit()
}

export function record(agent: string, kind: ActivityKind, summary: string, opts: { text?: string; source?: ActivitySource; ref?: string } = {}) {
  recordMany([{ agent, kind, summary, source: opts.source ?? 'system', ref: opts.ref, detail: opts.text ? { text: opts.text } : undefined }])
}

/** One Bedrock call (or its failure) under every agent it speaks for. */
export function recordCall(agents: string[], opts: { trace?: Trace | null; ok: boolean; ref?: string; label: string }) {
  recordMany(rowsFromCall(agents, opts))
}

export function resetActivity() {
  snapshot = {}
  emit()
}

export function getActivity() {
  return snapshot
}

export function useActivityRows(): Record<string, ActivityRow[]> {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    getActivity,
    getActivity,
  )
}
