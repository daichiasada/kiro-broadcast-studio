import { expect, test, type Page } from '@playwright/test'
import { KIROS } from '../src/catalog'
import { personaLine } from '../src/persona'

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
  // Enter opens the station sheet (R16.16 moves focus to its heading); Esc gives focus back.
  await expect(page.locator('[data-sheet="station"]')).toHaveCount(1)
  await page.keyboard.press('Escape')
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

const sheet = (page: Page) => page.locator('[data-sheet]')

test('Master Control opens the sheet with its persona line; Esc closes it and focus returns to the Kiro', async ({ page }) => {
  await page.goto('/')
  const mc = KIROS.find((k) => k.slug === 'master_control')!
  await page.locator('[data-kiro="master_control"]').focus()
  await page.keyboard.press('Enter')
  await expect(sheet(page)).toHaveCount(1)
  await expect(sheet(page).getByRole('heading', { name: mc.name })).toBeFocused()
  await expect(sheet(page).getByTestId('persona-line')).toHaveText(personaLine(mc))
  await page.keyboard.press('Escape')
  await expect(sheet(page)).toHaveCount(0)
  await expect(page.locator('[data-kiro="master_control"]')).toBeFocused()
})

test('the close button closes the sheet and returns focus to the building', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-building="agency"]').focus()
  await page.keyboard.press('Enter')
  await expect(sheet(page)).toHaveCount(1)
  await sheet(page).getByRole('button', { name: 'Close' }).click()
  await expect(sheet(page)).toHaveCount(0)
  await expect(page.locator('[data-building="agency"]')).toBeFocused()
})

test('each building opens its own sheet (bld:<id> is observable)', async ({ page }) => {
  await page.goto('/')
  const heading: Record<string, RegExp> = { agency: /Ad Agency/, production: /Production Company/, station: /Station schedule/ }
  for (const id of ['agency', 'production', 'station']) {
    await page.locator(`[data-building="${id}"]`).focus()
    await page.keyboard.press('Enter')
    await expect(sheet(page)).toHaveAttribute('data-sheet', id)
    await expect(sheet(page).getByRole('heading', { name: heading[id] })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(sheet(page)).toHaveCount(0)
  }
  await page.locator('[data-building="agency"]').focus()
  await page.keyboard.press('Enter')
  await expect(sheet(page).getByRole('button', { name: 'Run the trigger now (demo)' })).toBeVisible()
  await expect(sheet(page)).toContainText('Reports from the station')
})

test('the station sheet shows the program guide and the station log; the player stays on the page', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: /Skip to the next (program|break)/ })).toBeVisible({ timeout: 45_000 })
  await page.locator('[data-building="station"]').focus()
  await page.keyboard.press('Enter')
  await expect(sheet(page).getByRole('heading', { name: 'Program guide: up next' })).toBeVisible()
  await expect(sheet(page).getByRole('heading', { name: 'Station log' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Skip to the next (program|break)/ })).toBeVisible()
})

test('a service tile opens its card in the sheet', async ({ page }) => {
  await page.goto('/')
  await page.locator('.svc-tile[aria-label^="Amazon Bedrock"]').focus()
  await page.keyboard.press('Enter')
  await expect(sheet(page).getByRole('link', { name: 'Official documentation' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.svc-tile[aria-label^="Amazon Bedrock"]')).toBeFocused()
})

test('at 1440 px the sheet is a side panel and no focused element is fully covered', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-building="station"]').focus()
  await page.keyboard.press('Enter')
  const s = sheet(page)
  await expect(s).toHaveCount(1)
  const w = (await s.boundingBox())!.width
  expect(w).toBeLessThanOrEqual(400)
  const mapBefore = (await town(page).boundingBox())!
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab')
    const r = await page.evaluate(() => {
      const a = document.activeElement
      const sh = document.querySelector('[data-sheet]')
      if (!a || !sh || sh.contains(a)) return null
      const b = a.getBoundingClientRect()
      const c = sh.getBoundingClientRect()
      return b.width > 0 && b.left >= c.left && b.right <= c.right && b.top >= c.top && b.bottom <= c.bottom
    })
    if (r !== null) expect(r, `focus ${i} fully covered`).toBe(false)
  }
  await page.keyboard.press('Shift+Tab')
  const mapAfter = (await town(page).boundingBox())!
  expect(mapAfter.width).toBe(mapBefore.width)
})

