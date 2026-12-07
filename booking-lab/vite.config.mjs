import { defineConfig } from 'vite'
import { bookingFixture } from './fixtures/booking-api.mjs'

export default defineConfig({
  plugins: [bookingFixture()],
  build: {
    rolldownOptions: {
      input: ['index.html', 'foundation.html', 'challenge.html', 'state.html', 'forms.html', 'server-state.html'],
    },
  },
})
