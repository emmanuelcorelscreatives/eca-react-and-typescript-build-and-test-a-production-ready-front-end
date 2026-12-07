import { defineConfig } from '@playwright/test'

const mode = process.env.EDITOR_MODE ?? 'editor-eager'
if (mode !== 'editor-eager' && mode !== 'editor-split') throw Error('Choose editor-eager or editor-split')
// Port 0 is a fresh ephemeral loopback port, never a shared service.
export default defineConfig({
  testDir: './editor-tests', workers: 1, retries: 0,
  timeout: 30_000,
  use: { browserName: 'chromium', viewport: { width: 1280, height: 720 } },
  metadata: { editorMode: mode },
})
