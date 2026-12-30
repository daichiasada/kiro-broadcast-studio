import { expect, test, type Page } from '@playwright/test'

/** A 502 from the AI routes is the designed fallback (no Bedrock): the app then uses fixed lines. Anything else is a bug. */
const designedFallback = (status: number, path: string) => status === 502 && (path === '/api/react' || path === '/api/cm')

/** Fails the test on page errors and on failed app requests (third-party video hosts are ignored). */
function watch(page: Page) {
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('response', (r) => {
    if (r.status() < 400 || /youtube|google|gstatic|ytimg/.test(r.url())) return
    const path = new URL(r.url()).pathname
    if (!designedFallback(r.status(), path)) problems.push(`${r.status()} ${r.request().method()} ${path}`)
  })
  return problems
}

test('guest signs in without a password and the station starts', async ({ page }) => {
  const problems = watch(page)
  await page.goto('/?ui=a')
  await expect(page.getByRole('img', { name: /^Kiro Town/ })).toBeVisible()
  await expect(page.getByRole('alert').filter({ hasText: 'Could not reach' })).toHaveCount(0)
  // The production company delivers the first program on its own, then the station puts it on air.
  await expect(page.getByRole('button', { name: /Skip to the next (program|break)/ })).toBeVisible({ timeout: 45_000 })
  expect(await page.evaluate(() => !!localStorage.getItem('kbs.guest'))).toBe(true)
  // Reload: same guest, no error.
  const guest = await page.evaluate(() => localStorage.getItem('kbs.guest'))
  await page.reload()
  await expect(page.getByRole('img', { name: /^Kiro Town/ })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('kbs.guest'))).toBe(guest)
  expect(problems).toEqual([])
})

test('the cloud shows the AWS services, and a tile explains itself', async ({ page }) => {
  const problems = watch(page)
  await page.goto('/?ui=a')
  for (const name of ['AWS Amplify', 'PostgreSQL 17', 'Better Auth', 'Amazon Bedrock', 'AWS Health', 'Kiro', 'Factory']) {
    await expect(page.locator(`.svc-tile[aria-label^="${name}"]`)).toBeVisible()
  }
  await page.locator('.svc-tile[aria-label^="Amazon Bedrock"]').click({ force: true })
  await expect(page.getByRole('link', { name: 'Official documentation' })).toHaveAttribute('href', /^https:\/\/aws\.amazon\.com\//)
  expect(problems).toEqual([])
})

test('Master Control orders the breaking news drill, then the channel resumes', async ({ page }) => {
  const problems = watch(page)
  await page.goto('/?ui=a')
  await expect(page.getByRole('button', { name: /Skip to the next (program|break)/ })).toBeVisible({ timeout: 45_000 })
  await page.getByRole('button', { name: 'Run a breaking news drill' }).click()
  await expect(page.locator('.bubble', { hasText: 'Passing it to Master Control' })).toBeVisible()
  await expect(page.locator('.bubble', { hasText: 'EMERGENCY! Cut to the news flash now!' })).toBeVisible({ timeout: 5_000 })
  const news = page.getByRole('region', { name: 'Breaking news' })
  await expect(news).toBeVisible({ timeout: 6_000 })
  await expect(news).toContainText('DRILL')
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(page.locator('.bubble', { hasText: 'Handing the channel back to Programming' })).toBeVisible({ timeout: 40_000 })
  await expect(page.getByRole('button', { name: /Skip to the next (program|break)/ })).toBeVisible({ timeout: 15_000 })
  expect(problems).toEqual([])
})

test('Gateway Spike gets speech bubbles (Bedrock or the fixed fallback)', async ({ page }) => {
  const problems = watch(page)
  await page.goto('/?ui=a')
  await expect(page.getByRole('button', { name: 'Gateway Spike' })).toBeEnabled({ timeout: 30_000 })
  await page.getByRole('button', { name: 'Gateway Spike' }).click()
  // The station log lives in the station sheet (R16.15).
  await page.locator('[data-building="station"]').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-sheet="station"] h3:has-text("Station log") ~ ul li').first()).toBeVisible({ timeout: 15_000 })
  await expect(page.locator('.svc-tile[aria-label^="Amazon Bedrock"]')).toHaveAttribute('aria-label', /Live replies|Offline replies/)
  expect(problems).toEqual([])
})