test.describe('narrow', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  test('the sheet is a bottom sheet of 70% of the height or less', async ({ page }) => {
    await page.goto('/')
    await page.locator('[data-building="station"]').focus()
    await page.keyboard.press('Enter')
    await expect(sheet(page)).toHaveAttribute('data-place', 'bottom')
    const b = (await sheet(page).boundingBox())!
    expect(b.height).toBeLessThanOrEqual(844 * 0.7 + 1)
    expect(b.y + b.height).toBeGreaterThanOrEqual(843)
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab')
      const r = await page.evaluate(() => {
        const a = document.activeElement
        const sh = document.querySelector('[data-sheet]')
        if (!a || !sh || sh.contains(a)) return null
        const x = a.getBoundingClientRect()
        const c = sh.getBoundingClientRect()
        return x.width > 0 && x.top >= c.top
      })
      if (r !== null) expect(r, `focus ${i} fully covered`).toBe(false)
    }
  })
})

test('the tower signal follows the channel, with rings and one flicker at the drill start (R16.3 to R16.5)', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/')
  const tower = page.locator('[data-tower]')
  await expect(tower).toHaveAttribute('data-signal', 'off')
  await expect(tower).toHaveAttribute('aria-label', 'Radio tower, off air')
  await expect(page.locator('[data-ring]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Skip to the next (program|break)/ })).toBeVisible({ timeout: 45_000 })
  await expect(tower).toHaveAttribute('data-signal', 'on')
  await expect(tower).toHaveAttribute('aria-label', 'Radio tower, on air')
  await expect(tower).not.toHaveAttribute('data-flicker', /.*/)
  expect(await page.locator('[data-ring]').count()).toBeGreaterThan(0)
  for (const id of ['home1', 'home2', 'home3']) expect(await page.locator(`[data-ring="${id}"]`).count()).toBeGreaterThan(0)

  // Record data-flicker from the page, so a short flicker cannot be missed between polls.
  await page.evaluate(() => {
    const w = window as unknown as { __flicker: number[] }
    w.__flicker = []
    const el = document.querySelector('[data-tower]')!
    new MutationObserver(() => w.__flicker.push(el.getAttribute('data-flicker') === 'true' ? 1 : -1)).observe(el, { attributes: true, attributeFilter: ['data-flicker'] })
  })
  await page.getByRole('button', { name: 'Run a breaking news drill' }).click()
  await expect(tower).toHaveAttribute('data-signal', 'news', { timeout: 20_000 })
  await expect(tower).toHaveAttribute('aria-label', 'Radio tower, breaking news')
  await expect(tower).toHaveAttribute('data-flicker', 'true')
  for (const id of ['home1', 'home2', 'home3']) await expect(page.locator(`[data-house="${id}"]`)).toContainText('NEWS')
  await page.waitForTimeout(2_000)
  await expect(tower).not.toHaveAttribute('data-flicker', /.*/)
  // Exactly one flicker during the whole bulletin.
  await expect(page.getByRole('button', { name: /Skip to the next (program|break)/ })).toBeVisible({ timeout: 60_000 })
  await expect(tower).toHaveAttribute('data-signal', 'on')
  const log = await page.evaluate(() => (window as unknown as { __flicker: number[] }).__flicker)
  expect(log.filter((v) => v > 0)).toHaveLength(1)
  expect(log.filter((v) => v < 0)).toHaveLength(1)
})

test('reduced motion: rings are static and never flicker, the signal still changes (R16.5)', async ({ page }) => {
  test.setTimeout(90_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('[data-tower]')).toHaveAttribute('data-signal', 'on', { timeout: 45_000 })
  const names = await page.locator('[data-ring]').evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName))
  expect(names.length).toBeGreaterThan(0)
  expect(new Set(names)).toEqual(new Set(['none']))
  await page.getByRole('button', { name: 'Run a breaking news drill' }).click()
  await expect(page.locator('[data-tower]')).toHaveAttribute('data-signal', 'news', { timeout: 20_000 })
  const flicker = await page.locator('[data-rings]').evaluate((e) => getComputedStyle(e).animationName)
  expect(flicker).toBe('none')
})

/** Cutaways (R16.10 to R16.13). */
const station = (page: Page) => page.locator('[data-building="station"]')

