import { describe, expect, it } from 'vitest'
import raw from '../shared/programs.json'
import updates from '../shared/updates.json'
import sample from '../test/folktale-sample.json'
import { MAX_FOLKTALE_PART_SECONDS, OFFICIAL_HOSTS, PROGRAMS, embedUrl, expandProgram, folktaleCredit, folktaleProblems, formatTime, programAt, sceneIndexAt, upcoming, type RawProgram } from './programs'

const host = (u: string) => new URL(u).hostname

describe('programs', () => {
  it('are 5 to 15 minutes long', () => {
    for (const p of PROGRAMS.filter((x) => x.kind !== 'folktale')) {
      expect(p.seconds, p.id).toBeGreaterThanOrEqual(5 * 60)
      expect(p.seconds, p.id).toBeLessThanOrEqual(15 * 60)
    }
  })
  it('use official sources only (no personal blogs)', () => {
    const urls = [
      ...PROGRAMS.filter((p) => p.kind !== 'folktale').map((p) => p.source.url),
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
      else if (p.kind === 'folktale') expect(p.folktale?.credits, p.id).toMatch(/Aozora Bunko/)
      else {
        expect(p.scenes?.length ?? 0, p.id).toBeGreaterThanOrEqual(4)
        expect(p.seconds, p.id).toBe(p.scenes!.length * p.sceneSeconds!)
      }
    }
  })
  it('mixes videos and articles, alternating', () => {
    const kinds = PROGRAMS.map((p) => p.kind).filter((k) => k !== 'folktale')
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

describe('folktale programs', () => {
  const tale = () => structuredClone(sample) as unknown as RawProgram

  it('accepts the sample manifest', () => {
    expect(folktaleProblems(tale())).toEqual([])
  })
  it('turns each part into its own program with its own seconds', () => {
    const list = expandProgram(tale())
    expect(list.map((p) => p.id)).toEqual(['f-628-p1', 'f-628-p2'])
    expect(list.map((p) => p.seconds)).toEqual([750, 600])
    expect(list.every((p) => p.kind === 'folktale' && p.seconds <= MAX_FOLKTALE_PART_SECONDS)).toBe(true)
    expect(list[1].title).toBe('Gon the Fox (Part 2)')
    expect(list[1].folktale).toMatchObject({ workId: '628', part: 2, partCount: 2, author: 'Niimi Nankichi', authorDeathYear: 1943 })
  })
  it('keeps the id and plain title for a one-part tale', () => {
    const t = tale()
    t.parts = [t.parts![0]]
    t.parts[0].videoKey = 'programs/folktales/628/part-1.mp4'
    const [only] = expandProgram(t)
    expect(only.id).toBe('f-628')
    expect(only.title).toBe('Gon the Fox')
  })
  it('does not carry media keys or the character list into the program', () => {
    const [p] = expandProgram(tale())
    expect(JSON.stringify(p)).not.toMatch(/Key|programs\/folktales/)
  })
  it('shows the author, Aozora Bunko and the AI translation in the credit line', () => {
    const credit = folktaleCredit(expandProgram(tale())[0].folktale!)
    expect(credit).toMatch(/Niimi Nankichi/)
    expect(credit).toMatch(/1943/)
    expect(credit).toMatch(/Aozora Bunko/)
    expect(credit).toMatch(/Translated and narrated by AI/)
  })
  it('rejects bad entries', () => {
    const cases: ((t: RawProgram) => void)[] = [
      (t) => { t.parts = [] },
      (t) => { t.parts![0].seconds = 2000 },
      (t) => { t.parts![0].videoKey = 'https://evil.example/x.mp4' },
      (t) => { t.parts![0].audioKey = 'programs/folktales/999/part-1.mp3' },
      (t) => { t.parts![1].captionsKey = 'programs/folktales/628/part-1.vtt' },
      (t) => { t.parts![0].videoKey = 'programs/folktales/628/../part-1.mp4' },
      (t) => { t.characters = t.characters!.slice(0, 2) },
      (t) => { t.credits = 'by someone' },
      (t) => { t.source.name = 'Elsewhere' },
      (t) => { t.youtubeId = 'abcdefghijk' },
    ]
    for (const mutate of cases) {
      const t = tale()
      mutate(t)
      expect(folktaleProblems(t).length).toBeGreaterThan(0)
    }
  })
})
