import type { Program } from './programs'

/** A program the production company has delivered to the station. */
export interface LibProgram {
  program: Program
  /** How many times it has aired. */
  plays: number
  deliveredAt: number
}

/**
 * The station's choice (編成): fewest airings first, then a different kind from the last program,
 * then the oldest delivery. It never repeats the program that just aired when another one exists.
 */
export function pickProgram(library: LibProgram[], lastId: string | null, lastKind: Program['kind'] | null): LibProgram | null {
  if (library.length === 0) return null
  const pool = library.length > 1 ? library.filter((l) => l.program.id !== lastId) : library
  return [...pool].sort(
    (a, b) =>
      a.plays - b.plays ||
      Number(a.program.kind === lastKind) - Number(b.program.kind === lastKind) ||
      a.deliveredAt - b.deliveredAt,
  )[0]
}

/** What the program guide shows: the next picks, as if each one aired once. */
export function planNext(library: LibProgram[], lastId: string | null, lastKind: Program['kind'] | null, n: number): Program[] {
  let lib = library
  let id = lastId
  let kind = lastKind
  const out: Program[] = []
  for (let i = 0; i < n; i++) {
    const pick = pickProgram(lib, id, kind)
    if (!pick) break
    out.push(pick.program)
    id = pick.program.id
    kind = pick.program.kind
    lib = lib.map((l) => (l.program.id === pick.program.id ? { ...l, plays: l.plays + 1 } : l))
  }
  return out
}