test('Enter on the station opens the cutaway with three floors and their layers (R16.10)', async ({ page }) => {
  await page.goto('/')
  await expect(station(page)).toHaveAttribute('aria-expanded', 'false')
  await expect(station(page)).toHaveAttribute('aria-label', 'Broadcast Station, open the inside view')
  await expect(page.locator('[data-cutaway]')).toHaveCount(0)
  // Tab from the page start to the station.
  await page.locator('body').click({ position: { x: 1, y: 1 } })
  for (let i = 0; i < 40 && !(await station(page).evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab')
  await expect(station(page)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(station(page)).toHaveAttribute('aria-expanded', 'true')
  const cut = page.locator('[data-cutaway="station"]')
  await expect(cut).toHaveCount(1)
  for (const [name, layer] of [['Programming & Operations', 'Business'], ['Integration Gateway', 'Integration'], ['Master & Infrastructure', 'Infrastructure & Ops']]) {
    await expect(cut).toContainText(name)
    await expect(cut).toContainText(`Layer: ${layer}`)
  }
  await expect(page.locator('[data-camera]')).toHaveAttribute('data-view', 'station')
  await expect(page.locator('[data-facade="station"]')).toHaveCSS('opacity', '0')
  await expect(page.getByRole('button', { name: 'Back to town' })).toBeVisible()
})

test('the agency and the production company open cutaways with one room and its layer (R16.10)', async ({ page }) => {
  await page.goto('/')
  for (const [id, room, layer] of [['agency', 'Creative Studio', 'Business'], ['production', 'Production Studio', 'Business']]) {
    await page.locator(`[data-building="${id}"]`).focus()
    await page.keyboard.press('Space')
    await expect(page.locator(`[data-building="${id}"]`)).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator(`[data-cutaway="${id}"]`)).toContainText(room)
    await expect(page.locator(`[data-cutaway="${id}"]`)).toContainText(`Layer: ${layer}`)
    await page.getByRole('button', { name: 'Back to town' }).click()
    await expect(page.locator(`[data-building="${id}"]`)).toHaveAttribute('aria-expanded', 'false')
  }
})

test('Back to town and Esc close the cutaway and return focus to the building (R16.11)', async ({ page }) => {
  await page.goto('/')
  await station(page).focus()
  await page.keyboard.press('Enter')
  await expect(station(page)).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('button', { name: 'Back to town' }).click()
  await expect(station(page)).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('[data-cutaway]')).toHaveCount(0)
  await expect(station(page)).toBeFocused()
  await expect(page.getByRole('button', { name: 'Back to town' })).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(station(page)).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(station(page)).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('[data-sheet]')).toHaveCount(0)
  await expect(station(page)).toBeFocused()
})

test('tabbing past the last station Kiro closes the cutaway; a Kiro of the station keeps it open (R16.11)', async ({ page }) => {
  await page.goto('/')
  await station(page).focus()
  await page.keyboard.press('Enter')
  await expect(station(page)).toHaveAttribute('aria-expanded', 'true')
  // Back from the sheet to the building, then through the station Kiros (still open), then past them.
  await station(page).focus()
  await page.keyboard.press('Tab')
  await expect(station(page)).toHaveAttribute('aria-expanded', 'true')
  for (let i = 0; i < 12 && (await station(page).getAttribute('aria-expanded')) === 'true'; i++) await page.keyboard.press('Tab')
  await expect(station(page)).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('[data-cutaway]')).toHaveCount(0)
})

test('opening and closing a cutaway keeps the same Kiro node (R16.12)', async ({ page }) => {
  await page.goto('/')
  const ops = page.locator('[data-kiro="ops"]')
  const handle = await ops.elementHandle()
  const count = await page.locator('[data-kiro]').count()
  await station(page).focus()
  await page.keyboard.press('Enter')
  await expect(station(page)).toHaveAttribute('aria-expanded', 'true')
  expect(await handle!.evaluate((n) => n.isConnected)).toBe(true)
  expect(await page.locator('[data-kiro]').count()).toBe(count)
  await page.getByRole('button', { name: 'Back to town' }).click()
  await expect(station(page)).toHaveAttribute('aria-expanded', 'false')
  expect(await page.evaluate((n) => n === document.querySelector('[data-kiro="ops"]'), handle)).toBe(true)
})

test('the drill with the station cutaway open shows the emergency frame and the Breaking news region (R16.13)', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Run a breaking news drill' })).toBeEnabled({ timeout: 30_000 })
  await station(page).focus()
  await page.keyboard.press('Enter')
  await expect(station(page)).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('button', { name: 'Run a breaking news drill' }).click()
  await expect(page.locator('.emergency-frame')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('region', { name: 'Breaking news' })).toBeVisible()
  await expect(station(page)).toHaveAttribute('aria-expanded', 'true')
})

