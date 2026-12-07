import { http, HttpResponse } from 'msw/http'
import { delay } from 'msw/utils/delay'
import { bookingsFixture } from '../fixtures/bookings'
import { bookingsUrl } from './handlers'

export const delayedBookingsHandler = http.get(bookingsUrl, async () => {
  await delay(800)
  return HttpResponse.json(bookingsFixture)
})

export const failedBookingsHandler = http.get(bookingsUrl, () =>
  HttpResponse.json(
    { message: 'Bookings are temporarily unavailable.' },
    { status: 503 },
  ),
)
