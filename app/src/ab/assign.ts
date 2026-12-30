export type Variant = 'a' | 'b'

export const ID_KEY = 'kbs.ab.id'
export const VARIANT_KEY = 'kbs.ab.variant'

export interface KV {
  getItem(k: string): string | null
  setItem(k: string, v: string): void
}

/** FNV-1a over the id, parity of the result. Stable and close to 50/50 for random ids. */
export function hashParity(id: string): Variant {
  let h = 0x811c9dc5
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  // Use a high bit: the low bit of FNV-1a on hex text is weakly mixed.
  return ((h ^ (h >>> 15)) & 1) === 0 ? 'a' : 'b'
}

/** 16 random hex chars. Unrelated to the guest email or user id. */
export function randomId(bytes: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  return Array.from(bytes(8), (b) => b.toString(16).padStart(2, '0')).join('')
}

export function parseUi(search: string): Variant | null {
  const v = new URLSearchParams(search).get('ui')?.toLowerCase()
  return v === 'a' || v === 'b' ? v : null
}

const isVariant = (v: string | null): v is Variant => v === 'a' || v === 'b'
const isId = (v: string | null): v is string => !!v && /^[0-9a-f]{16}$/.test(v)

function safe<T>(f: () => T): T | null {
  try {
    return f()
  } catch {
    return null
  }
}

export interface Resolved {
  variant: Variant
  anon: string
}

/** ?ui= wins and is persisted; else the stored variant; else a hash split of the anonymous id. Storage may throw. */
export function resolveVariant({ search, storage, random = randomId }: { search: string; storage: KV | null; random?: () => string }): Resolved {
  const stored = storage ? safe(() => storage.getItem(ID_KEY)) : null
  const anon = isId(stored) ? stored : random()
  if (storage && stored !== anon) safe(() => storage.setItem(ID_KEY, anon))
  const forced = parseUi(search)
  const saved = storage ? safe(() => storage.getItem(VARIANT_KEY)) : null
  const variant: Variant = forced ?? (isVariant(saved) ? saved : hashParity(anon))
  if (storage && saved !== variant) safe(() => storage.setItem(VARIANT_KEY, variant))
  return { variant, anon }
}

export function setStoredVariant(storage: KV | null, v: Variant): void {
  if (storage) safe(() => storage.setItem(VARIANT_KEY, v))
}

export function browserStorage(): KV | null {
  return safe(() => window.localStorage)
}
