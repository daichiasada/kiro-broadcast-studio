import { expect, test } from '@playwright/test'

// Phase A1 (R17): the in-session Activity panel. Rows live in memory, so there is no reload check.
for (const ui of ['a', 'b'] as const) {
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    test(`activity panel shows a Gateway Spike row in ?ui=${ui} at ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size)
      await page.goto(`/?ui=${ui}`)
      const spike = page.getByRole('button', { name: 'Gateway Spike' })
      await expect(spike).toBeEnabled({ timeout: 30_000 })
      const open = page.locator('[data-activity-open]')
      await open.scrollIntoViewIfNeeded()
      await open.click()
      const panel = page.locator('[data-activity]')
      await expect(panel.getByRole('heading', { name: 'Activity', level: 2 })).toBeFocused()
      await expect(panel).toContainText('Nothing here is shared with other guests.')
      await panel.locator('[data-agent="gateway"]').click()
      await expect(panel.locator('[data-empty]')).toBeVisible()

      // The panel is non-modal: start the spike with the panel open, then read the row without a reload.
      await spike.dispatchEvent('click')
      await expect(panel.locator('[data-row="conversation"]').first()).toBeVisible({ timeout: 20_000 })
      await panel.getByRole('tab', { name: 'Conversation' }).focus()
      await page.keyboard.press('ArrowRight')
      await expect(panel.getByRole('tab', { name: 'Actions' })).toHaveAttribute('aria-selected', 'true')
      await expect(panel.locator('[data-row]').first()).toBeVisible()

      const text = await panel.innerText()
      expect(text).not.toMatch(/@/)
      expect(text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width)

      await page.keyboard.press('Escape')
      await expect(panel).toHaveCount(0)
      await expect(open).toBeFocused()
    })
  }
}
