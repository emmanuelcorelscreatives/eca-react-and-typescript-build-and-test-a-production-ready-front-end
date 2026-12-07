import { createContext, useContext, useEffect, useReducer, useState } from 'react';
import type { Dispatch, ReactNode } from 'react';
import './App.css';

type Status = 'confirmed' | 'pending' | 'cancelled';
type StatusFilter = Status | 'all';
type Booking = {
  id: string;
  guest: string;
  arrival: string;
  status: Status;
};

const bookings: Booking[] = [
  { id: 'B-101', guest: 'Ada May', arrival: '2026-11-12', status: 'confirmed' },
  { id: 'B-102', guest: 'Leo Kim', arrival: '2026-11-14', status: 'pending' },
  { id: 'B-103', guest: 'Mina Patel', arrival: '2026-11-16', status: 'cancelled' },
  { id: 'B-104', guest: 'Sofia Reed', arrival: '2026-11-18', status: 'confirmed' },
];

type FollowUp = 'Email guest' | 'Flag for review';
type FlowState =
  | { step: 'idle' }
  | { step: 'choosing'; bookingId: string }
  | { step: 'reviewing'; bookingId: string; followUp: FollowUp }
  | { step: 'complete'; bookingId: string; followUp: FollowUp };

type FlowAction =
  | { type: 'select'; bookingId: string }
  | { type: 'choose'; followUp: FollowUp }
  | { type: 'back' }
  | { type: 'confirm' }
  | { type: 'reset' };

function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case 'select':
      return { step: 'choosing', bookingId: action.bookingId };
    case 'choose':
      return state.step === 'choosing'
        ? { step: 'reviewing', bookingId: state.bookingId, followUp: action.followUp }
        : state;
    case 'back':
      return state.step === 'reviewing'
        ? { step: 'choosing', bookingId: state.bookingId }
        : state;
    case 'confirm':
      return state.step === 'reviewing'
        ? { step: 'complete', bookingId: state.bookingId, followUp: state.followUp }
        : state;
    case 'reset':
      return { step: 'idle' };
  }
}

type FlowValue = { flow: FlowState; dispatch: Dispatch<FlowAction> };
const FlowContext = createContext<FlowValue | null>(null);

function FlowProvider({ children }: { children: ReactNode }) {
  const [flow, dispatch] = useReducer(flowReducer, { step: 'idle' });
  return <FlowContext.Provider value={{ flow, dispatch }}>{children}</FlowContext.Provider>;
}

function useFlow() {
  const value = useContext(FlowContext);
  if (value === null) throw new Error('Flow components need FlowProvider');
  return value;
}

function BookingList({ bookings: visibleBookings }: { bookings: Booking[] }) {
  const { dispatch } = useFlow();
  return (
    <section className="card" aria-label="Booking results">
      <h2>Bookings</h2>
      {visibleBookings.length === 0 ? (
        <p>No bookings match these filters.</p>
      ) : (
        <ul className="booking-list">
          {visibleBookings.map((booking) => (
            <li key={booking.id}>
              <div>
                <strong>{booking.guest}</strong>
                <span>{booking.id} · {booking.arrival} · {booking.status}</span>
              </div>
              <button
                type="button"
                aria-label={`Choose booking ${booking.id} for ${booking.guest}`}
                onClick={() => dispatch({ type: 'select', bookingId: booking.id })}
              >
                Choose booking
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SelectionPanel({ bookings: allBookings }: { bookings: Booking[] }) {
  const { flow, dispatch } = useFlow();
  const booking = flow.step === 'idle'
    ? undefined
    : allBookings.find((item) => item.id === flow.bookingId);

  useEffect(() => {
    if (flow.step === 'idle') return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') dispatch({ type: 'reset' });
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flow.step, dispatch]);

  return (
    <aside className="card">
      <h2>Selection flow</h2>
      {flow.step === 'idle' && <p>Choose a booking to begin.</p>}
      {flow.step === 'choosing' && (
        <>
          <p>Booking: {booking?.guest} ({flow.bookingId})</p>
          <p>Choose a follow-up:</p>
          <div className="actions">
            <button type="button" onClick={() => dispatch({ type: 'choose', followUp: 'Email guest' })}>Email guest</button>
            <button type="button" onClick={() => dispatch({ type: 'choose', followUp: 'Flag for review' })}>Flag for review</button>
          </div>
        </>
      )}
      {flow.step === 'reviewing' && (
        <>
          <p>Review {booking?.guest} ({flow.bookingId}): {flow.followUp}</p>
          <div className="actions">
            <button type="button" onClick={() => dispatch({ type: 'back' })}>Back</button>
            <button type="button" onClick={() => dispatch({ type: 'confirm' })}>Confirm choice</button>
          </div>
        </>
      )}
      {flow.step === 'complete' && (
        <>
          <p>Choice ready: {booking?.guest} ({flow.bookingId}) — {flow.followUp}.</p>
          <p>This choice is held on this page only.</p>
          <button type="button" onClick={() => dispatch({ type: 'reset' })}>Start again</button>
        </>
      )}
      {(flow.step === 'choosing' || flow.step === 'reviewing') && (
        <p><button type="button" onClick={() => dispatch({ type: 'reset' })}>Cancel selection</button></p>
      )}
    </aside>
  );
}

function BookingFlow({ allBookings, visibleBookings }: {
  allBookings: Booking[];
  visibleBookings: Booking[];
}) {
  return (
    <FlowProvider>
      <div className="layout">
        <BookingList bookings={visibleBookings} />
        <SelectionPanel bookings={allBookings} />
      </div>
    </FlowProvider>
  );
}

export default function App() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const term = query.trim().toLowerCase();
  const visibleBookings = bookings.filter((booking) =>
    (status === 'all' || booking.status === status) &&
    (booking.guest.toLowerCase().includes(term) || booking.id.toLowerCase().includes(term))
  );

  return (
    <main>
      <h1>Booking dashboard</h1>
      <div className="filters">
        <label htmlFor="booking-search">Search bookings</label>
        <input
          id="booking-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <label htmlFor="booking-status">Status</label>
        <select
          id="booking-status"
          value={status}
          onChange={(event) => {
            const value = event.target.value;
            if (value === 'all' || value === 'confirmed' || value === 'pending' || value === 'cancelled') {
              setStatus(value);
            }
          }}
        >
          <option value="all">All</option>
          <option value="confirmed">Confirmed</option>
          <option value="pending">Pending</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>
      <p>Showing {visibleBookings.length} of {bookings.length} bookings.</p>
      <BookingFlow allBookings={bookings} visibleBookings={visibleBookings} />
    </main>
  );
}
