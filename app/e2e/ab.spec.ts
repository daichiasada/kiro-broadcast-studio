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

test('B homes: each home opens its living room by click and keyboard, with a TV and its Kiro inside, and Escape returns focus', async ({ page }) => {
  await stubAb(page)
  await page.goto('/?ui=b')
  await expect(page.locator('svg[data-city-map]')).toBeVisible()
  for (const n of [1, 2, 3]) {
    const id = `home${n}`
    const home = page.locator(`[data-building="${id}"]`)
    await expect(home).toHaveAttribute('role', 'button')
    await expect(home).toHaveAttribute('aria-label', `Home ${n}, open the living room`)
    await expect(home).toHaveAttribute('aria-expanded', 'false')
    if (n === 2) { await home.focus(); await page.keyboard.press('Enter') } else {
      // A Kiro stands in the window, so click a point of the house that the house itself receives.
      const pt = await page.evaluate((hid) => {
        const g = document.querySelector(`[data-building="${hid}"]`)!
        const r = g.getBoundingClientRect()
        for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) {
          const x = r.x + (r.width * (i + 0.5)) / 20
          const y = r.y + (r.height * (j + 0.5)) / 20
          if (document.elementFromPoint(x, y)?.closest('[data-building]') === g) return { x, y }
        }
        return null
      }, id)
      expect(pt, 'a clickable point on the house').toBeTruthy()
      await page.mouse.click(pt!.x, pt!.y)
    }
    const cut = page.locator(`svg[data-city-cutaway="${id}"]`)
    await expect(cut).toBeVisible()
    await expect(page.locator('svg[data-city-map]')).toHaveCount(0)
    const room = await cut.locator(`[data-floor="${id}"]`).boundingBox()
    const tv = await cut.locator(`[data-tv="${id}"]`).boundingBox()
    const kiro = await cut.locator('[data-kiro]').first().boundingBox()
    expect(room && tv && kiro).toBeTruthy()
    const within = (b: { x: number; y: number; width: number; height: number }) => b.x >= room!.x - 1 && b.y >= room!.y - 1 && b.x + b.width <= room!.x + room!.width + 1 && b.y + b.height <= room!.y + room!.height + 1
    expect(within(tv!), 'TV inside the room').toBe(true)
    expect(within(kiro!), 'Kiro inside the room').toBe(true)
    await expect(cut.locator(`[data-tv="${id}"]`)).toHaveAttribute('data-tv-state', /show|cm|standby|news/)
    await expect(page.locator('[data-back-to-town]')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.locator('svg[data-city-map]')).toBeVisible()
    await expect(home).toBeFocused()
  }
})

test('B cloud: the cloud Kiro stands on the cloud deck', async ({ page }) => {
  await stubAb(page)
  await page.goto('/?ui=b')
  const deck = await page.locator('[data-cloud-deck]').boundingBox()
  const k = await page.locator('[data-kiro="engineer"]').boundingBox()
  expect(deck && k).toBeTruthy()
  expect(k!.x).toBeGreaterThanOrEqual(deck!.x)
  expect(k!.x + k!.width).toBeLessThanOrEqual(deck!.x + deck!.width)
  expect(k!.y + k!.height).toBeLessThanOrEqual(deck!.y + deck!.height)
})
