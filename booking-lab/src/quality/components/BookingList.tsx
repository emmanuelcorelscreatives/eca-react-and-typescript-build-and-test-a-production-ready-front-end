import { useState } from 'react'
import type { BookingSummary } from '../types/booking'

export function BookingList({ bookings }: { bookings: BookingSummary[] }) {
  const [status, setStatus] = useState<BookingSummary['status'] | 'all'>('all')
  const shown = bookings.filter(b => status === 'all' || b.status === status)
  return <section>
    <label>Status <select value={status} onChange={event => {
      const next = event.target.value
      if (next === 'all' || next === 'confirmed' || next === 'pending' || next === 'cancelled') setStatus(next)
    }}>
      <option value="all">All statuses</option><option value="confirmed">Confirmed</option>
      <option value="pending">Pending</option><option value="cancelled">Cancelled</option>
    </select></label>
    <p role="status">Showing {shown.length} of {bookings.length} bookings</p>
    <ul aria-label="Bookings">{shown.map(b => <li key={b.id}><h2>{b.guestName}</h2><p>{b.status}</p></li>)}</ul>
  </section>
}
