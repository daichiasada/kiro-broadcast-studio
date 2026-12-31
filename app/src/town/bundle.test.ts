import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

// R16.29: the town is plain SVG and CSS with no new dependency, and the JS grows by 21.5 kB gzip or less (lowered from 35 kB after #74 measured 175,040 bytes).
// Baseline: 163,553 bytes (all dist/assets/*.js summed, gzip -9) measured before task 3i.4,
// recorded in .kiro/specs/mvp-broadcast-studio/review-notes.md (section 2, "JS size").
const BASELINE_GZIP_BYTES = 163_553
const LIMIT_BYTES = 21_500
// Variant B (the city UI, #177) is a React.lazy chunk (src/variantB/CityShell.tsx). Variant A visitors never download it, so the
// +21.5 kB limit above applies to every other JS file (entry plus shared chunks) and is NOT raised. The B chunk has its own cap:
// measured about 7.4 kB gzip when added, capped at 12 kB to leave headroom for polish without letting it grow unnoticed.
// Raised to 16,700 in #192 (city content: buildings, homes with TVs, racks, every Kiro, travellers): measured 15,196 bytes gzip plus
// about 1.5 kB. The owner said limits may be raised (「上限を上げてもYOI」). The entry limit for variant A is unchanged.
// Raised to 22,200 in #177 (B room cutaway, R11: room boxes, furniture, floor spots): the cloud deck left 16.54 kB, the cutaway
// measured 21,927 bytes gzip, so the cap is the measured size plus about 270 bytes. The entry limit for variant A is unchanged.
// Raised to 22,600 in #177 (Kiros inside their rooms, R12: openings in the map buildings, larger Kiros): measured 22,315 bytes gzip,
// so the cap is the measured size plus about 285 bytes. The entry limit for variant A is unchanged.
// Raised to 23,150 in #177 (homes open their living room, cloud Kiro on the deck): measured 22,864 bytes gzip, so the cap is the
// measured size plus about 285 bytes. The entry limit for variant A is unchanged (A's code is not touched).
const B_CHUNK_LIMIT_BYTES = 23_150
const B_CHUNK_SOURCE = 'src/variantB/CityShell.tsx'

// Dependency lists at the end of R16 (review-notes section 2: no change since 0177e87^).
// Adding a package fails this test; update the list only with a reviewed reason.
const DEPENDENCIES = [
  '@aws-amplifygen3/auth-js',
  '@aws-amplifygen3/backend-client-js',
  '@aws-amplifygen3/db-js',
  '@aws-amplifygen3/postgrest-js',
  '@aws-sdk/client-bedrock-runtime',
  '@aws-sdk/client-s3',
  '@aws-sdk/s3-request-presigner',
  '@hono/node-server',
  'hono',
  'react',
  'react-dom',
]
const DEV_DEPENDENCIES = [
  '@aws-amplifygen3/adapter-nodejs',
  '@playwright/test',
  '@tailwindcss/vite',
  '@types/node',
  '@types/react',
  '@types/react-dom',
  '@vitejs/plugin-react',
  'oxlint',
  'tailwindcss',
  'typescript',
  'vite',
  'vitest',
]

const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
  dependencies: Record<string, string>
  devDependencies: Record<string, string>
}

describe('dependencies (R16.29)', () => {
  it('adds no runtime dependency', () => {
    expect(Object.keys(pkg.dependencies).sort()).toEqual([...DEPENDENCIES].sort())
  })
  it('adds no dev dependency', () => {
    expect(Object.keys(pkg.devDependencies).sort()).toEqual([...DEV_DEPENDENCIES].sort())
  })
})

describe('production JS size (R16.29)', () => {
  // `npm run check` builds after the tests, so a fresh CI checkout has no dist/. The test then builds the
  // app into a temporary folder itself, so the limit is enforced in CI and never skipped. A local dist/ is
  // not reused, because it can be stale.
  it('keeps the variant A set within 21.5 kB gzip of the baseline and the variant B chunk within its own cap', () => {
    const root = fileURLToPath(new URL('../../', import.meta.url))
    const out = mkdtempSync(join(tmpdir(), 'bundle-size-'))
    try {
      execFileSync('npx', ['vite', 'build', '--mode', 'production', '--outDir', out, '--emptyOutDir', '--manifest'], {
        cwd: root,
        stdio: 'pipe',
        // vitest sets NODE_ENV=test, which would build development React; measure the production build.
        env: { ...process.env, NODE_ENV: 'production' },
      })
      const dir = join(out, 'assets')
      const manifest = JSON.parse(readFileSync(join(out, '.vite', 'manifest.json'), 'utf8')) as Record<string, { file: string }>
      const bFile = manifest[B_CHUNK_SOURCE]?.file
      expect(bFile, `manifest entry for ${B_CHUNK_SOURCE}`).toBeTruthy()
      const files = readdirSync(dir).filter((n) => n.endsWith('.js'))
      expect(files.length, 'built JS files').toBeGreaterThan(0)
      expect(files, 'variant B chunk is a separate file').toContain(String(bFile).replace(/^assets\//, ''))
      const gz = (n: string) => gzipSync(readFileSync(join(dir, n)), { level: 9 }).length
      const bName = String(bFile).replace(/^assets\//, '')
      const aTotal = files.filter((n) => n !== bName).reduce((sum, n) => sum + gz(n), 0)
      expect(aTotal, 'entry and variant A chunks').toBeLessThanOrEqual(BASELINE_GZIP_BYTES + LIMIT_BYTES)
      expect(gz(bName), 'variant B chunk').toBeLessThanOrEqual(B_CHUNK_LIMIT_BYTES)
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  }, 180_000)
})
