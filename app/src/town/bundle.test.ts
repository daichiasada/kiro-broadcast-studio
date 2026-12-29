import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

// R16.29: the town is plain SVG and CSS with no new dependency, and the JS grows by 15 kB gzip or less.
// Baseline: 163,553 bytes (all dist/assets/*.js summed, gzip -9) measured before task 3i.4,
// recorded in .kiro/specs/mvp-broadcast-studio/review-notes.md (section 2, "JS size").
const BASELINE_GZIP_BYTES = 163_553
const LIMIT_BYTES = 15_000

// Dependency lists at the end of R16 (review-notes section 2: no change since 0177e87^).
// Adding a package fails this test; update the list only with a reviewed reason.
const DEPENDENCIES = [
  '@aws-amplifygen3/auth-js',
  '@aws-amplifygen3/backend-client-js',
  '@aws-amplifygen3/db-js',
  '@aws-amplifygen3/postgrest-js',
  '@aws-sdk/client-bedrock-runtime',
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
  const assets = new URL('../../dist/assets/', import.meta.url)
  // dist/ exists only after `npm run build`; `npm run check` builds after the tests, so this runs on the previous build.
  it.skipIf(!existsSync(assets))('grows by 15 kB gzip or less over the recorded baseline', () => {
    const total = readdirSync(assets)
      .filter((n) => n.endsWith('.js'))
      .reduce((sum, n) => sum + gzipSync(readFileSync(new URL(n, assets)), { level: 9 }).length, 0)
    expect(total).toBeLessThanOrEqual(BASELINE_GZIP_BYTES + LIMIT_BYTES)
  })
})
