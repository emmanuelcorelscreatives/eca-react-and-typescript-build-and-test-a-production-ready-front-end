import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './journey-tests', workers: 1, retries: 0, timeout: 30_000,
  use: { browserName: 'chromium', viewport: { width: 1280, height: 720 } },
})
