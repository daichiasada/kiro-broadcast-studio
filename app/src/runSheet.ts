import { MAX_PLAYS, pickNext, type LibCm } from './cmScheduler'
import { pickProgram, type LibProgram } from './programScheduler'
import type { Program } from './programs'
import type { Block } from './useChannel'

/**
 * Run sheet (運行表, R19): the station's plan from now to 24:00 JST, computed from the program
 * library and the CM library. It is a plan, not an as-run log, and it is never stored.
 * It reuses the live choice rules (`pickProgram`, `pickNext`) and adds none of its own.
 */

const JST_OFFSET_MS = 9 * 3600 * 1000
const DAY_MS = 24 * 3600 * 1000
/** Upper bound on rows, so a library of very short programs cannot flood the sheet. */
export const MAX_ROWS = 40

/** The one fixed line about breaking news. The sheet never predicts a news flash. */
export const NEWS_FLASH_RULE = 'A news flash pre-empts any CM break or program, then the station hands back to the schedule.'

export type RunSheetRow =
  | { kind: 'program'; startMs: number; title: string; programId: string; seconds: number; onAir: boolean; preempted: boolean }
  | { kind: 'break'; startMs: number; title: string; cmId: number; seconds: number; offsetMs: number; preempted: boolean }
  | { kind: 'standby'; startMs: number; reason: StandbyReason; preempted: boolean }

export type StandbyReason = 'no program delivered yet' | 'resuming'

export interface RunSheetInput {
  programLibrary: LibProgram[]
  cmLibrary: LibCm[]
  /** What the channel shows now (`useChannel`). Read only. */
  block: Block | null
  nowMs: number
}

/** 24:00 JST of the Tokyo day that contains `nowMs`, as epoch ms. */
export function endOfTokyoDay(nowMs: number): number {
  return Math.floor((nowMs + JST_OFFSET_MS) / DAY_MS) * DAY_MS + DAY_MS - JST_OFFSET_MS
}

/** HH:MM in Tokyo time. */
export function formatJst(ms: number): string {
  const d = new Date(ms + JST_OFFSET_MS)
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
}

const firstHeadline = (cm: LibCm) => cm.items[0]?.headline ?? 'CM'
const lengthMs = (p: Program) => Math.max(1, p.seconds) * 1000

/**
 * Rows in time order, from now to 24:00 JST. The program on air (if any) is the first row.
 * After each program comes a break when a CM is waiting (the offset is that program's length in ms),
 * then the next program. With no program delivered the sheet is one stand-by row.
 * A news flash on air marks the current slot as pre-empted; no row has a `news` kind.
 */
export function buildRunSheet({ programLibrary, cmLibrary, block, nowMs }: RunSheetInput): RunSheetRow[] {
  const end = endOfTokyoDay(nowMs)
  const rows: RunSheetRow[] = []
  let t = nowMs
  let lib = programLibrary
  let cms = cmLibrary
  let lastId: string | null = null
  let lastKind: Program['kind'] | null = null
  let lastCmId: number | null = null
  let lastProgram: Program | null = null

  if (block?.type === 'program') {
    const p = block.program
    rows.push({ kind: 'program', startMs: block.startedAt, title: p.title, programId: p.id, seconds: p.seconds, onAir: true, preempted: false })
    t = Math.max(nowMs, block.startedAt + lengthMs(p))
    lastId = p.id
    lastKind = p.kind
    lastProgram = p
  } else if (programLibrary.length === 0) {
    rows.push({ kind: 'standby', startMs: nowMs, reason: 'no program delivered yet', preempted: false })
  } else if (block?.type === 'standby' && block.resuming) {
    rows.push({ kind: 'standby', startMs: nowMs, reason: 'resuming', preempted: false })
  }

  // With nothing delivered there is nothing to plan beyond the stand-by row.
  while (rows.length < MAX_ROWS && t < end && (lib.length > 0 || lastProgram)) {
    if (lastProgram) {
      const cm = pickNext(cms, lastCmId)
      if (cm) {
        rows.push({ kind: 'break', startMs: t, title: firstHeadline(cm), cmId: cm.id, seconds: cm.seconds, offsetMs: lengthMs(lastProgram), preempted: false })
        cms = cms.map((c) => (c.id === cm.id ? { ...c, plays: Math.min(MAX_PLAYS, c.plays + 1) } : c))
        lastCmId = cm.id
        t += cm.seconds * 1000
        if (t >= end || rows.length >= MAX_ROWS) break
      }
    }
    const pick = pickProgram(lib, lastId, lastKind)
    if (!pick) break
    const p = pick.program
    rows.push({ kind: 'program', startMs: t, title: p.title, programId: p.id, seconds: p.seconds, onAir: false, preempted: false })
    lib = lib.map((l) => (l.program.id === p.id ? { ...l, plays: l.plays + 1 } : l))
    lastId = p.id
    lastKind = p.kind
    lastProgram = p
    t += lengthMs(p)
  }

  return markPreempted(rows, block)
}

/**
 * Live deviation: while a news flash is on air, the current slot (the first row) is shown as
 * pre-empted. A "late" marker (planned against actual start) is not derived: the plan keeps no
 * planned start time, so it is a follow-up.
 */
export function markPreempted(rows: RunSheetRow[], block: Block | null): RunSheetRow[] {
  if (block?.type !== 'news' || rows.length === 0) return rows
  return rows.map((r, i) => (i === 0 ? { ...r, preempted: true } : r))
}
