import { expect, test, type Page } from '@playwright/test'
import { KIROS } from '../src/catalog'
import { KIRO_TRADEMARK_NOTICE } from '../src/brand'
import { personaLine } from '../src/persona'

// Kiro personas (R15): props, eyes, habits, ambient bubbles, reduced motion, persona line and footer.
// Kiros and tiles click with { force: true } because their CSS animations never settle (lessons.md).

/** What the page saw since `watchAlive` ran. Filled by a MutationObserver, because a blink lasts only 150 ms. */
interface Seen {
  closed: boolean
  habit: string | null
  ambientMax: number
  ambientAttrs: { ariaLive: string | null; role: string | null } | null
  /** Ambient bubbles seen while `armed` is true (the breaking news window). */
  ambientWhileArmed: number
  /** True from Gateway Kiro's alert bubble until Master Control's all-clear bubble is gone (R15.13). */
  armed: boolean
  /** Set by the test just before it clicks the drill button. */
  waitAlert: boolean
  sawAllClear: boolean
}

async function watchAlive(page: Page) {
  await page.evaluate(() => {
    const seen: Seen = { closed: false, habit: null, ambientMax: 0, ambientAttrs: null, ambientWhileArmed: 0, armed: false, waitAlert: false, sawAllClear: false }
    ;(window as unknown as { __seen: Seen }).__seen = seen
    const look = () => {
      if (document.querySelector('[data-kiro] [data-eyes="closed"]')) seen.closed = true
      const h = document.querySelector('[data-kiro] [data-habit]')
      if (h) seen.habit = h.getAttribute('data-habit')
      const bubbles = [...document.querySelectorAll('.bubble')]
      // The quiet window starts with the alert bubble, in the same DOM snapshot: an ambient bubble must be gone by then.
      if (seen.waitAlert && bubbles.some((b) => b.textContent?.includes('Passing it to Master Control'))) {
        seen.waitAlert = false
        seen.armed = true
      }
      const amb = document.querySelectorAll('[data-ambient]')
      seen.ambientMax = Math.max(seen.ambientMax, amb.length)
      if (amb.length > 0) {
        seen.ambientAttrs = { ariaLive: amb[0].getAttribute('aria-live'), role: amb[0].getAttribute('role') }
        if (seen.armed) seen.ambientWhileArmed += 1
      }
      if (seen.armed) {
        const allClear = bubbles.some((b) => b.textContent?.includes('Handing the channel back'))
        if (allClear) seen.sawAllClear = true
        else if (seen.sawAllClear) seen.armed = false // the quiet window is over
      }
    }
    new MutationObserver(look).observe(document.body, { subtree: true, childList: true, attributes: true })
    setInterval(look, 250) // the poll named in R15.13
    look()
  })
}

const seenNow = (page: Page) => page.evaluate(() => (window as unknown as { __seen: Seen }).__seen)

test('every persona prop is drawn, a Kiro opens by keyboard, and the footer shows the notice', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('img', { name: /Four buildings/ })).toBeVisible()
  for (const k of KIROS) {
    for (const prop of k.persona.props) {
      await expect(page.locator(`[data-kiro="${k.slug}"] [data-prop="${prop}"]`), `${k.slug} ${prop}`).toHaveCount(1)
    }
  }
  await expect(page.getByTestId('trademark-notice')).toHaveText(KIRO_TRADEMARK_NOTICE)

  // Tab until a Kiro has focus, then Enter opens its panel with the persona line.
  let slug: string | null = null
  for (let i = 0; i < 60 && !slug; i++) {
    await page.keyboard.press('Tab')
    slug = await page.evaluate(() => document.activeElement?.getAttribute('data-kiro') ?? null)
  }
  expect(slug, 'Tab reaches a Kiro').not.toBeNull()
  await page.keyboard.press('Enter')
  const k = KIROS.find((x) => x.slug === slug)!
  await expect(page.getByRole('heading', { name: k.name })).toBeVisible()
  await expect(page.getByTestId('persona-line')).toHaveText(personaLine(k))

  // Master Control Kiro by click (R15.18 names it).
  const mc = KIROS.find((x) => x.slug === 'master_control')!
  await page.locator('[data-kiro="master_control"]').click({ force: true })
  await expect(page.getByRole('heading', { name: mc.name })).toBeVisible()
  await expect(page.getByTestId('persona-line')).toHaveText(personaLine(mc))
})

