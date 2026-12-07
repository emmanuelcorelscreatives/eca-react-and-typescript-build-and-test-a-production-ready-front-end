import { defineConfig } from '@playwright/test'

// Allow concurrent owners to select an isolated free port; never attach to a shared server.
const portText = process.env.BOOKING_LAB_PORT ?? '4317'
if (!/^\d+$/.test(portText) || Number(portText) < 1024 || Number(portText) > 65535) {
  throw new Error('BOOKING_LAB_PORT must be an integer from 1024 to 65535')
}
const port = Number(portText)

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: { baseURL: `http://127.0.0.1:${port}`, browserName: 'chromium' },
  webServer: {
    command: `npm run dev -- --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`, reuseExistingServer: false,
  },
})
