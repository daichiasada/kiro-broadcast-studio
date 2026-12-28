import { expect, test, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

/**
 * Screen capture for the before/after screenshots of a UI pull request (issue #33).
 * It is NOT part of the normal suite: without CAPTURE_DIR every test is skipped.
 * The pr-screenshots workflow runs it twice with the same steps: against production (before)
 * and against the PR preview (after).
 *
 *   CAPTURE_DIR=capture-out/after E2E_BASE_URL=https://... npx playwright test e2e/capture.spec.ts
 *   CAPTURE_ONLY=town,kiro-info limits the screens (an unknown id fails the run).
 */

const VIEWPORTS = [
  { id: '1440x900', width: 1440, height: 900 },
  { id: '390x844', width: 390, height: 844 },
] as const

/**
 * The screens to capture. Tasks add or change entries here (one id, one set of steps).
 * `prepare` brings the page to the state to shoot and must fail loudly if an element is missing.
 * The same code runs before and after, so the selectors accept the old and the new markup.
 */
const SCREENS: { id: string; prepare: (page: Page) => Promise<void> }[] = [
  {
    // The whole town after the station started.
    id: 'town',
    prepare: async (page) => {
      await expect(townLocator(page), 'the town map is not visible').toBeVisible()
    },
  },
  {
    // The Amazon Bedrock tile in the cloud, open on its explanation.
    id: 'cloud-tile',
    prepare: async (page) => {
      // Tiles animate forever, so a normal click never sees them as stable: force it.
      await page.locator('.svc-tile[aria-label^="Amazon Bedrock"]').click({ force: true })
      await expect(page.getByRole('link', { name: 'Official documentation' }), 'the Amazon Bedrock info is not visible').toBeVisible()
    },
  },
  {
    // The info of one Kiro (Programming Kiro).
    id: 'kiro-info',
    prepare: async (page) => {
      await page.locator('[data-kiro="producer"]').click({ force: true })
      await expect(page.getByRole('heading', { name: 'Programming Kiro' }), 'the Programming Kiro info is not visible').toBeVisible()
    },
  },
]

/** The town map: `svg[data-town]` today, the older "Four buildings" picture on production before Kiro Town. */
function townLocator(page: Page) {
  return page.locator('svg[data-town], svg[role="img"][aria-label^="Four buildings"]').first()
}

const dir = process.env.CAPTURE_DIR
const only = (process.env.CAPTURE_ONLY ?? '').split(',').map((s) => s.trim()).filter(Boolean)
if (dir) {
  const unknown = only.filter((id) => !SCREENS.some((s) => s.id === id))
  if (unknown.length) throw new Error(`CAPTURE_ONLY has unknown screen id(s): ${unknown.join(', ')}. Known: ${SCREENS.map((s) => s.id).join(', ')}`)
}
const screens = only.length ? SCREENS.filter((s) => only.includes(s.id)) : SCREENS

for (const vp of VIEWPORTS) {
  test.describe(`capture ${vp.id}`, () => {
    test.skip(!dir, 'Set CAPTURE_DIR to capture screens')
    test.use({ viewport: { width: vp.width, height: vp.height }, reducedMotion: 'reduce' })

    for (const screen of screens) {
      test(screen.id, async ({ page }) => {
        await page.goto('/')
        await expect(townLocator(page), 'the town map did not load').toBeVisible()
        // The production company delivers the first program on its own, then the station puts it on air.
        await expect(page.getByRole('button', { name: /Skip to the next (program|break)/ }), 'the station did not start').toBeVisible({ timeout: 45_000 })
        await screen.prepare(page)
        // Settle: let transitions end, then shoot only the viewport (bounded file size).
        await page.waitForTimeout(1_000)
        const outDir = path.resolve(dir ?? '.')
        mkdirSync(outDir, { recursive: true })
        await page.screenshot({
          path: path.join(outDir, `${vp.id}-${screen.id}.png`),
          animations: 'disabled',
          caret: 'hide',
          mask: [page.locator('iframe')],
        })
      })
    }
  })
}
