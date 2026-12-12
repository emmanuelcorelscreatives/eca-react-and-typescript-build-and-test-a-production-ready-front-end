# Reproduce the automated-quality stage

From this directory with the [locked setup](README.md) installed:

```sh
npm run test:unit
npm run test:e2e
npm run test:all
```

The Vitest suite runs in jsdom with one worker; Playwright uses its separately
configured Chromium and starts its own loopback dev server. There is no live
identity-provider requirement for these tests. Do not put real credentials in
any fixture. Unit tests pin MSW 3.0.9 with `onUnhandledFrame: 'error'` (MSW 2 used
`onUnhandledRequest`; mixing those options is a type error). An extra test sends
an unmatched localhost request and verifies rejection rather than relying only
on a configuration claim. Unit tests use MSW with unexpected requests rejected, runtime
handlers reset and DOM cleanup after each test; they do not call a live API.

## Inputs and solutions

- Lesson32's three BK-1042/1043/1044 status records and original accessible
  assertions are extracted in `src/quality/components/BookingList.test.tsx`.
  `BookingList.tsx` and `types/booking.ts` supply the previously absent component
  and type. Select Confirmed: expect 1 of 3 and Avery Chen only. This is not the
  lesson6 three-row fixture despite similar names.
- Lesson33's two `booking-1042/1043` records, handlers and original delayed/error
  tests are extracted under `src/quality/test/` and `components/`. The supplied
  `BookingDashboard.tsx` makes the normal request and validates the minimal
  fields it consumes. Delayed response: Loading first, then Avery Stone's row;
  503: alert and no successful row. It expects a **bare array**, unlike the
  `{ bookings }` wrapper in [the server-state companion](SERVER-STATE.md).
  Do not swap those handlers without adapting the decoder.
- Lesson35's independent isolation example is `e2e/booking-isolation.spec.ts`.
  Run `npm run test:e2e -- e2e/booking-isolation.spec.ts --repeat-each=5 --retries=0`.
  Editing one shallow-copy fixture must not change the next test's initial
  state. Its fields are strings; nested mutable values need separate copies.
- Lesson37's original component and three tests are extracted to
  `src/quality/regression/`. They check 6 accepted, 7 rejected with retained
  draft, and 0 rejected. No fixture-specific values are changed to pass tests.

## Green–red–green exercise

1. Run `npm run test:unit -- src/quality/regression/BookingEditor.test.tsx`.
   Expect all three cases to pass.
2. In `src/quality/regression/BookingEditor.tsx`, remove **only** `|| count > 6`
   from the production condition. Do not change a test or the lower bound.
3. Run the same command. Expect `rejects seven guests and keeps the draft` to
   fail because no validation alert appears and the invalid save path is taken.
4. Restore the upper-bound condition and rerun: expect three passes. Then run
   the full suite. Keep actual diagnostics and your explanation in lesson37's
   review record. A green seeded run is not success: investigate whether the
   changed production path is covered by the unchanged test.

The examples here make the supplied reference tests executable, not a claim
that every production component is tested. The 13 browser journeys in the other
files exercise the actual guided checkpoints and disposable server-state app.
Lesson34's email/password/Notes journey describes a different real API contract;
it cannot run unchanged against a persona/status-only fixture. Do not invent
credentials or present a substituted scenario as that hosted journey. Full
accessibility, performance, delivery/rollback and capstone acceptance remain
separate checks.

## Connected local L34 adaptation

The [browser journey exercise and worked test](BROWSER-JOURNEY.md) now follows
local persona→list→detail→editor→one intercepted503→freshread→real-save→detail
reload and verifies saved notes. It remains explicitly adapted, not the original
real-account/password example or a hosted API claim. Existing identity and
uncertain-write guards are preserved.
