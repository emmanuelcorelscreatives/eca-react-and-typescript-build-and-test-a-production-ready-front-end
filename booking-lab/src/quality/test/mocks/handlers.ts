import { http, HttpResponse } from 'msw/http'
import { bookingsFixture } from '../fixtures/bookings'

export const bookingsUrl = '*/api/bookings'

export const handlers = [
  http.get(bookingsUrl, () => HttpResponse.json(bookingsFixture)),
]
