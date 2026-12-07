import type { Booking } from '../types/booking'

interface BookingTableProps {
  bookings: readonly Booking[]
}

const statusLabels: Record<Booking['status'], string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
}

export function BookingTable({ bookings }: BookingTableProps) {
  return (
    <section className="bookings-section" aria-label="Bookings">
      <div className="table-scroll">
        <table>
          <caption>Sample bookings</caption>
          <thead>
            <tr>
              <th scope="col">Guest</th>
              <th scope="col">Property</th>
              <th scope="col">Check-in</th>
              <th scope="col">Check-out</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id}>
                <td>{booking.guestName}</td>
                <td>{booking.propertyName}</td>
                <td>{booking.checkIn}</td>
                <td>{booking.checkOut}</td>
                <td>
                  <span className={`status status--${booking.status}`}>
                    {statusLabels[booking.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
