import { randomUUID } from 'node:crypto'

const statuses = new Set(['pending', 'confirmed', 'cancelled'])
const initial = [
  { id: 'BK-2048', guestName: 'Maya Chen', email: 'maya@example.invalid', status: 'pending', version: 7, notes: null },
  { id: 'BK-2049', guestName: 'Noah Reed', email: 'noah@example.invalid', status: 'confirmed', version: 3, notes: null },
]

// Disposable loopback fixture: choosing a persona is NOT real authentication.
export function bookingFixture({ editorPreview = false } = {}) {
  const sessions = new Map()
  function attach(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost')
        if (!url.pathname.startsWith('/api/')) return next()
        const reply = (code, body, cookie) => {
          res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(cookie ? { 'Set-Cookie': cookie } : {}) })
          res.end(JSON.stringify(body))
        }
        const readBody = async () => {
          const chunks = []
          let length = 0
          for await (const chunk of req) {
            length += chunk.length
            if (length > 4096) throw Error('Fixture body too large')
            chunks.push(chunk)
          }
          return JSON.parse(Buffer.concat(chunks).toString('utf8'))
        }
        const token = /(?:^|;\s*)booking_lab=([a-f0-9-]+)/.exec(req.headers.cookie ?? '')?.[1]
        if (sessions.get(token)?.expiresAt <= Date.now()) sessions.delete(token)
        const session = sessions.get(token)
        const cookie = (value, age) => `booking_lab=${value}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${age}`
        try {
          if (req.method !== 'GET' && req.headers.origin !== `http://${req.headers.host}`) return reply(403, { message: 'Use the local lab origin.' })
          if (url.pathname === '/api/session') {
            if (req.method === 'GET') return reply(200, { account: session?.account ?? null, scope: session?.scope ?? null })
            if (req.method === 'DELETE') {
              sessions.delete(token)
              return reply(200, { account: null, scope: null }, cookie('', 0))
            }
            if (req.method === 'POST') {
              const { account } = await readBody()
              if (account !== 'viewer' && account !== 'editor') return reply(400, { message: 'Choose a listed test persona.' })
              sessions.delete(token)
              // Keep the disposable process bounded even if tests abandon cookies.
              if (sessions.size >= 100) sessions.delete(sessions.keys().next().value)
              const key = randomUUID(), scope = randomUUID()
              sessions.set(key, { account, scope, expiresAt: Date.now() + 1800000, records: structuredClone(initial) })
              return reply(200, { account, scope }, cookie(key, 1800))
            }
            return reply(405, { message: 'Method not supported.' })
          }
          if (!session) return reply(401, { message: 'Sign in again.' })
          if (url.pathname === '/api/bookings' && req.method === 'GET') {
            const filter = url.searchParams.get('status')
            if (filter && !statuses.has(filter)) return reply(400, { message: 'Invalid filter.' })
            return reply(200, { bookings: session.records.filter(b => !filter || b.status === filter) })
          }
          const id = /^\/api\/bookings\/([A-Z0-9-]+)$/.exec(url.pathname)?.[1]
          if (!id) return reply(404, { message: 'Not found.' })
          if (req.method === 'PATCH' && session.account !== 'editor') return reply(403, { message: 'This persona cannot edit bookings.' })
          const record = session.records.find(x => x.id === id)
          if (!record) return reply(404, { message: 'Booking not found.' })
          if (req.method === 'GET') return reply(200, record)
          if (req.method !== 'PATCH') return reply(405, { message: 'Method not supported.' })
          const body = await readBody()
          const { status, version } = body
          const hasName = Object.hasOwn(body, 'guestName')
          const hasEmail = Object.hasOwn(body, 'email')
          if (hasName && (typeof body.guestName !== 'string' || !body.guestName.trim() || body.guestName.length > 100)) return reply(422, { message: 'Provide a guest name of 1–100 characters.' })
          if (hasEmail && (typeof body.email !== 'string' || body.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))) return reply(422, { message: 'Provide a valid practice email.' })
          const hasNotes = Object.hasOwn(body, 'notes')
          if (hasNotes && (typeof body.notes !== 'string' || body.notes.length > 500)) return reply(422, { message: 'Guest notes must be text of at most 500 characters.' })
          if (!statuses.has(status) || !Number.isSafeInteger(version)) return reply(422, { message: 'Provide a valid status and captured version.' })
          await new Promise(resolve => setTimeout(resolve, 350))
          if (sessions.get(token) !== session || session.expiresAt <= Date.now()) return reply(401, { message: 'Sign in again.' })
          if (record.version !== version) return reply(409, { message: 'The booking has a newer version.' })
          if (hasName) record.guestName = body.guestName
          if (hasEmail) record.email = body.email
          if (hasNotes) record.notes = body.notes // Omission preserves; explicit empty clears.
          record.status = status
          record.version += 1
          return reply(200, record)
        } catch {
          return reply(400, { message: 'Invalid fixture request.' })
        }
      })
  }
  function attachEditorRoutes(server) {
      server.middlewares.use((req, _res, next) => {
        const path = new URL(req.url, 'http://localhost').pathname
        if (/^\/editor-lab(?:\/bookings(?:\/[A-Z0-9-]+(?:\/edit)?)?)?\/?$/.test(path)) req.url = '/editor-lab.html'
        next()
      })
  }
  return {
    name: 'local-booking-fixture',
    configureServer(server) { attach(server); attachEditorRoutes(server) },
    configurePreviewServer(server) {
      // Deliberately unavailable in normal static previews and on non-loopback hosts.
      if (!editorPreview) return
      if (server.config.preview.host !== '127.0.0.1') throw Error('Editor practice preview requires explicit IPv4 loopback')
      attach(server)
      attachEditorRoutes(server)
    },
  }
}
