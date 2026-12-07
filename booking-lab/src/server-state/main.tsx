import { useRef, useState } from 'react'
import { QueryClient, QueryClientProvider, useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { mount } from '../mount'
import { ApiError, identity, jsonWrite, listBookings, readBooking, statusValue, updateBooking, type Account, type Booking, type Filter, type Status } from './api'

const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
const sessionKey = ['identity'] as const
const listKey = (scope: string) => ['bookings', scope, 'list'] as const
const detailKey = (scope: string, id: string) => ['bookings', scope, 'detail', id] as const
const editKey = (scope: string) => ['edit-booking', scope] as const
const options: Status[] = ['pending', 'confirmed', 'cancelled']

function errorText(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Session ended. Sign in again.'
    if (error.status === 403) return 'This account cannot edit bookings.'
    if (error.status === 409) return 'Version conflict. Your draft was kept; read the latest version before trying again.'
  }
  return 'Could not confirm the save. Check the latest server record before retrying.'
}

function Editor({ booking, scope }: { booking: Booking; scope: string }) {
  const [draft, setDraft] = useState(booking.status)
  const [version, setVersion] = useState(booking.version)
  const [message, setMessage] = useState<{ text: string; error: boolean }>()
  const lock = useRef(false)
  const [reading, setReading] = useState(false)
  const cache = useQueryClient()
  const key = detailKey(scope, booking.id)
  const currentScope = () => cache.getQueryData<{ scope: string }>(sessionKey)?.scope === scope
  const mutation = useMutation({
    mutationKey: editKey(scope),
    mutationFn: ({ status, base }: { status: Status; base: number }) => updateBooking(booking.id, status, base),
    onMutate: async ({ status }) => {
      await cache.cancelQueries({ queryKey: key, exact: true })
      const previous = cache.getQueryData<Booking>(key)
      if (previous && currentScope()) cache.setQueryData(key, { ...previous, status })
      return previous
    },
    onError: (_error, _vars, previous) => {
      if (previous && currentScope()) cache.setQueryData(key, previous)
    },
    onSuccess: saved => {
      if (!currentScope()) return
      cache.setQueryData(key, saved)
      setVersion(saved.version)
    },
    onSettled: async () => {
      if (!currentScope()) return
      // Update list membership from the server; only detail was speculative.
      await Promise.all([
        cache.invalidateQueries({ queryKey: listKey(scope) }),
        cache.invalidateQueries({ queryKey: key, exact: true }),
      ])
    },
  })
  async function save() {
    if (lock.current) return
    lock.current = true
    setMessage(undefined)
    try {
      const result = await mutation.mutateAsync({ status: draft, base: version })
      setMessage({ text: `Booking saved. Version ${result.version}.`, error: false })
    } catch (error) {
      setMessage({ text: errorText(error), error: true })
    } finally { lock.current = false }
  }
  async function readLatest() {
    if (lock.current) return
    lock.current = true
    setMessage(undefined)
    setReading(true)
    try {
      const fresh = await readBooking(booking.id, new AbortController().signal)
      if (!currentScope()) return
      cache.setQueryData(key, fresh)
      setVersion(fresh.version)
      setMessage({ text: `Now editing version ${fresh.version}. Review your retained draft before saving.`, error: false })
    } catch (error) { setMessage({ text: errorText(error), error: true }) }
    finally { lock.current = false; setReading(false) }
  }
  return <section aria-label="Booking editor">
    <label>Draft status <select value={draft} disabled={mutation.isPending || reading} onChange={event => {
      if (statusValue(event.target.value)) setDraft(event.target.value)
    }}>{options.map(status => <option key={status}>{status}</option>)}</select></label>
    <p>Draft base version {version}</p>
    <button disabled={mutation.isPending || reading} onClick={() => void save()}>Save booking</button>{' '}
    <button disabled={mutation.isPending || reading} onClick={() => void readLatest()}>Use latest version</button>
    {mutation.isPending && <p role="status">Saving (detail is provisional)…</p>}
    {message && <p role={message.error ? 'alert' : 'status'}>{message.text}</p>}
  </section>
}

function Bookings({ account, scope }: { account: Account; scope: string }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [selected, select] = useState('BK-2048')
  const writing = useIsMutating({ mutationKey: editKey(scope) }) !== 0
  const list = useQuery({ queryKey: [...listKey(scope), filter], queryFn: ({ signal }) => listBookings(filter, signal) })
  const detail = useQuery({ queryKey: detailKey(scope, selected), queryFn: ({ signal }) => readBooking(selected, signal) })
  return <>
    <section aria-label="Booking list">
      <label>List filter <select value={filter} onChange={event => {
        const value = event.target.value
        if (value === 'all' || statusValue(value)) setFilter(value)
      }}><option value="all">All</option>{options.map(status => <option key={status}>{status}</option>)}</select></label>
      {list.isPending ? <p role="status">Loading bookings…</p> : list.isError ?
        <div role="alert">Could not load bookings. <button onClick={() => void list.refetch()}>Try again</button></div> :
        list.data.length === 0 ? <p>No bookings match this filter.</p> :
        <ul>{list.data.map(b => <li key={b.id}><button disabled={writing} onClick={() => select(b.id)}>{b.id} – {b.guestName}</button> ({b.status})</li>)}</ul>}
    </section>
    <section aria-label="Booking detail">
      {detail.isPending ? <p role="status">Loading detail…</p> : !detail.data ?
        <p role="alert">Could not load booking detail.</p> : <>
          <h2>Booking {detail.data.id}</h2>
          <p>Detail status: {detail.data.status}</p><p>Server version: {detail.data.version}</p>
          {detail.isError && <p role="alert">Could not refresh detail; displayed data may be stale.</p>}
          {account === 'editor' && <Editor key={selected} booking={detail.data} scope={scope} />}
        </>}
    </section>
  </>
}

function App() {
  const auth = useQuery({ queryKey: sessionKey, queryFn: () => identity() })
  const switchAccount = useMutation({
    mutationFn: (account: Account | null) => identity(account ? jsonWrite('POST', { account }) : { method: 'DELETE' }),
    onSuccess: async next => {
      client.setQueryData(sessionKey, next)
      await client.cancelQueries({ queryKey: ['bookings'] })
      client.removeQueries({ queryKey: ['bookings'], predicate: query => query.queryKey[1] !== next.scope })
    },
    onError: async () => { await client.invalidateQueries({ queryKey: sessionKey }) },
  })
  return <main>
    <h1>Booking server-state lab</h1>
    <p>Local synthetic test personas; not a production sign-in.</p>
    {switchAccount.isError && <p role="alert">Could not change test session.</p>}
    {auth.isError ? <p role="alert">Could not check session. <button onClick={() => void auth.refetch()}>Try session again</button></p> :
      auth.isPending || switchAccount.isPending ? <p role="status">Checking account…</p> :
      auth.data.account === null ? <>
        <button onClick={() => switchAccount.mutate('viewer')}>Continue as Viewer</button>{' '}
        <button onClick={() => switchAccount.mutate('editor')}>Continue as Editor</button>
      </> : <>
        <p>Signed in as {auth.data.account}.</p><button onClick={() => switchAccount.mutate(null)}>Sign out</button>
        <Bookings key={auth.data.scope} account={auth.data.account} scope={auth.data.scope} />
      </>}
  </main>
}

mount(<QueryClientProvider client={client}><App /></QueryClientProvider>)
