import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom', setupFiles: ['./src/quality/test/setup.ts'],
    include: ['src/quality/**/*.test.{ts,tsx}'], unstubGlobals: true,
    maxWorkers: 1,
  },
})
