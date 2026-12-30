import { expect, test } from '@playwright/test'

// Owner review page (R11). All API routes are mocked, so it needs no AWS and no sign-in server.
const empty = {
  status: 'none', workId: '628', job: null, artifacts: {}, work: null, chunks: [],
  coverage: { total: 0, translated: 0, missing: 0, empty: 0, jaChars: 0, enChars: 0, truncated: false },
  characters: [], parts: [], keys: [], manifest: null,
}

test('review page shows the empty state', async ({ page }) => {
  await page.route('**/api/folktales/628/review', (r) => r.fulfill({ json: empty }))
  await page.goto('/?view=folktale-review')
  await expect(page.getByRole('heading', { level: 1, name: /Folktale review/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'No folktale has been generated yet' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start job' })).toBeVisible()
})

test('review page loads media only on request through the media route', async ({ page }) => {
  const mediaCalls: string[] = []
  await page.route('**/api/folktales/628/review', (r) => r.fulfill({
    json: {
      ...empty, status: 'ready', artifacts: { manifest: true },
      work: { title: 'Gon the Fox', author: 'Niimi Nankichi', authorDeathYear: 1943, copyrightField: 'なし', genre: 'Folktale', summary: 'A fox.', cardUrl: null },
      chunks: [{ ord: 0, ja: 'ある秋のことでした。', en: 'One autumn.', status: 'translated' }],
      coverage: { total: 1, translated: 1, missing: 0, empty: 0, jaChars: 10, enChars: 11, truncated: false },
      parts: [{ n: 1, title: 'Part one', seconds: 600, overLimit: false, hasVideo: true, hasAudio: true, hasCaptions: true }],
      keys: ['programs/folktales/628/manifest.json'], manifest: { id: 'f-628' },
    },
  }))
  await page.route('**/api/folktales/628/media**', (r) => { mediaCalls.push(new URL(r.request().url()).search); return r.fulfill({ json: { url: 'https://example.invalid/signed' } }) })
  await page.goto('/?view=folktale-review')
  await expect(page.getByText('Nothing omitted')).toBeVisible()
  expect(mediaCalls).toHaveLength(0)
  await page.getByRole('button', { name: 'Load media' }).click()
  await expect(page.locator('video')).toHaveCount(1)
  expect(mediaCalls.sort()).toEqual(['?part=1&type=audio', '?part=1&type=captions', '?part=1&type=video'])
})
