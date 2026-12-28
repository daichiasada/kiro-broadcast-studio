import { describe, expect, it } from 'vitest'
import raw from '../shared/programs.json'
import updates from '../shared/updates.json'
import { OFFICIAL_HOSTS, PROGRAMS, embedUrl, formatTime, programAt, sceneIndexAt, upcoming } from './programs'

const host = (u: string) => new URL(u).hostname

describe('programs', () => {
  it('are 5 to 15 minutes long', () => {
    for (const p of PROGRAMS) {
      expect(p.seconds, p.id).toBeGreaterThanOrEqual(5 * 60)
      expect(p.seconds, p.id).toBeLessThanOrEqual(15 * 60)
    }
  })
  it('use official sources only (no personal blogs)', () => {
    const urls = [
      ...PROGRAMS.map((p) => p.source.url),
      ...(updates.items as { source: string }[]).map((u) => u.source),
    ]
    for (const u of urls) {
      expect(u.startsWith('https://'), u).toBe(true)
      expect(OFFICIAL_HOSTS, u).toContain(host(u))
    }
  })
  it('have what each kind needs', () => {
    for (const p of PROGRAMS) {
      if (p.kind === 'video') expect(p.youtubeId, p.id).toMatch(/^[A-Za-z0-9_-]{11}$/)
      else {
        expect(p.scenes?.length ?? 0, p.id).toBeGreaterThanOrEqual(4)
        expect(p.seconds, p.id).toBe(p.scenes!.length * p.sceneSeconds!)
      }
    }
  })
  it('mixes videos and articles, alternating', () => {
    const kinds = PROGRAMS.map((p) => p.kind)
    expect(new Set(kinds)).toEqual(new Set(['video', 'article']))
    for (let i = 1; i < kinds.length; i++) expect(kinds[i]).not.toBe(kinds[i - 1])
  })
  it('has unique ids and a note about the policy', () => {
    expect(new Set(PROGRAMS.map((p) => p.id)).size).toBe(PROGRAMS.length)
    expect(raw.note).toMatch(/official/i)
  })
})

describe('helpers', () => {
  it('wraps the schedule around', () => {
    expect(programAt(PROGRAMS.length).id).toBe(PROGRAMS[0].id)
    expect(upcoming(PROGRAMS.length - 1, 2).map((p) => p.id)).toEqual([PROGRAMS[PROGRAMS.length - 1].id, PROGRAMS[0].id])
  })
  it('formats times', () => {
    expect(formatTime(530)).toBe('8:50')
    expect(formatTime(65)).toBe('1:05')
    expect(formatTime(-3)).toBe('0:00')
  })
  it('finds the scene of an article', () => {
    const a = PROGRAMS.find((p) => p.kind === 'article')!
    expect(sceneIndexAt(a, 0)).toBe(0)
    expect(sceneIndexAt(a, a.sceneSeconds! * 1000 + 1)).toBe(1)
    expect(sceneIndexAt(a, 10 * 60 * 60 * 1000)).toBe(a.scenes!.length - 1)
  })
  it('embeds with the privacy-friendly host, muted', () => {
    const u = embedUrl('iOIS1OZLkI0')
    expect(u.startsWith('https://www.youtube-nocookie.com/embed/iOIS1OZLkI0')).toBe(true)
    expect(u).toContain('mute=1')
  })
})
