import { useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { readBooking, statusValue, updateBooking, type Booking } from '../server-state/api'
import { bookingKeys, detailKey, Heading, isStatus, sessionKey, statuses } from './shared'

export type EditorProps = { id: string; scope: string; search: string }

function Form({ booking, scope }: { booking: Booking; scope: string }) {
  const cache = useQueryClient()
  const [draft, setDraft] = useState(booking.status)
  const [version, setVersion] = useState(booking.version)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; error: boolean }>()
  const lock = useRef(false)
  const current = () => cache.getQueryData<{ scope: string }>(sessionKey)?.scope === scope
  async function act(readLatest: boolean) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setMessage(undefined)
    try {
      const saved = readLatest ? await readBooking(booking.id, new AbortController().signal) :
        await updateBooking(booking.id, draft, version)
      if (!current()) return
      cache.setQueryData(detailKey(scope, booking.id), saved)
      setVersion(saved.version)
      await cache.invalidateQueries({ queryKey: [...bookingKeys(scope), 'list'] })
      setMessage({ error: false, text: readLatest ? `Now editing version ${saved.version}. Review your retained draft.` : `Booking saved. Version ${saved.version}.` })
    } catch (error) {
      if (!current()) return
      setMessage({ error: true, text: isStatus(error, 409) ? 'Version conflict. Draft kept. Read the latest version before saving again.' :
        isStatus(error, 401) ? 'Session ended. Sign out and choose a test persona again.' :
        isStatus(error, 403) ? 'This account cannot edit bookings.' :
        'Could not confirm the save or read. Draft kept. Read the latest version before retrying.' })
    } finally { lock.current = false; setBusy(false) }
  }
  return <form onSubmit={event => { event.preventDefault(); void act(false) }}>
    <label>Draft status <select disabled={busy} value={draft} onChange={event => {
      if (statusValue(event.target.value)) setDraft(event.target.value)
    }}>{statuses.map(status => <option key={status}>{status}</option>)}</select></label>
    <p>Draft base version {version}</p>
    <button disabled={busy}>Save booking</button>{' '}
    <button type="button" disabled={busy} onClick={() => void act(true)}>Read latest version</button>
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
        <p>{detail.data.guestName}</p><p>Saved status: {detail.data.status}</p><p>Saved version: {detail.data.version}</p>
        <Form booking={detail.data} scope={scope} />
      </>}
    <p><Link to={{ pathname: `/bookings/${id}`, search }}>View booking</Link></p>
    <p><Link to={{ pathname: '/bookings', search }}>Back to bookings</Link></p>
  </section>
}
