# Lesson45 connected keyboard guest journey

This extends the same **synthetic BK-2048/Maya** routed editor, not the separate
BK-1042 forms fixture or the narrated BK-1042/Amina example. No data conversion
between those independent checkpoints is implied. L45 scenes3–14 supply the
skip link, combined search/status filter, detail/editor keyboard controls,
notes offline recovery and reload requirements.

From `booking-lab/`, use the existing pinned cached Node/npm/Chromium setup:

```sh
npm run build:editor:eager
EDITOR_MODE=editor-eager node_modules/.bin/playwright test --config playwright.guest.config.ts
npm run build:editor:split
EDITOR_MODE=editor-split node_modules/.bin/playwright test --config playwright.guest.config.ts
```

No install is required if the pinned dependencies/browser are already present.
Tests use one worker, fresh sessions and ephemeral loopback previews. Do not
substitute an existing shared service. They block requests to other origins.
Manual preview instructions remain in [EDITOR-ROUTES.md](EDITOR-ROUTES.md).

## Exercise and expected solution

Choose Editor, then move backward from the list heading through Sign out and
Booking list to **Skip to main content**. Enter must focus the main landmark,
not just scroll it; Tab must continue to Search bookings. Search `Maya`, choose
pending by keyboard and open BK-2048. Browser Back must restore both values.
The query is part of the URL, so changing a filter must not erase the search.

Reopen the result and activate Edit booking. Tab through Guest name, Email,
Draft status and Guest notes, then Cancel and Save booking. Shift+Tab must
return through those controls without a keyboard trap. Labels persist after
input. Cancel returns to detail without a write (unsaved draft is discarded).
Use synthetic name `Maya Chen Updated`, email `maya.updated@example.invalid`
and notes `Arriving after 8 PM. Please hold the room.` Do not use real personal
information; no email is sent.

With the loaded page set browser-emulated offline, keyboard-save: expect request
failure, no success, retained name/email/status/notes and Save blocked until a
fresh read succeeds. Reconnect, read latest, review retained fields, then save
once. Expect version8, actual server read-back and same-session reload with
all three text values intact. The additional read protects against a write that
committed but lost its response. This is browser emulation, not native DevTools
UI evidence. See [notes contract and recovery](GUEST-NOTES.md).

Guest name is required non-whitespace text up to100 UTF16 units. Email is a
required bounded254-unit practice address with a simple whitespace/@/dot check
and browser email validation; this is not mailbox verification. New PATCH fields
are optional for old clients: omission preserves saved name/email, explicit
empty is invalid (unlike optional notes, whose empty string clears). All fields
validate before mutation, and existing role/session/version guards apply to the
whole update. The existing500-unit notes and4KiB body caps remain.

## Verification scope

The focused new test asserts exact keyboard focus at each named stop, skip link
viewport/outline presence, search+status membership/query retention, detail
heading focus, new field draft retention, real200/read-back/reload, optional
field compatibility,422 atomic no-change,409 stale update and normal Viewer403.
The eager/split variants share the same editor and contract. Earlier notes assertions and successful receipts are preserved. The notes
keyboard test now accounts for the new field and Cancel tab stops.

These DOM/computed-style checks are not a full visual contrast/obscuration audit,
screen-reader announcement test or all-browser/mobile acceptance. Name/email
validation is bounded lab validation, not full international email support.
The record remains session-only; no hosting, durable backend, production identity,
native DevTools profiling, timing benefit or whole-course readiness is claimed.
