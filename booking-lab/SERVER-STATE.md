# Server state, refused writes and captured versions

This added companion makes [lessons 26–31](../modules/06/lessons/26-data-fetching/README.md)
concrete using one **new synthetic** fixture. It implements the documented
lesson 30 example mapping, not a recovered missing original identity service.
Run `npm ci`, `npm run dev`, then open `/server-state.html`. Run the browser
checks with `npm run test:e2e -- e2e/server-state.spec.ts` (Chromium required).
The same configuration and full-suite command are in [the setup guide](README.md).

## Fixture boundary and reset

Vite's development middleware supplies the loopback `/api` handlers. Static
`dist/` files alone do **not** run these endpoints. Do not deploy this fixture
or bind it to a public interface. It has no password or production identity
provider: anyone using the local page can choose Editor. The server's check
illustrates authorization relative to that chosen test session, not secure
real-world authentication or an assessment of any hosted provider.

Each sign-in creates a separate disposable snapshot with:

| ID | Guest | Initial status | Initial version |
|---|---|---|---:|
| BK-2048 | Maya Chen | pending | 7 |
| BK-2049 | Noah Reed | confirmed | 3 |

Viewer can read but cannot PATCH. Editor can read and PATCH. A process-memory
session is referenced by an HttpOnly, SameSite cookie; no role header or UI
claim authorizes a write. Sessions expire after 30 minutes and are invalidated
on sign-out; sign-in resets the records. Stopping the dev server loses all
fixture sessions and records. Closing a page alone is not persistent cleanup;
sign out or stop your lab process. Never enter real guest data or credentials.

## Exercise and worked results

1. **Read and deny.** Choose Viewer. Expect a loaded list and detail, but no
   editor. From the browser console send a direct request, independent of the
   hidden control:

   ```js
   await fetch('/api/bookings/BK-2048', {
     method: 'PATCH',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ status: 'confirmed', version: 7 }),
   }).then(r => r.status)
   ```

   Expect403. A fresh GET must still show pending/version7. Sign out and repeat:
   expect401. These are actual local HTTP responses, unlike lesson24's function
   return values. The endpoint, not the hidden control, makes this decision.
2. **Confirm and invalidate.** Choose Editor. Set List filter to pending and
   Draft status to confirmed. Save once. Detail is provisional while Saving is
   shown. After the accepted response and refetch, expect confirmed/version8;
   this booking leaves the pending list. BK-2049 is unaffected. The list and
   detail have account-scoped keys, and the success invalidates list variants
   plus the exact affected detail. Buttons prevent overlapping UI mutations;
   the fixture also compares versions server-side.
3. **Observe a real conflict.** Sign out/in as Editor to reset. Without using
   the Save button, issue the console request above: expect200. The visible
   editor still holds version7. Set its draft to cancelled and Save: expect409,
   a retained cancelled draft with base7, and the refetched confirmed/version8
   detail. No saved confirmation is shown. Choose Use latest version, review
   the retained draft, then Save: expect cancelled/version9. Do not silently
   replace a captured version when a background query refreshes.
4. **Verify independence.** Sign out and choose Viewer. Expect the new fixture's
   pending/version7, not the previous editor's cached value. Signing out during
   a write invalidates the old session; late results cannot populate another
   account's cache. New sessions reset data by design, not because production
   records should be per-login copies.
5. **Error and decoder tests.** Read `e2e/server-state.spec.ts`: a malformed
   intercepted collection and an aborted PATCH test decoder/error behavior.
   They are deliberately intercepted browser cases, not evidence of server
   denial. A network error is ambiguous: a client cannot know whether a real
   server committed before the connection broke. Reconcile before retrying;
   never describe every such error as a definitely reversed server write.

## Contract and implementation to inspect

- `GET /api/session` → `{ account, scope }`; POST with `{ account }` selects a
  test persona; DELETE signs out. Never copy the cookie into reports.
- `GET /api/bookings?status=pending` → `{ bookings: Booking[] }`.
- `GET /api/bookings/:id` → `Booking`.
- `PATCH /api/bookings/:id` with `{ status, version }` → updated `Booking`;
  unknown session401, Viewer403, stale version409, invalid fields422.
- `Booking` contains nonempty `id` and `guestName`, a listed status, and a
  positive safe-integer version. The decoder checks successful bodies; a type
  assertion alone cannot validate network input.
- UI source: `src/server-state/api.ts` and `main.tsx`. Server:
  `fixtures/booking-api.mjs`. Writes are synchronous after the synthetic delay
  and current-session/version recheck; this single-process implementation is
  not a distributed transaction or database locking recipe.

This exercises query, mutation and session boundaries. It does not complete the
course's deployment, performance, full accessibility, review or rollback work.
Record your own actual observations in the original lesson 30/31 worksheets.