test('reduced motion: the camera moves without a transition (R16.11)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('[data-camera]')).toHaveCSS('transition-duration', '0s')
  await station(page).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-camera]')).toHaveCSS('transition-duration', '0s')
})

test('the camera zoom takes 400 ms or less (R16.11)', async ({ page }) => {
  await page.goto('/')
  const ms = await page.locator('[data-camera]').evaluate((e) => parseFloat(getComputedStyle(e).transitionDuration) * 1000)
  expect(ms).toBeGreaterThan(0)
  expect(ms).toBeLessThanOrEqual(400)
})

// ---- 3i.8: status strip and On-air dock (R16.14, R16.17, R16.18, R16.19) ----

test('the status strip shows its three lines and the sign reads the on-air state in words (R16.14, R16.17)', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/')
  const strip = page.locator('[data-status-strip]')
  await expect(strip).toBeVisible()
  await expect(strip).toContainText(/On air: /)
  await expect(strip).toContainText(/Next break: /)
  await expect(strip).toContainText(/Agency: .* · Production: /)
  for (const p of await strip.locator('p').allTextContents()) expect(p.length).toBeLessThanOrEqual(60)
  const sign = page.locator('[data-onair-sign]')
  await expect(sign).toHaveAttribute('role', 'button')
  await expect(sign).toContainText('On air:')
  // A program is on air: the sign still starts with "On air:" and the full line is in its name.
  await expect(page.getByRole('button', { name: /Skip to the next (program|break)/ })).toBeVisible({ timeout: 45_000 })
  await expect(sign).toHaveAttribute('aria-label', /^On air: .+\. Watch the broadcast$/)
  await expect(page.getByRole('button', { name: 'Run a breaking news drill' })).toBeEnabled()
  await page.getByRole('button', { name: 'Run a breaking news drill' }).click()
  await expect(sign).toContainText('Breaking news', { timeout: 20_000 })
  await expect(strip).toContainText('On air: Breaking news')
})

test('the demo row keeps its three buttons in one row under the strip (R16.19)', async ({ page }) => {
  await page.goto('/')
  const strip = (await page.locator('[data-status-strip]').boundingBox())!
  const ys: number[] = []
  for (const name of ['Run the trigger now (demo)', 'Gateway Spike', 'Run a breaking news drill']) {
    const b = (await page.getByRole('button', { name, exact: true }).first().boundingBox())!
    expect(b.y).toBeGreaterThanOrEqual(strip.y + strip.height - 1)
    ys.push(Math.round(b.y))
  }
  expect(new Set(ys).size).toBe(1)
})

test('the AWS Health list is on the AWS Health tile card, not in the page (R16.19)', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('AWS Health (public events)')).toHaveCount(0)
  await page.locator('.svc-tile[aria-label^="AWS Health"]').click({ force: true })
  await expect(sheet(page).getByRole('heading', { name: 'AWS Health (public events)' })).toBeVisible()
  await expect(sheet(page)).toContainText('Only an alert in the home Region')
})

test('the dock is on the page at 1440 x 900 with the town, and the iframe or dock node survives a sheet and a cutaway (R16.17)', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/')
  await expect(page.getByRole('button', { name: /Skip to the next (program|break)/ })).toBeVisible({ timeout: 45_000 })
  const dock = page.locator('[data-onair]')
  const vp = page.viewportSize()!
  for (const box of [(await dock.boundingBox())!, (await town(page).boundingBox())!, (await page.locator('[data-status-strip]').boundingBox())!]) {
    expect(box.y + box.height).toBeLessThanOrEqual(vp.height + 1)
  }
  // Mark the dock and, when a video is on air, its iframe.
  await page.evaluate(() => {
    ;(window as unknown as { __dock: Element | null }).__dock = document.querySelector('[data-onair]')
    ;(window as unknown as { __frame: Element | null }).__frame = document.querySelector('[data-onair] iframe')
  })
  await page.locator('[data-building="station"]').focus()
  await page.keyboard.press('Enter') // opens the cutaway and the sheet
  await expect(page.locator('[data-building="station"]')).toHaveAttribute('aria-expanded', 'true')
  await expect(sheet(page)).toHaveCount(1)
  await page.keyboard.press('Escape') // closes the sheet and the cutaway
  await expect(sheet(page)).toHaveCount(0)
  await expect(page.locator('[data-building="station"]')).toHaveAttribute('aria-expanded', 'false')
  await page.locator('.svc-tile[aria-label^="Amazon Bedrock"]').click({ force: true })
  await expect(sheet(page)).toHaveCount(1)
  await page.keyboard.press('Escape')
  const same = await page.evaluate(() => {
    const w = window as unknown as { __dock: Element | null; __frame: Element | null }
    const frame = document.querySelector('[data-onair] iframe')
    return { dock: w.__dock === document.querySelector('[data-onair]') && !!w.__dock?.isConnected, frame: w.__frame ? w.__frame === frame && !!frame?.isConnected : null }
  })
  expect(same.dock).toBe(true)
  expect(same.frame === null || same.frame).toBe(true)
})

