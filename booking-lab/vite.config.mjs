import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import { bookingFixture } from './fixtures/booking-api.mjs'

export default defineConfig(({ mode }) => ({
  resolve: {
    alias: {
      '#booking-editor': fileURLToPath(new URL(
        mode === 'editor-split' ? './src/editor-lab/LazyEditor.tsx' : './src/editor-lab/EagerEditor.tsx', import.meta.url,
      )),
      '#booking-detail': fileURLToPath(new URL(
        mode === 'split' ? './src/routing/LazyDetail.tsx' : './src/routing/EagerDetail.tsx', import.meta.url,
      )),
    },
  },
  plugins: [bookingFixture({ editorPreview: mode === 'editor-eager' || mode === 'editor-split' })],
  build: {
    manifest: mode === 'baseline' || mode === 'split' || mode.startsWith('editor-'),
    rolldownOptions: {
      input: ['index.html', 'foundation.html', 'challenge.html', 'state.html', 'forms.html', 'server-state.html', 'editor-lab.html'],
    },
  },
}))
