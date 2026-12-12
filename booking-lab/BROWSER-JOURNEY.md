# Lesson34: connected partially mocked recovery journey

The original lesson34 resource is preserved. It expects a real test account at
`/login`, an independently running test API, and environment-provided credentials.
This lab **does not supply that identity provider**. Do not invent credentials
or treat a synthetic persona as a production/password login.

The existing routed fixture now supports a runnable **adapted** journey with
actual local session/read/save HTTP and one supplied503. Use Node/npm/Chromium
from the [pinned setup](README.md). If dependencies and browser are cached,
no download or install is needed. From `booking-lab/`:

```sh
npm run build:editor:eager
EDITOR_MODE=editor-eager node_modules/.bin/playwright test --config playwright.journey.config.ts
# The same route in the optional lazy variant:
npm run build:editor:split
EDITOR_MODE=editor-split node_modules/.bin/playwright test --config playwright.journey.config.ts
```

Each run starts/stops its own ephemeral loopback preview and uses a fresh session.
No hosted account, service change, environment secret or mail sender is involved.
BK-2048 Maya/version7 is this fixture's input, not BK-1042 or an external account.
The new assertion covers one selected mutation, not every booking behavior.

## Predict and inspect the worked sequence

1. Choose Editor via the supplied local session endpoint; observe Bookings
   heading and URL. Open BK-2048 by its visible link, then Edit booking. Do not
   jump straight to the editor and claim navigation was tested.
2. Enter `Browser journey – supplied synthetic note` in Guest notes. Register
   a one-shot interceptor for **PATCH and exact `/api/bookings/BK-2048` path**;
   only the first matching response is fulfilled with503. Other reads and writes
   pass through. A wildcard URL alone must not turn list/detail reads into errors.
3. Save: expect actual intercepted503, alert, retained exact note, saved version7
   and no changed server record. This failure is **partly mocked**, not a real
   provider outage. The response status alone is not a usable-interface result.
4. The shipped editor requires Read latest version before another uncertain
   write. Expect an actual fresh read, unchanged base7, retained draft and enabled
   Save. This deliberate extra safety step differs from the narration's immediate
   retry; do not remove the guard to make the old example execute unchanged.
5. Save once more through the real fixture: expect HTTP200 with note/version8,
   visible success and old alert gone. Select View booking, then reload detail:
   the exact saved note and version8 must be visible again. No automatic redirect
   is claimed: the existing explicit View booking link is used.

The checked-in test is the worked solution. Before running, predict which
requests are mocked and which server record changes. Compare `intercepted=1`
and `passedWrites=1` with the actual assertions. If detail only showed a version
marker, it would not prove that this chosen note could be read again; the detail
now exposes the confirmed saved note. Do not substitute the editor's unsaved draft.

This is synthetic **same-session** persistence; sign-out or server restart resets
the fixture. A real password/identity provider, external API, headed/manual run,
all browsers, native DevTools, hosting, independent accessibility review and
production acceptance remain unverified. See the [quality guide](QUALITY.md)
for the independent component/network/seeded-regression exercises.