test('150 words or fewer in the first screen with no sheet open (R16.18)', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-status-strip]')).toBeVisible()
  const words = await page.evaluate(() => {
    const dock = document.querySelector('[data-onair]')
    let n = 0
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement
      if (!el || el.closest('[data-onair]') === dock || el.closest('.bubble-wrap') || el.closest('script,style')) continue
      if (dock?.contains(el) || el.closest('foreignObject')) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      const r = range.getBoundingClientRect()
      if (r.width === 0 || r.height === 0 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue
      n += (node.textContent ?? '').trim().split(/\s+/).filter(Boolean).length
    }
    return n
  })
  expect(words).toBeLessThanOrEqual(150)
})

test.describe('narrow dock', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  test('Watch and the On air sign each bring "Skip to the next" into view (R16.17)', async ({ page }) => {
    test.setTimeout(120_000)
    await page.goto('/')
    const skip = page.getByRole('button', { name: /Skip to the next (program|break)/ })
    await expect(skip).toBeVisible({ timeout: 45_000 })
    const inView = () =>
      skip.evaluate((el) => {
        const r = el.getBoundingClientRect()
        return r.top >= 0 && r.bottom <= innerHeight
      })
    for (const open of [() => page.getByRole('button', { name: 'Watch', exact: true }).click(), () => page.locator('[data-onair-sign]').focus().then(() => page.keyboard.press('Enter'))]) {
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForTimeout(100)
      await open()
      await expect.poll(inView).toBe(true)
    }
  })
})

/** Screen sizes (R16.20 to R16.24). */
const mapTextSizes = (page: Page) =>
  page.evaluate(() => {
    const svg = document.querySelector('svg[data-town]') as SVGSVGElement
    const out: { what: string; px: number }[] = []
    for (const t of Array.from(svg.querySelectorAll('text'))) {
      const el = t as SVGTextElement
      if (!el.getBoundingClientRect().width) continue
      const scale = el.getScreenCTM()!.a
      out.push({ what: `text "${el.textContent}"`, px: parseFloat(getComputedStyle(el).fontSize) * scale })
    }
    const scale = svg.getScreenCTM()!.a
    for (const b of Array.from(document.querySelectorAll('.bubble'))) out.push({ what: `bubble "${b.textContent}"`, px: parseFloat(getComputedStyle(b).fontSize) * scale })
    return out
  })

const reachable = async (page: Page) => {
  // Tab through the page and collect what takes focus, then open each with Enter.
  await page.locator('body').click({ position: { x: 1, y: 1 } })
  const seen = new Set<string>()
  const order: string[] = []
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab')
    const id = await page.evaluate(() => {
      const a = document.activeElement
      if (!a) return null
      const kiro = a.closest('[data-kiro]')?.getAttribute('data-kiro')
      if (kiro) return `kiro:${kiro}`
      const b = a.closest('[data-building]')?.getAttribute('data-building')
      if (b) return `bld:${b}`
      return a.classList.contains('svc-tile') ? `tile:${a.getAttribute('aria-label')}` : null
    })
    if (id && !seen.has(id)) {
      seen.add(id)
      order.push(id)
    }
  }
  return order
}

test('1440 x 900: the town, the houses, the strip and the dock fit the first screen; map text is 11 px or more (R16.20, R16.22)', async ({ page }) => {
  await page.goto('/')
  await expect(town(page)).toBeVisible()
  const vp = page.viewportSize()!
  const boxes = [town(page), page.locator('[data-status-strip]'), page.locator('[data-onair]'), ...['home1', 'home2', 'home3'].map((h) => page.locator(`[data-house="${h}"]`))]
  for (const l of boxes) {
    const b = (await l.boundingBox())!
    expect(b.x).toBeGreaterThanOrEqual(0)
    expect(b.y + b.height).toBeLessThanOrEqual(vp.height + 1)
    expect(b.x + b.width).toBeLessThanOrEqual(vp.width + 1)
  }
  for (const t of await mapTextSizes(page)) expect(t.px, t.what).toBeGreaterThanOrEqual(11)
})

