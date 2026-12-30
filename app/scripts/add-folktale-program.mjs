// Adds a generated folktale to shared/programs.json. The owner runs it after a job finished and the media is in S3.
// Usage (from app/): node scripts/add-folktale-program.mjs path/to/manifest.json [--dry-run]
// The manifest is the file the generator wrote to programs/folktales/<work id>/manifest.json (download it first).
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { ALLOWED_WORK_IDS, manifestProblems } from '../server/folktales.mjs'

const PROGRAMS_URL = new URL('../shared/programs.json', import.meta.url)
const NOTE_ADDITION = ' Folktale programs are public domain works from Aozora Bunko (the one non-official source), translated and narrated by AI, with a credit line.'

/** Returns { doc, replaced } with the entry added or replaced. Throws with every problem when the manifest is invalid. */
export function mergeFolktale(doc, manifest) {
  const problems = manifestProblems(manifest)
  if (problems.length) throw new Error(`Invalid manifest: ${problems.join('; ')}`)
  const workId = manifest.id.slice(2)
  if (!ALLOWED_WORK_IDS.includes(workId)) throw new Error(`Work ${workId} is not in the pinned allow-list`)
  if (!/Aozora Bunko/.test(manifest.credits)) throw new Error('Invalid manifest: credits must name Aozora Bunko')
  if (!Array.isArray(doc?.programs)) throw new Error('programs.json has no programs array')
  const i = doc.programs.findIndex((p) => p.id === manifest.id)
  if (i >= 0 && doc.programs[i].kind !== 'folktale') throw new Error(`Id ${manifest.id} belongs to another kind`)
  const programs = i >= 0 ? doc.programs.map((p, j) => (j === i ? manifest : p)) : [...doc.programs, manifest]
  const note = /Aozora/.test(doc.note ?? '') ? doc.note : `${doc.note ?? ''}${NOTE_ADDITION}`
  return { doc: { ...doc, note, programs }, replaced: i >= 0 }
}

function main(argv) {
  const args = argv.filter((a) => !a.startsWith('--'))
  if (args.length !== 1) {
    console.error('Usage: node scripts/add-folktale-program.mjs <manifest.json> [--dry-run]')
    return 2
  }
  try {
    const manifest = JSON.parse(readFileSync(args[0], 'utf8'))
    const { doc, replaced } = mergeFolktale(JSON.parse(readFileSync(PROGRAMS_URL, 'utf8')), manifest)
    if (!argv.includes('--dry-run')) writeFileSync(PROGRAMS_URL, `${JSON.stringify(doc, null, 2)}\n`)
    console.log(`${argv.includes('--dry-run') ? 'Would ' : ''}${replaced ? 'replace' : 'add'} ${manifest.id} (${manifest.parts.length} part(s)).`)
    console.log('Check that every key in the manifest exists in S3 before you deploy.')
    return 0
  } catch (e) {
    console.error(e.message)
    return 1
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)))
