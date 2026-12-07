import { useEffect } from "react";
import { Link, useLocation, useParams } from "react-router";
import { focusPageTitle } from "./focusPageTitle";
import { bookings } from "./data/bookings";

export default function BookingDetailPage() {
  const { bookingId } = useParams();
  // Lazy routes mount after the layout pathname effect; focus once content exists.
  useEffect(focusPageTitle, [bookingId]);
  const location = useLocation();
  const booking = bookings.find((item) => item.id === bookingId);
  const listDestination = { pathname: "/bookings", search: location.search };

  if (!booking) {
    return (
      <section aria-labelledby="page-title">
        <h1 id="page-title" tabIndex={-1}>Booking not found</h1>
        <p>That booking is not in the sample data.</p>
        <Link to={listDestination}>Back to bookings</Link>
      </section>
    );
  }

  return (
    <article aria-labelledby="page-title">
      <h1 id="page-title" tabIndex={-1}>Booking {booking.id}</h1>
      <dl className="booking-details">
        <div><dt>Guest</dt><dd>{booking.guestName}</dd></div>
        <div><dt>Check-in</dt><dd>{booking.checkIn}</dd></div>
        <div><dt>Check-out</dt><dd>{booking.checkOut}</dd></div>
        <div><dt>Status</dt><dd>{booking.status}</dd></div>
      </dl>
      <Link to={listDestination}>Back to bookings</Link>
    </article>
  );
}
