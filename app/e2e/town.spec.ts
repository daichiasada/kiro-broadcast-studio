import { expect, test, type Page } from '@playwright/test'
import { KIROS } from '../src/catalog'

/** The town panorama (R16.1, R16.2, R16.7, R16.23, R16.9). */
const town = (page: Page) => page.locator('svg[data-town]')

test.use({ viewport: { width: 1440, height: 900 } })

test('the town has streets, three buildings, three houses with antennas, a tower and the sign', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('img', { name: /^Kiro Town/ })).toBeVisible()
  await expect(town(page)).toHaveAttribute('role', 'img')
  expect(await page.locator('[data-street]').count()).toBeGreaterThanOrEqual(2)
  for (const id of ['agency', 'production', 'station']) await expect(page.locator(`[data-building="${id}"]`)).toHaveAttribute('role', 'button')
  for (const id of ['home1', 'home2', 'home3']) {
    await expect(page.locator(`[data-house="${id}"]`)).toHaveCount(1)
    await expect(page.locator(`[data-antenna="${id}"]`)).toHaveCount(1)
  }
  await expect(page.locator('[data-tower]')).toHaveCount(1)
  await expect(page.locator('[data-tower]')).toHaveAttribute('data-signal', /^(on|news|off)$/)
  await expect(page.locator('[data-station-sign]')).toHaveText('Kiro World Station')
  await expect(page.locator('[data-station-sign] image')).toHaveCount(0)
  // The station is the widest building and sits in the middle third of the map.
  const box = async (sel: string) => (await page.locator(sel).first().boundingBox())!
  const t = (await town(page).boundingBox())!
  const [a, p, s] = [await box('[data-building="agency"]'), await box('[data-building="production"]'), await box('[data-building="station"]')]
  expect(s.width).toBeGreaterThan(a.width)
  expect(s.width).toBeGreaterThan(p.width)
  const mid = s.x + s.width / 2 - t.x
  expect(mid).toBeGreaterThan(t.width / 3)
  expect(mid).toBeLessThan((t.width * 2) / 3)
  // Every house reads the TV state in words.
  for (const id of ['home1', 'home2', 'home3']) await expect(page.locator(`[data-house="${id}"]`)).toContainText(/SHOW|CM|STANDBY|NEWS/)
  // Every meaningful image has a name.
  for (const name of await page.locator('svg[role="img"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''))) expect(name.trim()).not.toBe('')
})

test('a building is a button that takes keyboard focus', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-building="station"]').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-building="station"]')).toBeFocused()
})

test('every Kiro is drawn once, inside its building or house, with targets of 24 px or more', async ({ page }) => {
  await page.goto('/')
  await expect(town(page)).toBeVisible()
  await expect(page.locator('[data-kiro]')).toHaveCount(KIROS.length)
  const inBox = (k: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }) =>
    k.x >= b.x - 0.5 && k.y >= b.y - 0.5 && k.x + k.width <= b.x + b.width + 0.5 && k.y + k.height <= b.y + b.height + 0.5
  const home = (slug: string, room: string) =>
    room === 'agency' || room === 'production' ? `[data-building="${room}"]`
    : room.startsWith('home') ? `[data-house="${room}"]`
    : room === 'cloud' ? '[data-sky]'
    : '[data-building="station"]'
  for (const k of KIROS) {
    await expect(page.locator(`[data-kiro="${k.slug}"]`), k.slug).toHaveCount(1)
    const kb = (await page.locator(`[data-kiro="${k.slug}"]`).boundingBox())!
    const bb = (await page.locator(home(k.slug, k.homeRoom)).first().boundingBox())!
    expect(inBox(kb, bb), `${k.slug} inside ${k.homeRoom}`).toBe(true)
    expect(kb.width, `${k.slug} width`).toBeGreaterThanOrEqual(24)
    expect(kb.height, `${k.slug} height`).toBeGreaterThanOrEqual(24)
  }
  for (const sel of ['.svc-tile', '[data-building]']) {
    const boxes = await page.locator(sel).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height] }))
    expect(boxes.length).toBeGreaterThan(0)
    for (const [w, h] of boxes) {
      expect(w, sel).toBeGreaterThanOrEqual(24)
      expect(h, sel).toBeGreaterThanOrEqual(24)
    }
  }
})

test('reduced motion: Kiros jump without a transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(town(page)).toBeVisible()
  const durations = await page.locator('.kiro-pos').evaluateAll((els) => els.map((e) => getComputedStyle(e).transitionDuration))
  expect(durations.length).toBe(KIROS.length)
  expect(new Set(durations)).toEqual(new Set(['0s']))
})
