interface BookingSummaryProps {
  count: number
}

export function BookingSummary({ count }: BookingSummaryProps) {
  return (
    <section className="summary" aria-label="Booking summary">
      <p>Total bookings</p>
      <strong>{count}</strong>
    </section>
  )
}
