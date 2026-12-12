# Lessons 38–39: signed-in list, detail and editable route

This is a **local synthetic identity/API simulation**, using the existing
server-state fixture, not hosted authentication or a production release. It is
separate from, and does not replace, the [optional read-only split lab](PERFORMANCE.md).
The existing `/bookings` static checkpoint is unchanged. This lab's basename is
`/editor-lab`; inside it the taught route is `bookings/:bookingId/edit`.

## Requirements, setup and expected results

Use the Node24.x pinned setup, dependency lock and cached/installed Chromium from
[the lab guide](README.md). From `booking-lab/`:

```sh
npm ci
npx playwright install chromium
npm run test:editor
```

This builds two production-compiled variants and tests each using one Chromium
worker and a fresh loopback ephemeral preview server. Only `editor-eager` and
`editor-split` previews opt in to the disposable API; ordinary static previews
remain API-free. No account credentials or cloud resources are needed.

For manual practice, build both with `npm run build:editor:eager` and
`npm run build:editor:split`, then serve **one at a time**:

```sh
npm run preview -- --mode editor-eager --outDir dist/editor-eager --port 4173 --strictPort
# Stop your own preview with Ctrl+C before starting the other variant.
npm run preview -- --mode editor-split --outDir dist/editor-split --port 4173 --strictPort
```

If the port is occupied, choose another unused port; do not stop someone else's
process. Open `/editor-lab/bookings` on the printed local origin. The fixture
requires explicit `127.0.0.1` loopback (supplied by the preview script). Stop
previews after practice; a server restart or sign-out discards its session data.
Build outputs are not standalone production backends or deployment artifacts.

1. Choose **Continue as Editor** before recording. Expect BK-2048 Maya Chen,
   pending version7 and BK-2049 Noah Reed, confirmed version3. These are the
   existing server-state data, **not** the BK-101 static fixture people.
2. Select status `pending`. Open BK-2048 detail. Use **browser Back**. Expect the
   filter and one-row membership to remain. This implements the taught L38
   filter→detail→Back journey, with local persona sign-in outside the recording.
3. From detail open **Edit booking**, retaining `?status=pending`. The URL ends
   `/editor-lab/bookings/BK-2048/edit?status=pending`. Expect heading focus and
   title, draft `pending` and base version7. Change to `confirmed`, save once:
   actual HTTP200, version8, matching server read-back. Refresh the same edit
   URL: the same session shows confirmed/version8. Return to the filtered list:
   no pending row remains.
4. A fresh tab at the edit URL on the **same origin and browser context** reuses
   the fixture cookie; a new private context must choose its own persona. Viewer
   has no editable controls and normal server write requests return403 without
   changing data. This is normal functional authorization, not real sign-in.
5. When a record changes elsewhere, a stale save returns409. The draft and its
   base version remain; **Read latest version** explicitly updates the base while
   keeping the draft. Review before saving again. A network failure is not proof
   that a write failed: read the latest value before another save. Missing
   records, data loading/failure and chunk loading/failure are separate states.

The [Guest notes recovery exercise](GUEST-NOTES.md) extends this same editor
with bounded optional notes, keyboard/offline draft retention, and a mandatory
fresh read before retrying an unconfirmed save. Older status-only callers remain
compatible; explicit empty clears notes while omission preserves them.

The [connected L45 guest journey](GUEST-JOURNEY.md) adds optional bounded name/email
updates to the same versioned contract. It does not add date/room writes or merge
the independent earlier forms fixture.
API state is per disposable session, not durable across sign-out/restart.

## Like-for-like lazy editor change

`App.tsx` has one existing edit route; only its component adapter changes with
build mode. The eager adapter re-exports `BookingEditPage`; `LazyEditor` declares
`lazy(() => import('./BookingEditPage'))` at module top level and puts only that
editor under Suspense. Both use the **same** default-export editor component,
ID, field validation, data reads, version check, saved result and route path.
Shared list, detail, identity and navigation remain outside the boundary. No
heavy fake dependency is added to manufacture a splitting win.

The split suite asserts a separate dynamic entry and observes the actual chunk
request after edit navigation, not on list load. It deliberately holds that
request to observe “Loading booking editor…” with navigation/sign-out still
available, then releases it and checks heading focus. A later editor visit in
the same page uses the resolved import. Fresh direct edit loads as well.

A separate browser interception aborts the editor chunk to check the error
boundary. It shows **Booking editor unavailable**, retains navigation, and
provides **Reload editor page**. Remove the test failure/restore connectivity and
reload the same URL to fetch a fresh module graph. React caches a rejected lazy
import; merely re-rendering it is not a reliable retry. Reload discards any
unsaved page draft, so it is deliberately not an automatic write retry. These
controlled failures are test simulations, not provider failures or outages.

## Profiling exercise: evidence still required

Use the original L38 worksheet and narration for **three actual load traces and
three actual runtime traces** on one machine, same build, data, filter, viewport,
Fast4G/4x settings, cache state and signed-in persona. Record the exact revision,
mode and preview command. Keep sign-in outside captures. Do not compare this
preview's numbers with the static read-only lab, a dev server, or another host.
Capture Network transferred/resource sizes, actual data requests, screenshots,
Main-thread tasks and scripting/rendering/painting. No timings are prefilled.

For L39, record initial JS transfer and the same chosen list usability measure
for eager and split; separately record first-editor code wait and data readiness.
Observe the slower-network fallback manually, then restore baseline conditions.
Check fresh direct edit, repeat navigation and normal booking-data states. Make
keep/revise/remove decisions from repeatable observations; a test PASS or a
separate file does not prove a benefit. A small editor may not justify a split.

**Exercise/solution:** predict filter membership after saving confirmed; it is
zero under pending, then one for Maya under confirmed. Predict a stale version7
save after an independent version8 update: expect409, not a second success.
Predict a blocked editor chunk: loading status with shell retained; an aborted
chunk instead needs the error boundary, not endless Suspense. Compare with
`editor-tests/editor.spec.ts`; never change tests to hide those outcomes.

Verified scope is functional Chromium regression on a disposable same-origin
fixture. Full DevTools traces, optimization benefit, real identity, production
security/availability, durable storage, all-browser/accessibility review and
real hosting/rollback still require separate evidence.
