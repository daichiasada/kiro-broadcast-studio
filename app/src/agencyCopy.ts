import { backend } from './backend'
import type { Update } from './cmSpot'
import type { Trace } from './activity'

export const HEADLINE_MAX = 40
export const LINE_MAX = 130

export interface CopyItem { id: string; headline: string; line: string }

/** Puts the written copy onto the curated updates. Anything that does not fit is ignored, so the curated text stays. */
export function applyCopy(items: Update[], copy: CopyItem[] | null): { items: Update[]; used: boolean } {
  if (!copy || copy.length !== items.length) return { items, used: false }
  const out: Update[] = []
  for (let i = 0; i < items.length; i++) {
    const c = copy[i]
    const ok =
      c && c.id === items[i].id && typeof c.headline === 'string' && typeof c.line === 'string' &&
      c.headline.length > 0 && c.headline.length <= HEADLINE_MAX && c.line.length > 0 && c.line.length <= LINE_MAX
    if (!ok) return { items, used: false }
    out.push({ ...items[i], headline: c.headline, blurb: c.line })
  }
  return { items: out, used: true }
}

/** Asks the server (Amazon Bedrock) to write the script. Returns null on any failure: the curated text is used then. */
export async function fetchCopy(ids: string[], onTrace?: (t: Trace) => void): Promise<CopyItem[] | null> {
  try {
    const { data } = await backend().auth.getSession()
    const token = data?.session?.access_token
    if (!token) return null
    const res = await fetch('/api/cm', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ updateIds: ids }),
      signal: AbortSignal.timeout(8000),
    })
    const json = await res.json().catch(() => null)
    if (json?.trace) onTrace?.(json.trace)
    if (!res.ok) return null
    return Array.isArray(json?.items) ? json.items : null
  } catch (e) {
    onTrace?.({ error: e instanceof Error ? e.name : 'Error' })
    return null
  }
}
