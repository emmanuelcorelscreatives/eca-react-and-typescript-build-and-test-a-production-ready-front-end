import { useEffect } from "react";
import {
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useSearchParams,
} from "react-router";
import BookingDetailPage from "#booking-detail";
import { focusPageTitle } from "./focusPageTitle";
import { bookings } from "./data/bookings";
import "./routing.css";

function RouteFocus() {
  const { pathname } = useLocation();

  useEffect(focusPageTitle, [pathname]);

  return null;
}

function DashboardLayout() {
  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <nav aria-label="Primary">
          <Link to="/bookings">Bookings</Link>
        </nav>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <RouteFocus />
    </div>
  );
}

function BookingListPage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const query = params.get("q") ?? "";
  const shownBookings = bookings.filter((booking) =>
    booking.guestName.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <section aria-labelledby="page-title">
      <h1 id="page-title" tabIndex={-1}>Bookings</h1>
      <label htmlFor="booking-search">Search guests</label>
      <input
        id="booking-search"
        type="search"
        value={query}
        onChange={(event) => {
          const value = event.target.value;
          setParams((previous) => {
            const next = new URLSearchParams(previous);
            if (value) next.set("q", value);
            else next.delete("q");
            return next;
          }, { replace: true });
        }}
      />
      {shownBookings.length === 0 ? (
        <p>No bookings match this search.</p>
      ) : (
        <ul className="booking-list">
          {shownBookings.map((booking) => (
            <li className="booking-card" key={booking.id}>
              <h2>{booking.guestName}</h2>
              <p>Check-in: {booking.checkIn}</p>
              <p>Status: {booking.status}</p>
              <Link
                to={{
                  pathname: `/bookings/${encodeURIComponent(booking.id)}`,
                  search: location.search,
                }}
              >
                Booking {booking.id}: {booking.guestName}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function NotFoundPage() {
  return (
    <section aria-labelledby="page-title">
      <h1 id="page-title" tabIndex={-1}>Page not found</h1>
      <Link to="/bookings">Go to bookings</Link>
    </section>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route path="/" element={<Navigate to="/bookings" replace />} />
        <Route path="/bookings" element={<BookingListPage />} />
        <Route path="/bookings/:bookingId" element={<BookingDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
