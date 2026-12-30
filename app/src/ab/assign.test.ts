import { describe, expect, it } from 'vitest'
import { hashParity, parseUi, randomId, resolveVariant, setStoredVariant, type KV } from './assign'

const mem = (init: Record<string, string> = {}): KV & { m: Record<string, string> } => {
  const m = { ...init }
  return { m, getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v } }
}
const broken: KV = { getItem: () => { throw new Error('denied') }, setItem: () => { throw new Error('denied') } }

describe('assignment', () => {
  it('is stable across reloads', () => {
    const s = mem()
    const first = resolveVariant({ search: '', storage: s })
    for (let i = 0; i < 5; i++) expect(resolveVariant({ search: '', storage: s })).toEqual(first)
    expect(first.anon).toMatch(/^[0-9a-f]{16}$/)
  })
  it('splits about 50/50 over random ids', () => {
    let b = 0
    const n = 4000
    for (let i = 0; i < n; i++) if (hashParity(randomId()) === 'b') b++
    expect(b / n).toBeGreaterThan(0.45)
    expect(b / n).toBeLessThan(0.55)
  })
  it('?ui forces the variant, case-insensitive, and persists', () => {
    const s = mem()
    expect(resolveVariant({ search: '?ui=B', storage: s }).variant).toBe('b')
    expect(resolveVariant({ search: '', storage: s }).variant).toBe('b')
    expect(resolveVariant({ search: '?ui=a', storage: s }).variant).toBe('a')
    expect(resolveVariant({ search: '', storage: s }).variant).toBe('a')
  })
  it('ignores an invalid ?ui value', () => {
    expect(parseUi('?ui=c')).toBeNull()
    expect(parseUi('')).toBeNull()
  })
  it('works when storage throws or is missing', () => {
    expect(resolveVariant({ search: '', storage: broken, random: () => '0123456789abcdef' }).variant).toBe(hashParity('0123456789abcdef'))
    expect(resolveVariant({ search: '?ui=b', storage: broken }).variant).toBe('b')
    expect(resolveVariant({ search: '', storage: null }).anon).toMatch(/^[0-9a-f]{16}$/)
    expect(() => setStoredVariant(broken, 'b')).not.toThrow()
  })
  it('replaces a corrupt stored id', () => {
    const s = mem({ 'kbs.ab.id': 'x@example.com' })
    expect(resolveVariant({ search: '', storage: s }).anon).toMatch(/^[0-9a-f]{16}$/)
  })
})
