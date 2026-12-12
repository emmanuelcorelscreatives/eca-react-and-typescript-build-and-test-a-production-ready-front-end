import { useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { readBooking, statusValue, updateBooking, type Booking } from '../server-state/api'
import { bookingKeys, detailKey, Heading, isStatus, sessionKey, statuses } from './shared'

export type EditorProps = { id: string; scope: string; search: string }

function Form({ booking, scope, cancel }: { booking: Booking; scope: string; cancel: { pathname: string; search: string } }) {
  const cache = useQueryClient()
  const [draft, setDraft] = useState(booking.status)
  const [guestName, setGuestName] = useState(booking.guestName)
  const [email, setEmail] = useState(booking.email ?? '')
  const [notes, setNotes] = useState(booking.notes ?? '')
  const [needsRead, setNeedsRead] = useState(false)
  const [version, setVersion] = useState(booking.version)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; error: boolean }>()
  const lock = useRef(false)
  const current = () => cache.getQueryData<{ scope: string }>(sessionKey)?.scope === scope
  async function act(readLatest: boolean) {
    if (lock.current || (!readLatest && needsRead)) return
    lock.current = true
    setBusy(true)
    setMessage(undefined)
    try {
      const saved = readLatest ? await readBooking(booking.id, new AbortController().signal) :
        await updateBooking(booking.id, draft, version, notes, { guestName, email })
      if (!current()) return
      cache.setQueryData(detailKey(scope, booking.id), saved)
      setVersion(saved.version)
      setNeedsRead(false)
      await cache.invalidateQueries({ queryKey: [...bookingKeys(scope), 'list'] })
      setMessage({ error: false, text: readLatest ? `Now editing version ${saved.version}. Review your retained draft.` : `Booking saved. Version ${saved.version}.` })
    } catch (error) {
      if (!current()) return
      if (!readLatest) setNeedsRead(true)
      setMessage({ error: true, text: isStatus(error, 409) ? 'Version conflict. Draft kept. Read the latest version before saving again.' :
        isStatus(error, 401) ? 'Session ended. Sign out and choose a test persona again.' :
        isStatus(error, 403) ? 'This account cannot edit bookings.' :
        'Could not confirm the save or read. Draft kept. Read the latest version before retrying.' })
    } finally { lock.current = false; setBusy(false) }
  }
  return <form onSubmit={event => { event.preventDefault(); void act(false) }}>
    <label>Guest name <input required maxLength={100} disabled={busy} value={guestName}
      onChange={event => setGuestName(event.target.value)} /></label>
    <label>Email <input type="email" required maxLength={254} disabled={busy} value={email}
      onChange={event => setEmail(event.target.value)} /></label>
    <label>Draft status <select disabled={busy} value={draft} onChange={event => {
      if (statusValue(event.target.value)) setDraft(event.target.value)
    }}>{statuses.map(status => <option key={status}>{status}</option>)}</select></label>
    <label>Guest notes <textarea value={notes} maxLength={500} disabled={busy}
      aria-describedby="guest-notes-limit" onChange={event => setNotes(event.target.value)} /></label>
    <p id="guest-notes-limit">Optional, at most 500 characters. Synthetic practice notes only.</p>
    <p>Draft base version {version}</p>
    <Link to={cancel}>Cancel</Link>{' '}
    <button disabled={busy || needsRead}>Save booking</button>{' '}
    <button type="button" disabled={busy} onClick={() => void act(true)}>Read latest version</button>
    {needsRead && <p>Read the latest server version before saving again. Your draft is retained.</p>}
    {busy && <p role="status">Waiting for server…</p>}
    {message && <p role={message.error ? 'alert' : 'status'}>{message.text}</p>}
  </form>
}

export default function BookingEditPage({ id, scope, search }: EditorProps) {
  const detail = useQuery({ queryKey: detailKey(scope, id), queryFn: ({ signal }) => readBooking(id, signal) })
  return <section>
    <Heading focusKey={id}>{`Edit booking ${id}`}</Heading>
    {detail.isPending ? <p role="status">Loading booking data…</p> : detail.isError ?
      isStatus(detail.error, 404) ? <p role="alert">Booking not found.</p> :
        <p role="alert">Could not load booking data. <button onClick={() => void detail.refetch()}>Retry booking data</button></p> : <>
        <p>Saved guest name: {detail.data.guestName}</p>
        <p>Saved email: {detail.data.email ?? '(none)'}</p><p>Saved status: {detail.data.status}</p><p>Saved version: {detail.data.version}</p>
        <p>Saved Guest notes: <span data-testid="saved-guest-notes" style={{ whiteSpace: 'pre-wrap' }}>{detail.data.notes || '(none)'}</span></p>
        <Form booking={detail.data} scope={scope} cancel={{ pathname: `/bookings/${id}`, search }} />
      </>}
    <p><Link to={{ pathname: `/bookings/${id}`, search }}>View booking</Link></p>
    <p><Link to={{ pathname: '/bookings', search }}>Back to bookings</Link></p>
  </section>
}
