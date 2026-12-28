import raw from '../shared/updates.json'

export interface Update {
  id: string
  product: 'AWS' | 'Kiro'
  headline: string
  blurb: string
  source: string
  asOf: string
}
export interface Scene {
  kind: 'intro' | 'item' | 'outro'
  label: string
  title: string
  text: string
  ms: number
  update?: Update
}

export const UPDATES = raw.items as Update[]
export type SpotSeconds = 15 | 30

/** Alternates Kiro and AWS items so a longer spot mixes both. */
function interleaved(): Update[] {
  const kiro = UPDATES.filter((u) => u.product === 'Kiro')
  const aws = UPDATES.filter((u) => u.product === 'AWS')
  const out: Update[] = []
  for (let i = 0; i < Math.max(kiro.length, aws.length); i++) {
    if (kiro[i]) out.push(kiro[i])
    if (aws[i]) out.push(aws[i])
  }
  return out
}

export function pickUpdates(count: number, cursor: number): Update[] {
  const list = interleaved()
  return Array.from({ length: count }, (_, i) => list[(cursor + i) % list.length])
}

/** A 15 s spot shows one update. A 30 s spot shows three. Scene times add up to the spot length. */
export function buildScenes(seconds: SpotSeconds, items: Update[]): Scene[] {
  const long = seconds === 30
  const introMs = long ? 3000 : 2000
  const outroMs = long ? 3000 : 2000
  const itemMs = (seconds * 1000 - introMs - outroMs) / items.length
  return [
    { kind: 'intro', label: 'ON AIR', title: "What's new", text: `AWS and Kiro in ${seconds} seconds`, ms: introMs },
    ...items.map((u) => ({
      kind: 'item' as const,
      label: u.product === 'AWS' ? 'NEW FROM AWS' : 'NEW FROM KIRO',
      title: u.headline,
      text: u.blurb,
      ms: itemMs,
      update: u,
    })),
    { kind: 'outro', label: 'LEARN MORE', title: 'Links below', text: 'Sources are listed under the screen.', ms: outroMs },
  ]
}