test('1440 x 900: Tab reaches the 7 tiles, the 3 buildings and every Kiro in reading order (R16.24)', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-kiro]')).toHaveCount(KIROS.length)
  const order = await reachable(page)
  expect(order.filter((o) => o.startsWith('tile:')).length).toBeGreaterThanOrEqual(7)
  expect(order.filter((o) => o.startsWith('bld:')).length).toBe(3)
  expect(order.filter((o) => o.startsWith('kiro:')).length).toBe(KIROS.length)
  // The sky comes first.
  expect(order[0].startsWith('tile:') || order[0] === 'kiro:engineer').toBe(true)
})

test.describe('phone: 390 x 844', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('no sideways page scroll; the pan area starts with the station centered (R16.21)', async ({ page }) => {
    await page.goto('/')
    await expect(town(page)).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    const pan = page.locator('[data-town-pan]')
    await expect(pan).toHaveAttribute('tabindex', '0')
    expect(((await pan.getAttribute('aria-label')) ?? '').trim()).not.toBe('')
    const info = await pan.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth, left: el.scrollLeft, ox: getComputedStyle(el).overflowX }))
    expect(info.ox).toBe('auto')
    expect(info.sw).toBeGreaterThanOrEqual(780)
    expect(info.left).toBeGreaterThan(0)
    const p = (await pan.boundingBox())!
    const s = (await page.locator('[data-building="station"]').boundingBox())!
    const off = s.x + s.width / 2 - (p.x + p.width / 2)
    expect(Math.abs(off)).toBeLessThanOrEqual(24)
  })

  test('the strip stays visible after scrolling down 600 px, and the dock keeps its player mounted (R16.21)', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('[data-onair]')).toHaveCount(1)
    await page.evaluate(() => {
      ;(window as unknown as { __dock: Element | null }).__dock = document.querySelector('[data-onair]')
    })
    // Scroll down 600 px; the page may be shorter than that before a video loads, so the browser clamps it.
    await page.evaluate(() => window.scrollBy(0, 600))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
    const b = (await page.locator('[data-status-strip]').boundingBox())!
    expect(b.y).toBeGreaterThanOrEqual(-1)
    expect(b.y + b.height).toBeLessThanOrEqual(844)
    expect(await page.evaluate(() => (window as unknown as { __dock: Element | null }).__dock === document.querySelector('[data-onair]'))).toBe(true)
  })

  test('map text and bubbles are 11 px or more; targets are 24 px or more (R16.22, R16.23)', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('[data-kiro]')).toHaveCount(KIROS.length)
    for (const t of await mapTextSizes(page)) expect(t.px, t.what).toBeGreaterThanOrEqual(11)
    for (const k of KIROS) {
      const b = (await page.locator(`[data-kiro="${k.slug}"]`).boundingBox())!
      expect(b.width, k.slug).toBeGreaterThanOrEqual(24)
      expect(b.height, k.slug).toBeGreaterThanOrEqual(24)
    }
    for (const sel of ['.svc-tile', '[data-building]']) {
      for (const [w, h] of await page.locator(sel).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height] }))) {
        expect(w, sel).toBeGreaterThanOrEqual(24)
        expect(h, sel).toBeGreaterThanOrEqual(24)
      }
    }
  })

  test('tile text stays inside its tile', async ({ page }) => {
    await page.goto('/')
    const bad = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.svc-tile')).flatMap((g) => {
        const r = g.querySelector('rect')!.getBoundingClientRect()
        return Array.from(g.querySelectorAll('text')).filter((t) => t.getBoundingClientRect().right > r.right + 0.5).map((t) => t.textContent)
      }),
    )
    expect(bad).toEqual([])
  })

  test('Tab reaches the 7 tiles, the 3 buildings and every Kiro; Enter opens a sheet (R16.24)', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('[data-kiro]')).toHaveCount(KIROS.length)
    const order = await reachable(page)
    expect(order.filter((o) => o.startsWith('tile:')).length).toBeGreaterThanOrEqual(7)
    expect(order.filter((o) => o.startsWith('bld:')).length).toBe(3)
    expect(order.filter((o) => o.startsWith('kiro:')).length).toBe(KIROS.length)
    await page.locator('[data-building="agency"]').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('[data-sheet]')).toHaveCount(1)
    await page.keyboard.press('Escape')
    await page.locator('[data-kiro="engineer"]').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('[data-sheet]')).toHaveCount(1)
  })
})
