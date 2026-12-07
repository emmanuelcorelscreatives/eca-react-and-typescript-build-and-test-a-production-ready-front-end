import { useEffect, useState } from 'react'

type State = { state: 'loading' } | { state: 'error' } | { state: 'ready'; bookings: { id: string; guestName: string }[] }

// This lesson33 fixture returns a bare array, unlike lesson30's { bookings } wrapper.
export function BookingDashboard() {
  const [result, setResult] = useState<State>({ state: 'loading' })
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch('http://localhost/api/bookings', { signal: controller.signal })
        if (!response.ok) throw Error('Read failed')
        const data: unknown = await response.json()
        if (!Array.isArray(data)) throw Error('Expected array')
        const bookings = data.map((raw: unknown) => {
          if (typeof raw !== 'object' || raw === null || !('id' in raw) || !('guestName' in raw) ||
              typeof raw.id !== 'string' || typeof raw.guestName !== 'string') throw Error('Bad booking')
          return { id: raw.id, guestName: raw.guestName }
        })
        if (new Set(bookings.map(b => b.id)).size !== bookings.length) throw Error('Duplicate IDs')
        if (!controller.signal.aborted) setResult({ state: 'ready', bookings })
      } catch {
        if (!controller.signal.aborted) setResult({ state: 'error' })
      }
    }
    void load()
    return () => controller.abort()
  }, [])
  if (result.state === 'loading') return <p role="status">Loading bookings…</p>
  if (result.state === 'error') return <p role="alert">Unable to load bookings. Try again.</p>
  return <table><caption>Network fixture bookings</caption><thead><tr><th>Guest</th></tr></thead>
    <tbody>{result.bookings.map(b => <tr key={b.id}><td>{b.guestName}</td></tr>)}</tbody></table>
}
