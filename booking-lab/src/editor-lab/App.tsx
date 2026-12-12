import { Component, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, Navigate, Route, Routes, useLocation, useParams, useSearchParams } from 'react-router'
import './accessibility.css'
import EditorRoute from '#booking-editor'
import { identity, jsonWrite, listBookings, readBooking, type Account } from '../server-state/api'
import { bookingKeys, detailKey, Heading, isStatus, readFilter, sessionKey, statuses, type Persona } from './shared'

function BookingList({ scope }: Persona) {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const filter = readFilter(params.get('status'))
  const list = useQuery({ queryKey: [...bookingKeys(scope), 'list', filter], queryFn: ({ signal }) => listBookings(filter, signal) })
  const shown = list.data?.filter(b => b.guestName.toLowerCase().includes(query.trim().toLowerCase()) || b.id.toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    <Heading>Bookings</Heading>
    <label>Search bookings <input type="search" defaultValue={query} onChange={event => {
      const next = new URLSearchParams(params)
      if (event.target.value) next.set('q', event.target.value); else next.delete('q')
      setParams(next, { replace: true })
    }} /></label>
    <label>Status filter <select value={filter} onChange={event => {
      const value = readFilter(event.target.value)
      const next = new URLSearchParams(params)
      if (value === 'all') next.delete('status'); else next.set('status', value)
      setParams(next, { replace: true })
    }}><option value="all">All</option>{statuses.map(status => <option key={status}>{status}</option>)}</select></label>
    {list.isPending ? <p role="status">Loading bookings…</p> : list.isError ?
      <p role="alert">Could not load bookings. <button onClick={() => void list.refetch()}>Retry list</button></p> :
      shown?.length === 0 ? <p>No bookings match this filter.</p> : <ul>{shown?.map(b => <li key={b.id}>
        <Link to={{ pathname: `/bookings/${b.id}`, search: params.toString() }}>{b.id} — {b.guestName}</Link> ({b.status})
      </li>)}</ul>}
  </>
}

function Detail({ account, scope }: Persona) {
  const id = useParams().bookingId ?? ''
  const { search } = useLocation()
  const detail = useQuery({ queryKey: detailKey(scope, id), queryFn: ({ signal }) => readBooking(id, signal) })
  return <>
    <Heading focusKey={id}>{`Booking ${id}`}</Heading>
    {detail.isPending ? <p role="status">Loading booking data…</p> : detail.isError ?
      isStatus(detail.error, 404) ? <p role="alert">Booking not found.</p> :
        <p role="alert">Could not load booking data. <button onClick={() => void detail.refetch()}>Retry booking data</button></p> : <>
        <p>{detail.data.guestName}</p>
        <p>Guest notes: <span data-testid="detail-guest-notes" style={{ whiteSpace: 'pre-wrap' }}>{detail.data.notes || '(none)'}</span></p><p>Saved status: {detail.data.status}</p><p>Saved version: {detail.data.version}</p>
        {account === 'editor' && <Link to={{ pathname: `/bookings/${id}/edit`, search }}>Edit booking</Link>}
      </>}
    <p><Link to={{ pathname: '/bookings', search }}>Back to bookings</Link></p>
  </>
}

class EditorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <section><Heading>Booking editor unavailable</Heading>
      <p role="alert">Could not open the editor. Reload to try a fresh page, or return to the list.</p>
      <button onClick={() => window.location.reload()}>Reload editor page</button>
      <p><Link to="/bookings">Return to bookings</Link></p>
    </section>
  }
}

function EditGate(persona: Persona) {
  const id = useParams().bookingId ?? ''
  const { search } = useLocation()
  if (persona.account !== 'editor') return <>
    <Heading>Edit not permitted</Heading><p role="alert">This test persona cannot edit bookings.</p>
    <Link to={{ pathname: `/bookings/${id}`, search }}>View booking</Link>
  </>
  return <EditorBoundary key={id}><EditorRoute key={id} id={id} search={search} scope={persona.scope} /></EditorBoundary>
}

export default function App() {
  const cache = useQueryClient()
  const auth = useQuery({ queryKey: sessionKey, queryFn: ({ signal }) => identity({ signal }) })
  const change = useMutation({
    mutationFn: (account: Account | null) => identity(account ? jsonWrite('POST', { account }) : { method: 'DELETE' }),
    onSuccess: async next => {
      cache.setQueryData(sessionKey, next)
      const filter = { queryKey: ['routed-bookings'], predicate: (q: { queryKey: readonly unknown[] }) => q.queryKey[1] !== next.scope }
      await cache.cancelQueries(filter)
      cache.removeQueries(filter)
    },
    onError: () => cache.invalidateQueries({ queryKey: sessionKey }),
  })
  const persona = auth.data
  if (auth.isPending || change.isPending) return <main><p role="status">Checking test session…</p></main>
  if (auth.isError) return <main><Heading>Session unavailable</Heading><p role="alert">Could not check test session.</p>
    <button onClick={() => void auth.refetch()}>Retry session</button></main>
  if (!persona?.account) return <main><Heading>Choose a test persona</Heading>
    <p>Disposable local simulation; no real sign-in or credentials.</p>
    {change.isError && <p role="alert">Could not change test session.</p>}
    <button onClick={() => change.mutate('viewer')}>Continue as Viewer</button>{' '}
    <button onClick={() => change.mutate('editor')}>Continue as Editor</button>
  </main>
  return <>
    <a className="skip-link" href="#booking-main" onClick={event => {
      event.preventDefault()
      document.getElementById('booking-main')?.focus()
    }}>Skip to main content</a>
    <header><nav aria-label="Booking navigation"><Link to="/bookings">Booking list</Link></nav>
      <p>Signed in as {persona.account} (local persona).</p><button onClick={() => change.mutate(null)}>Sign out</button>
      {change.isError && <p role="alert">Could not change test session.</p>}
    </header>
    <main id="booking-main" tabIndex={-1} key={persona.scope}><Routes>
      <Route index element={<Navigate replace to="/bookings" />} />
      <Route path="bookings" element={<BookingList {...persona} />} />
      <Route path="bookings/:bookingId" element={<Detail {...persona} />} />
      <Route path="bookings/:bookingId/edit" element={<EditGate {...persona} />} />
      <Route path="*" element={<Heading>Booking page not found</Heading>} />
    </Routes></main>
  </>
}
