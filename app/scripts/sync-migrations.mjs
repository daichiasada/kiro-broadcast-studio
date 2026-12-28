// Amplify's Git deployments read migrations/ from the REPOSITORY ROOT, even when the app root directory is app/
// (found by experiment, 2026-12-28; the docs do not say). Local development and CLI deploys read app/migrations.
// So app/migrations is the source of truth and ../migrations is a mirror. This script keeps them identical.
//   node scripts/sync-migrations.mjs          copy app/migrations -> ../migrations (and delete extras)
//   node scripts/sync-migrations.mjs --check  exit 1 if they differ (used by npm run check and CI)
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const source = join(here, '..', 'migrations')
const mirror = join(here, '..', '..', 'migrations')
const list = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => !f.startsWith('.')).sort() : [])
const same = (a, b) => readFileSync(a).equals(readFileSync(b))

const src = list(source)
const dst = list(mirror)
const problems = [
  ...src.filter((f) => !dst.includes(f)).map((f) => `missing in ../migrations: ${f}`),
  ...dst.filter((f) => !src.includes(f)).map((f) => `extra in ../migrations: ${f}`),
  ...src.filter((f) => dst.includes(f) && !same(join(source, f), join(mirror, f))).map((f) => `differs: ${f}`),
]

if (process.argv.includes('--check')) {
  if (problems.length) {
    console.error('migrations/ (repo root) is out of sync with app/migrations. Run: npm run migrations:sync\n' + problems.map((p) => '  ' + p).join('\n'))
    process.exit(1)
  }
  console.log(`ok   migrations in sync (${src.length} files)`)
} else {
  mkdirSync(mirror, { recursive: true })
  for (const f of dst.filter((f) => !src.includes(f))) rmSync(join(mirror, f))
  for (const f of src) copyFileSync(join(source, f), join(mirror, f))
  console.log(`ok   copied ${src.length} files to ../migrations (${problems.length} changes)`)
}
