import { useEffect, useMemo, useState } from 'react'
import type { LibCm } from '../cmScheduler'
import type { LibProgram } from '../programScheduler'
import { NEWS_FLASH_RULE, buildRunSheet, formatJst, type RunSheetRow } from '../runSheet'
import type { Block } from '../useChannel'

interface Props {
  block: Block | null
  programLibrary: LibProgram[]
  library: LibCm[]
}

const label = (r: RunSheetRow) => (r.kind === 'program' ? 'Program' : r.kind === 'break' ? 'CM break' : 'Stand-by')
const detail = (r: RunSheetRow) =>
  r.kind === 'standby'
    ? `Stand-by (${r.reason})`
    : r.kind === 'break'
      ? `${r.title} · ${r.seconds}s · ${r.offsetMs} ms after the program starts`
      : `${r.title} · ${Math.floor(r.seconds / 60)}m ${String(r.seconds % 60).padStart(2, '0')}s`

/** Read-only run sheet (運行表, R19): the plan from now to 24:00 JST, built here from the libraries. Not an as-run log. */
export function RunSheet({ block, programLibrary, library }: Props) {
  // A fresh minute is enough: the plan only needs the clock to move the start of the sheet.
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60000))
  useEffect(() => {
    const id = window.setInterval(() => setMinute(Math.floor(Date.now() / 60000)), 30000)
    return () => window.clearInterval(id)
  }, [])
  const rows = useMemo(
    () => buildRunSheet({ programLibrary, cmLibrary: library, block, nowMs: minute * 60000 }),
    [programLibrary, library, block, minute],
  )
  return (
    <section data-run-sheet aria-labelledby="run-sheet-h" className="mt-3 border-t border-pink-100 pt-2">
      <h3 id="run-sheet-h" className="text-xs font-bold text-gray-500">Run sheet</h3>
      <p className="text-xs text-gray-500">Plan from now to 24:00 JST, not an as-run record. Times are Japan time (JST).</p>
      <ol className="mt-1 space-y-0.5 text-xs text-gray-700">
        {rows.map((r, i) => (
          <li key={`${r.kind}-${r.startMs}-${i}`} data-run-row={r.kind} className="break-words">
            <span className="font-mono">{formatJst(r.startMs)}</span> <span className="font-medium">{label(r)}:</span> {detail(r)}
            {r.kind === 'program' && r.onAir && <span className="font-medium text-pink-700"> (On air)</span>}
            {r.preempted && <span className="font-medium text-red-700"> (Pre-empted by a news flash)</span>}
          </li>
        ))}
      </ol>
      <p data-run-sheet-rule className="mt-1 text-xs text-gray-500">{NEWS_FLASH_RULE}</p>
    </section>
  )
}
