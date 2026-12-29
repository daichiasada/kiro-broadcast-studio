import { describe, expect, it } from 'vitest'
import { OFFICIAL_HOSTS } from './programs'
import { SERVICES, serviceById, serviceTiles } from './awsServices'

const base = { beacon: { state: 'clear' as const, text: 'All clear in Tokyo' }, lastSource: null, factory: { state: 'off' as const, sub: 'Checking...' } }
const tile = (t: ReturnType<typeof serviceTiles>, id: string) => t.find((x) => x.id === id)!

describe('SERVICES', () => {
  it('lists the 7 services the app uses, once each', () => {
    expect(SERVICES.map((s) => s.id)).toEqual(['amplify', 'postgres', 'auth', 'bedrock', 'health', 'kiro', 'factory'])
    expect(new Set(SERVICES.map((s) => s.id)).size).toBe(SERVICES.length)
  })
  it('links to official documentation only', () => {
    for (const s of SERVICES) {
      expect(s.docUrl.startsWith('https://'), s.id).toBe(true)
      expect(OFFICIAL_HOSTS, s.id).toContain(new URL(s.docUrl).hostname)
    }
  })
  it('explains what, and where you can see it', () => {
    for (const s of SERVICES) {
      expect(s.what.length, s.id).toBeGreaterThan(20)
      expect(s.where.length, s.id).toBeGreaterThan(10)
    }
    expect(serviceById('kiro')?.buildTool).toBe(true)
    expect(serviceById('nope')).toBeUndefined()
  })
  it('says honestly that local runs use Docker or fixed lines', () => {
    expect(serviceById('postgres')!.what).toMatch(/Docker/)
    expect(serviceById('bedrock')!.what).toMatch(/fixed lines/)
  })
})

describe('serviceTiles', () => {
  it('has one tile per service, in the same order', () => {
    expect(serviceTiles(base).map((t) => t.id)).toEqual(SERVICES.map((s) => s.id))
  })
  it('is honest about Bedrock', () => {
    expect(tile(serviceTiles(base), 'bedrock')).toMatchObject({ sub: 'Not used yet', state: 'off' })
    expect(tile(serviceTiles({ ...base, lastSource: 'fallback' }), 'bedrock')).toMatchObject({ sub: 'Offline replies', state: 'warn' })
    expect(tile(serviceTiles({ ...base, lastSource: 'bedrock' }), 'bedrock')).toMatchObject({ sub: 'Live replies', state: 'on' })
  })
  it('shows each AWS Health state', () => {
    const h = (state: 'clear' | 'elsewhere' | 'alert' | 'offline' | 'checking') =>
      tile(serviceTiles({ ...base, beacon: { state, text: 't' } }), 'health').state
    expect([h('clear'), h('elsewhere'), h('alert'), h('offline'), h('checking')]).toEqual(['on', 'warn', 'alert', 'off', 'off'])
  })
  it('puts the factory state in words on its tile', () => {
    const f = (state: 'on' | 'warn' | 'off', sub: string) => tile(serviceTiles({ ...base, factory: { state, sub } }), 'factory')
    expect(f('on', 'Working')).toMatchObject({ name: 'Factory', sub: 'Working', state: 'on' })
    expect(tile(serviceTiles(base), 'factory').sub).toBe('Checking...')
  })
})
