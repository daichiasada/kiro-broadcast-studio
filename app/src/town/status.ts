import type { Block } from '../useChannel'
import type { Job, Spot } from '../useCmPipeline'
import { cmTitle } from '../useCmPipeline'
import type { LibCm } from '../cmScheduler'
import { MAX_PLAYS } from '../cmScheduler'
import type { ProductionJob } from '../useProduction'

/** The longest a status line may be (R16.14). */
export const MAX_LINE = 60

export interface StatusInput {
  block: Block | null
  spot: Spot | null
  upNext: LibCm | null
  job: Job | null
  prodJob: ProductionJob | null
}

/** Cuts a long title so the whole line stays within MAX_LINE. */
const fit = (prefix: string, title: string, suffix = '') => {
  const room = MAX_LINE - prefix.length - suffix.length
  const cut = title.length > room ? `${title.slice(0, Math.max(0, room - 3)).trimEnd()}...` : title
  return `${prefix}${cut}${suffix}`
}

const onAir = ({ block }: StatusInput) => {
  if (!block || (block.type === 'standby' && !block.resuming)) return 'On air: Stand by'
  switch (block.type) {
    case 'standby': return 'On air: Stand by, back soon'
    case 'program': return fit('On air: ', block.program.title)
    case 'break': return 'On air: CM break'
    case 'news': return 'On air: Breaking news'
  }
}

const nextBreak = ({ upNext }: StatusInput) =>
  upNext ? fit('Next break: ', cmTitle(upNext.items), ` (${upNext.plays + 1}/${MAX_PLAYS})`) : 'Next break: no CM waiting'

const agencyPhrase = (j: Job | null) => {
  if (!j) return 'waiting'
  switch (j.phase) {
    case 'gathering': return 'gathering news'
    case 'writing': return 'writing a script'
    case 'producing': return 'making the CM'
    case 'delivering': return 'delivering'
  }
}

const productionPhrase = (j: ProductionJob | null) => {
  if (!j) return 'getting ready'
  switch (j.phase) {
    case 'researching': return 'researching'
    case 'planning': return 'planning'
    case 'producing': return 'producing'
    case 'delivering': return 'delivering'
    case 'resting': return 'resting'
  }
}

/** The three one-line items of the status strip. */
export const statusLines = (i: StatusInput): [string, string, string] => [
  onAir(i),
  nextBreak(i),
  `Agency: ${agencyPhrase(i.job)} · Production: ${productionPhrase(i.prodJob)}`,
]

/** The longest the "On air" sign above the station shows (it is one SVG row, R16.17). */
export const SIGN_MAX = 21

/** The sign text: the "On air" line, cut to fit the sign. The full line stays in the accessible name. */
export const signText = (line: string) => (line.length > SIGN_MAX ? `${line.slice(0, SIGN_MAX - 3).trimEnd()}...` : line)
