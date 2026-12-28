import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end checks the agents run themselves (fast feedback loop).
 * Local (default): needs `aws amplifygen3 local run` and `npm run dev:api` running.
 * Cloud: E2E_BASE_URL=https://preview-...amplify.app npm run e2e
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e-report' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    viewport: { width: 1250, height: 1500 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  outputDir: 'e2e-results',
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1250, height: 1500 } } }],
})
