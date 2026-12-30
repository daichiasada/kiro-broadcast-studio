import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import programs from '../shared/programs.json' with { type: 'json' }
import sample from '../test/folktale-sample.json' with { type: 'json' }
import { mergeFolktale } from './add-folktale-program.mjs'

const m = () => structuredClone(sample)
const doc = () => structuredClone(programs)

describe('mergeFolktale', () => {
  it('appends a valid manifest and names Aozora Bunko in the note', () => {
    const { doc: out, replaced } = mergeFolktale(doc(), m())
    expect(replaced).toBe(false)
    expect(out.programs).toHaveLength(programs.programs.length + 1)
    expect(out.programs.at(-1).id).toBe('f-628')
    expect(out.note).toMatch(/Aozora Bunko/)
    expect(out.note).toMatch(/official/i)
  })
  it('replaces the same id instead of duplicating it', () => {
    const once = mergeFolktale(doc(), m()).doc
    const changed = { ...m(), summary: 'new summary' }
    const { doc: twice, replaced } = mergeFolktale(once, changed)
    expect(replaced).toBe(true)
    expect(twice.programs.filter((p) => p.id === 'f-628')).toHaveLength(1)
    expect(twice.programs.find((p) => p.id === 'f-628').summary).toBe('new summary')
  })
  it('does not touch the input document', () => {
    const d = doc()
    mergeFolktale(d, m())
    expect(d.programs).toHaveLength(programs.programs.length)
  })
  it('rejects invalid manifests', () => {
    const bad = [
      { ...m(), kind: 'video' },
      { ...m(), parts: [] },
      { ...m(), parts: [{ ...m().parts[0], videoKey: 'https://evil.example/a.mp4' }] },
      { ...m(), parts: [{ ...m().parts[0], seconds: 5000 }] },
      { ...m(), characters: [] },
      { ...m(), id: 'f-999' },
      { ...m(), source: { ...m().source, name: 'Elsewhere' } },
      { ...m(), credits: 'by someone' },
    ]
    for (const b of bad) expect(() => mergeFolktale(doc(), b)).toThrow()
  })
})

describe('command line', () => {
  const script = new URL('./add-folktale-program.mjs', import.meta.url).pathname
  it('validates and reports without writing on --dry-run', () => {
    const dir = mkdtempSync(join(tmpdir(), 'folktale-'))
    const file = join(dir, 'manifest.json')
    writeFileSync(file, JSON.stringify(m()))
    const before = readFileSync(new URL('../shared/programs.json', import.meta.url), 'utf8')
    const out = execFileSync('node', [script, file, '--dry-run'], { encoding: 'utf8' })
    expect(out).toMatch(/Would add f-628/)
    expect(readFileSync(new URL('../shared/programs.json', import.meta.url), 'utf8')).toBe(before)
  })
  it('exits 1 on an invalid manifest and 2 without arguments', () => {
    const dir = mkdtempSync(join(tmpdir(), 'folktale-'))
    const file = join(dir, 'manifest.json')
    writeFileSync(file, JSON.stringify({ ...m(), parts: [] }))
    expect(spawnSync('node', [script, file, '--dry-run'], { encoding: 'utf8' }).status).toBe(1)
    expect(spawnSync('node', [script], { encoding: 'utf8' }).status).toBe(2)
  })
})
