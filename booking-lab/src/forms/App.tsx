import { useRef, useState, type FormEvent } from 'react';

type RoomId = 'A-101' | 'B-204';

type BookingDraft = {
  guestName: string;
  checkIn: string;
  checkOut: string;
  guests: string;
  roomId: string;
};

type BookingValues = {
  guestName: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  roomId: RoomId;
};

type BookingRecord = BookingValues & {
  id: string;
  version: number;
};

type FieldErrors = Partial<Record<keyof BookingDraft, string>>;

type ValidationResult =
  | { ok: true; value: BookingValues }
  | { ok: false; errors: FieldErrors };

type SaveResult =
  | { status: 200; booking: BookingRecord }
  | { status: 422; message: string; fieldErrors: FieldErrors }
  | { status: 409; message: string; fieldErrors: FieldErrors };

const initialBooking: BookingRecord = {
  id: 'BK-1042',
  version: 7,
  guestName: 'Maya Chen',
  checkIn: '2026-12-10',
  checkOut: '2026-12-12',
  guests: 2,
  roomId: 'A-101',
};

function toDraft(booking: BookingRecord): BookingDraft {
  return {
    guestName: booking.guestName,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    guests: String(booking.guests),
    roomId: booking.roomId,
  };
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

function validateDraft(draft: BookingDraft): ValidationResult {
  const errors: FieldErrors = {};
  const guestName = draft.guestName.trim();

  if (guestName.length < 2 || guestName.length > 80) {
    errors.guestName = 'Enter a name between 2 and 80 characters.';
  }
  if (!isCalendarDate(draft.checkIn)) {
    errors.checkIn = 'Enter a valid check-in date.';
  }
  if (!isCalendarDate(draft.checkOut)) {
    errors.checkOut = 'Enter a valid check-out date.';
  }
  if (isCalendarDate(draft.checkIn) &&
      isCalendarDate(draft.checkOut) &&
      draft.checkOut <= draft.checkIn) {
    errors.checkOut = 'Check-out must be after check-in.';
  }
  if (!/^[1-6]$/.test(draft.guests)) {
    errors.guests = 'Enter a whole number from 1 to 6.';
  }
  if (draft.roomId !== 'A-101' && draft.roomId !== 'B-204') {
    errors.roomId = 'Choose a listed room.';
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  // Recheck here so TypeScript can narrow the string to a listed room.
  if (draft.roomId !== 'A-101' && draft.roomId !== 'B-204') {
    return { ok: false, errors: { roomId: 'Choose a listed room.' } };
  }

  return {
    ok: true,
    value: {
      guestName,
      checkIn: draft.checkIn,
      checkOut: draft.checkOut,
      guests: Number(draft.guests),
      roomId: draft.roomId,
    },
  };
}

// Repeatable response scenarios; this function makes no network request.
async function saveBookingFixture(
  values: BookingValues,
  current: BookingRecord,
): Promise<SaveResult> {
  await new Promise<void>(resolve => setTimeout(resolve, 600));

  if (values.roomId === 'A-101' && values.guests > 4) {
    return {
      status: 422,
      message: 'Correct the booking details and try again.',
      fieldErrors: { guests: 'A-101 allows at most 4 guests.' },
    };
  }
  if (values.roomId === 'B-204') {
    return {
      status: 409,
      message: 'Choose another room and try again.',
      fieldErrors: { roomId: 'B-204 is unavailable for those dates.' },
    };
  }

  return {
    status: 200,
    booking: { ...current, ...values, version: current.version + 1 },
  };
}

export default function App() {
  const [record, setRecord] = useState<BookingRecord>(initialBooking);
  const [draft, setDraft] = useState<BookingDraft>(() => toDraft(initialBooking));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const inFlight = useRef(false);

  function setField(field: keyof BookingDraft, value: string) {
    setDraft(previous => ({ ...previous, [field]: value }));
    setErrors(previous => ({ ...previous, [field]: undefined }));
    setFormError('');
    setStatus('idle');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;

    const checked = validateDraft(draft);
    if (!checked.ok) {
      setErrors(checked.errors);
      setFormError('Correct the highlighted fields and try again.');
      setStatus('idle');
      return;
    }

    inFlight.current = true;
    setErrors({});
    setFormError('');
    setStatus('saving');

    try {
      const result = await saveBookingFixture(checked.value, record);
      if (result.status === 200) {
        setRecord(result.booking);
        setDraft(toDraft(result.booking));
        setStatus('saved');
      } else if (result.status === 422) {
        setErrors(result.fieldErrors);
        setFormError(result.message);
        setStatus('idle');
      } else {
        setErrors(result.fieldErrors);
        setFormError(result.message);
        setStatus('idle');
      }
    } finally {
      inFlight.current = false;
    }
  }

  const fieldStyle = { marginBottom: '1rem' };
  const controlStyle = { display: 'block', width: '100%', maxWidth: '22rem' };

  return (
    <main style={{ maxWidth: '40rem', margin: '2rem auto', fontFamily: 'system-ui' }}>
      <h1>Edit booking {record.id}</h1>
      <form noValidate onSubmit={handleSubmit}>
        <fieldset disabled={status === 'saving'}>
          <legend>Booking details</legend>

          <div style={fieldStyle}>
            <label htmlFor="guestName">Guest name</label>
            <input id="guestName" name="guestName" style={controlStyle}
              value={draft.guestName}
              onChange={event => setField('guestName', event.target.value)}
              aria-invalid={Boolean(errors.guestName)}
              aria-describedby={errors.guestName ? 'guestName-error' : undefined} />
            {errors.guestName && <p id="guestName-error">{errors.guestName}</p>}
          </div>

          <div style={fieldStyle}>
            <label htmlFor="checkIn">Check-in</label>
            <input id="checkIn" name="checkIn" type="date" style={controlStyle}
              value={draft.checkIn}
              onChange={event => setField('checkIn', event.target.value)}
              aria-invalid={Boolean(errors.checkIn)}
              aria-describedby={errors.checkIn ? 'checkIn-error' : undefined} />
            {errors.checkIn && <p id="checkIn-error">{errors.checkIn}</p>}
          </div>

          <div style={fieldStyle}>
            <label htmlFor="checkOut">Check-out</label>
            <input id="checkOut" name="checkOut" type="date" style={controlStyle}
              value={draft.checkOut}
              onChange={event => setField('checkOut', event.target.value)}
              aria-invalid={Boolean(errors.checkOut)}
              aria-describedby={errors.checkOut ? 'checkOut-error' : undefined} />
            {errors.checkOut && <p id="checkOut-error">{errors.checkOut}</p>}
          </div>

          <div style={fieldStyle}>
            <label htmlFor="guests">Guests</label>
            <input id="guests" name="guests" type="number" style={controlStyle}
              value={draft.guests}
              onChange={event => setField('guests', event.target.value)}
              aria-invalid={Boolean(errors.guests)}
              aria-describedby={errors.guests ? 'guests-error' : undefined} />
            {errors.guests && <p id="guests-error">{errors.guests}</p>}
          </div>

          <div style={fieldStyle}>
            <label htmlFor="roomId">Room</label>
            <select id="roomId" name="roomId" style={controlStyle}
              value={draft.roomId}
              onChange={event => setField('roomId', event.target.value)}
              aria-invalid={Boolean(errors.roomId)}
              aria-describedby={errors.roomId ? 'roomId-error' : undefined}>
              <option value="A-101">A-101</option>
              <option value="B-204">B-204</option>
            </select>
            {errors.roomId && <p id="roomId-error">{errors.roomId}</p>}
          </div>

          <button type="submit">Save booking</button>
        </fieldset>
      </form>

      {formError && <p role="alert">{formError}</p>}
      <p role="status">
        {status === 'saving' ? 'Saving booking...' :
          status === 'saved' ? `Booking saved. Version ${record.version}.` : ''}
      </p>

      <section aria-labelledby="saved-record-heading">
        <h2 id="saved-record-heading">Saved record</h2>
        <p>Booking {record.id}, version {record.version}</p>
        <p>{record.guestName}: {record.guests} guests, room {record.roomId}</p>
        <p>{record.checkIn} to {record.checkOut}</p>
      </section>
    </main>
  );
}
