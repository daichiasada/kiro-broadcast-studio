import { expect, test } from '@playwright/test'

/** Run sheet (R19): a read-only section in the station sheet, shared by designs A and B. Needs the local stack like the other specs. */
for (const ui of ['a', 'b'] as const) {
  test(`?ui=${ui}: the station sheet shows the run sheet and the news-flash rule`, async ({ page }) => {
    await page.goto(`/?ui=${ui}`)
    const station = page.locator('[data-building="station"]')
    await expect(station).toBeVisible({ timeout: 30_000 })
    await station.focus()
    await page.keyboard.press('Enter')
    const sheet = page.locator('[data-sheet="station"]')
    const run = sheet.locator('[data-run-sheet]')
    await expect(run.getByRole('heading', { name: 'Run sheet' })).toBeVisible()
    await expect(run.locator('[data-run-sheet-rule]')).toContainText('A news flash pre-empts any CM break or program')
    await expect(run).toContainText('not an as-run record')
    await expect(run.getByRole('button')).toHaveCount(0)
  })
}
