export type Status = 'pending' | 'confirmed' | 'cancelled'
export type Account = 'viewer' | 'editor'
export type Booking = { id: string; guestName: string; status: Status; version: number; notes?: string | null; email?: string }
export type Identity = { account: Account; scope: string } | { account: null; scope: null }
export type Filter = 'all' | Status

export class ApiError extends Error {
  constructor(readonly status: number) { super(`Booking fixture request failed (${status})`) }
}

export async function request(url: string, options?: RequestInit): Promise<unknown> {
  const res = await fetch(url, options)
  if (!res.ok) throw new ApiError(res.status)
  return res.json()
}

function object(raw: unknown): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw Error('Expected an object')
  return raw as Record<string, unknown>
}

export function statusValue(value: unknown): value is Status {
  return value === 'pending' || value === 'confirmed' || value === 'cancelled'
}

export function decodeBooking(raw: unknown): Booking {
  const { id, guestName, status, version, notes, email } = object(raw)
  if (typeof id !== 'string' || !id || typeof guestName !== 'string' || !guestName || !statusValue(status) ||
      typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1) throw Error('Invalid booking record')
  if (notes !== undefined && notes !== null && (typeof notes !== 'string' || notes.length > 500)) throw Error('Invalid guest notes')
  if (email !== undefined && (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) throw Error('Invalid guest email')
  return { id, guestName, status, version, ...(email !== undefined ? { email } : {}), ...(notes !== undefined ? { notes } : {}) }
}

export async function identity(options?: RequestInit): Promise<Identity> {
  const { account, scope } = object(await request('/api/session', options))
  if (account === null && scope === null) return { account, scope }
  if ((account === 'editor' || account === 'viewer') && typeof scope === 'string' && scope) return { account, scope }
  throw Error('Invalid identity response')
}

export async function listBookings(filter: Filter, signal: AbortSignal) {
  const { bookings } = object(await request(filter === 'all' ? '/api/bookings' : `/api/bookings?status=${filter}`, { signal }))
  if (!Array.isArray(bookings)) throw Error('Expected the bookings collection')
  const result = bookings.map(decodeBooking)
  if (new Set(result.map(b => b.id)).size !== result.length) throw Error('Duplicate booking identity')
  return result
}

const detailUrl = (id: string) => `/api/bookings/${encodeURIComponent(id)}`

export async function readBooking(id: string, signal: AbortSignal) {
  const record = decodeBooking(await request(detailUrl(id), { signal }))
  if (record.id !== id) throw Error('Detail identity mismatch')
  return record
}

export async function updateBooking(id: string, status: Status, version: number, notes?: string, guest?: { guestName: string; email: string }) {
  const record = decodeBooking(await request(detailUrl(id), jsonWrite('PATCH', { status, version, ...guest, ...(notes !== undefined ? { notes } : {}) })))
  if (guest && (record.guestName !== guest.guestName || record.email !== guest.email)) throw Error('Guest details confirmation mismatch')
  if (notes !== undefined && record.notes !== notes) throw Error('Guest notes confirmation mismatch')
  if (record.id !== id || record.status !== status || record.version !== version + 1) throw Error('Unexpected update confirmation')
  return record
}

export function jsonWrite(method: 'PATCH' | 'POST', payload: object): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
}
