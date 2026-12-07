type Booking =
  | { id: string; guest: string; status: 'confirmed' }
  | { id: string; guest: string; status: 'pending' };

const sampleBookings = [
  { id: 'BK-104', guest: 'Avery', status: 'confirmed' },
  { id: 'BK-105', guest: 'Sam', status: 'pending' },
] satisfies Booking[];

function describeBooking(booking: Booking): string {
  switch (booking.status) {
    case 'confirmed':
      return 'Confirmed';
    case 'pending':
      return 'Pending';
    default: {
      const unreachable: never = booking;
      return unreachable;
    }
  }
}

export function ContractChallenge() {
  return (
    <section aria-label="Booking contract check">
      <h2>Sample bookings</h2>
      <ul>
        {sampleBookings.map((booking) => (
          <li key={booking.id}>
            {booking.id} — {booking.guest}: {describeBooking(booking)}
          </li>
        ))}
      </ul>
    </section>
  );
}