test('Gateway Spike gives Gateway Kiro wide eyes', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Gateway Spike' })).toBeEnabled({ timeout: 30_000 })
  await expect(page.locator('[data-kiro="gateway"] [data-eyes="wide"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Gateway Spike' }).click()
  await expect(page.locator('[data-kiro="gateway"] [data-eyes="wide"]')).toBeVisible({ timeout: 15_000 })
})

test('a blink, a habit and one ambient bubble appear within 40 s', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/')
  await expect(page.getByRole('img', { name: /Four buildings/ })).toBeVisible()
  await watchAlive(page)
  await expect.poll(async () => (await seenNow(page)).closed, { timeout: 10_000 }).toBe(true)
  await expect.poll(async () => (await seenNow(page)).habit, { timeout: 40_000 }).not.toBeNull()
  await expect.poll(async () => (await seenNow(page)).ambientAttrs, { timeout: 40_000 }).not.toBeNull()
  const seen = await seenNow(page)
  // Chatter is not announced: aria-live="off" and no role (R15.16). Event bubbles keep role="status".
  expect(seen.ambientAttrs).toEqual({ ariaLive: 'off', role: null })
  expect(seen.ambientMax).toBe(1)
  // Let it run a little longer: still never two at once.
  await page.waitForTimeout(8_000)
  expect((await seenNow(page)).ambientMax).toBe(1)
})

test('no ambient bubble during the whole breaking news drill', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Run a breaking news drill' })).toBeEnabled({ timeout: 30_000 })
  await watchAlive(page)
  // Start the drill while an ambient bubble is on screen: it must be gone at once (R15.13).
  await expect(page.locator('[data-ambient]')).toHaveCount(1, { timeout: 40_000 })
  // Check and click in one step, so the 5 s bubble cannot run out in between.
  const ambientAtClick = await page.evaluate(() => {
    const shown = document.querySelectorAll('[data-ambient]').length
    ;(window as unknown as { __seen: Seen }).__seen.waitAlert = true
    const btn = [...document.querySelectorAll('button')].find((x) => x.textContent?.includes('Run a breaking news drill'))
    btn?.click()
    return shown
  })
  expect(ambientAtClick).toBe(1)
  await expect.poll(async () => (await seenNow(page)).armed, { timeout: 5_000 }).toBe(true)
  await expect(page.locator('.bubble', { hasText: 'Handing the channel back to Programming' })).toBeVisible({ timeout: 60_000 })
  await expect.poll(async () => (await seenNow(page)).armed, { timeout: 10_000 }).toBe(false)
  const seen = await seenNow(page)
  expect(seen.sawAllClear).toBe(true)
  expect(seen.ambientWhileArmed).toBe(0)
})

test('reduced motion: no blink or habit for 40 s, still one ambient bubble, and the setting applies live', async ({ page }) => {
  test.setTimeout(120_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('img', { name: /Four buildings/ })).toBeVisible()
  await watchAlive(page)
  const t0 = Date.now()
  await expect.poll(async () => (await seenNow(page)).ambientMax, { timeout: 40_000 }).toBe(1)
  await page.waitForTimeout(Math.max(0, 40_000 - (Date.now() - t0))) // 40 s in all: a blink or habit would have shown
  const seen = await seenNow(page)
  expect(seen.closed).toBe(false)
  expect(seen.habit).toBeNull()
  expect(seen.ambientMax).toBe(1)
  const names = await page.locator('.kiro-body').evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName))
  expect(names.length).toBeGreaterThan(0)
  expect(new Set(names)).toEqual(new Set(['none']))
  // The setting changes without a reload: blinking starts again.
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(async () => (await seenNow(page)).closed, { timeout: 10_000 }).toBe(true)
})
