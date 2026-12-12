# Lesson 45: Guest notes keyboard and offline recovery

Use the [editor lab setup](EDITOR-ROUTES.md) and its **local synthetic Editor**,
not real credentials. This supplies only the Guest notes recovery part of the
saved lesson45 scenes6–14. The lesson20 form model supplies the saved nullable
notes → editable string distinction. This lab uses BK-2048 Maya/version7, not
the narration's BK-1042/Amina. The follow-on [connected guest journey](GUEST-JOURNEY.md)
adds name/email, search and skip-link practice without merging those fixtures.
No durable server or real authentication is implied.

## Run locally

Use the pinned Node24.x/npm dependencies and installed Chromium. From
`booking-lab/`, build the chosen variant and run only the new focused checks:

```sh
npm run build:editor:eager
EDITOR_MODE=editor-eager npx playwright test --config playwright.notes.config.ts
# Optional equivalent lazy variant, same editor and contract:
npm run build:editor:split
EDITOR_MODE=editor-split npx playwright test --config playwright.notes.config.ts
```

These commands do not publish anything. New tests use a disposable loopback
preview at an ephemeral port and shut it down; the existing editor acceptance
suite is separate. For manual practice start the chosen loopback preview as
specified in the editor guide, then open
`/editor-lab/bookings/BK-2048/edit`. Sign in before beginning the record.

## Exercise and expected solution

1. Set aside the pointer. From the edit heading, Tab to Draft status, then Guest
   notes. Enter `Arriving after 8 PM. Please hold the room.` Record the exact
   text and base version7. Labels remain present when the textarea contains text.
2. With the already loaded page, emulate offline in the browser (the automated
   test uses `BrowserContext.setOffline(true)`, **not native DevTools UI**).
   Tab to Save booking and Enter. Expect a failed request, an understandable
   “Could not confirm” alert, no saved success, unchanged draft and base version.
3. Save is intentionally blocked until **Read latest version** succeeds. A
   missing response does not prove the server did not commit; blindly resending
   could overwrite a later update. Shift+Tab/Tab can reach notes and the read
   action. Keep the draft; do not reload while it is unsaved.
4. Restore online. Keyboard-activate Read latest version. Expect an actual read,
   current base version7 in this offline-before-send case, retained notes, and
   re-enabled Save. A failed read must leave Save blocked. Review the draft
   against the saved record before sending anything.
5. Shift+Tab to Save and Enter. Expect one confirmed HTTP200 save, version8,
   disappearance of the prior failure alert and the confirmed saved notes.
   Reload online with Control+R (Command+R on macOS): same-session notes and
   version8 must be returned by the server. This is session persistence only;
   sign-out or server restart discards the fixture.

**Prediction check:** if the server committed but the page lost its response,
Read latest returns version8, not7. Retain the draft, compare with the saved
notes and do not save it again merely to make a success message appear. A stale
captured version still yields409, a Viewer still gets403, and a missing session
still gets401. These outcomes do not permit retrying a write without a fresh read.

## Contract and limits

PATCH retains existing status/captured-version fields. Omitting `notes` preserves
the saved notes for older status-only callers; explicit `notes: ""` clears them.
Saved nullable/absent notes display as an empty draft without treating omission
as a clear operation. Notes are optional strings up to500 JavaScript UTF-16 code
units (matching textarea maxLength); do not trim away user whitespace. Invalid
types/oversize text return422 before mutation; the bounded4KiB JSON budget allows
multibyte notes. The client checks the returned notes and version before reporting
save success. Read-only detail/cache records are still session scoped.

The focused tests cover omission/empty/Unicode bounds, no-change denial or
conflict, mismatched/invalid confirmation, uncertain commit response loss and
failed reconciliation read. Only one controlled Chromium keyboard/offline
journey is asserted. Tests inspect DOM focus and keyboard reachability; they do
not establish visual focus contrast/obscuration, assistive-technology announcement,
all controls/routes, other browsers, mobile, native DevTools traces, all network
failures or hosting readiness. Keep those worksheet fields ungraded until
actually observed. The lab is not a full lesson45 accessibility PASS.
