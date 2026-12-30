import { expect, test, type Page } from '@playwright/test'

/** A/B test (issue #177). Needs the local stack like the other specs; not run in CI. `/api/ab` is stubbed so no log line is written. */
interface AbBody { anon: string; variant: 'a' | 'b'; event: string; detail?: string; tbucket?: number; vw?: string }

async function stubAb(page: Page) {
  const bodies: AbBody[] = []
  await page.route('**/api/ab', async (route) => {
    bodies.push(route.request().postDataJSON() as AbBody)
    await route.fulfill({ json: {} })
  })
  return bodies
}

const isB = (page: Page) => page.locator('.city[data-variant="b"]')

test('?ui=a shows the classic layout and no city chrome', async ({ page }) => {
  await stubAb(page)
  await page.goto('/?ui=a')
  await expect(page.getByRole('img', { name: /^Kiro Town/ })).toBeVisible()
  await expect(isB(page)).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('kbs.ab.variant'))).toBe('a')
})

test('?ui=b shows the city layout and the choice survives a reload without the parameter', async ({ page }) => {
  await stubAb(page)
  await page.goto('/?ui=B')
  await expect(isB(page)).toBeVisible()
  await expect(page.getByRole('group', { name: 'Map zoom' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('kbs.ab.variant'))).toBe('b')
  await page.goto('/')
  await expect(isB(page)).toBeVisible()
  await page.reload()
  await expect(isB(page)).toBeVisible()
})

test('the footer switch changes the design and is remembered', async ({ page }) => {
  await stubAb(page)
  await page.goto('/?ui=a')
  await expect(isB(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Design B' }).click()
  await expect(isB(page)).toBeVisible()
  await page.reload()
  await expect(isB(page)).toBeVisible()
  await page.getByRole('button', { name: 'Design A' }).click()
  await expect(isB(page)).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('kbs.ab.variant'))).toBe('a')
})

test('POST /api/ab carries the variant in the body', async ({ page }) => {
  const bodies = await stubAb(page)
  await page.goto('/?ui=b')
  await expect(isB(page)).toBeVisible()
  await expect.poll(() => bodies.some((b) => b.event === 'exposure' && b.variant === 'b')).toBe(true)
  for (const b of bodies) {
    expect(['a', 'b']).toContain(b.variant)
    expect(b.anon).toMatch(/^[0-9a-f]{16}$/)
  }
  await page.getByRole('button', { name: 'Design A' }).click()
  await expect.poll(() => bodies.some((b) => b.event === 'switch_variant' && b.detail === 'b:a')).toBe(true)
})

test('B city map: buildings, Kiros and racks are reachable, and the cutaway round trip keeps focus', async ({ page }) => {
  await stubAb(page)
  await page.goto('/?ui=b')
  await expect(page.locator('svg[data-city-map]')).toBeVisible()
  for (const id of ['agency', 'production', 'station']) await expect(page.locator(`[data-building="${id}"]`)).toHaveAttribute('role', 'button')
  await expect(page.locator('[data-kiro]').first()).toBeAttached()
  await expect(page.locator('.svc-tile').first()).toBeAttached()
  const station = page.locator('[data-building="station"]')
  await station.focus()
  await page.keyboard.press('Enter')
  const back = page.locator('[data-back-to-town]')
  await expect(back).toBeVisible()
  await expect(page.locator('svg[data-city-map]')).toHaveCount(0)
  await expect(back).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('svg[data-city-map]')).toBeVisible()
  await expect(station).toBeFocused()
})
