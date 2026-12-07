# Booking dashboard: runnable guided-build checkpoints

This project makes the saved lessons 6, 7, 12, 18 and 24 reproducible without
manually reconstructing missing project configuration. It is **not** a completed
production application, hosted release, live backend, or the entire course
capstone. The original example data and independent stage boundaries are kept.
All names are synthetic; no emails, payments or external API calls are sent.

## Prerequisites and setup

Use Node.js 24.22.2 or a later 24.x patch, and record your actual Node/npm
versions. The checked package-lock pins the dependency tree. From this folder:

```sh
node --version
npm --version
npm ci
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
npm run dev
```

Open the exact local URL Vite prints. Stop it with Ctrl+C when finished. The
browser tests start their own loopback-only server on port 4317 and stop it
when finished. Keep that port free; no existing server is reused. If it is in use,
choose another free port (do not stop another process):
`BOOKING_LAB_PORT=54319 npm run test:e2e`. The value must be 1024–65535;
a collision fails rather than attaching to an unrelated server. Installing
Chromium downloads a test browser and may need operating-system libraries; do
not install or change shared host services just to follow this lab. The build
writes local `dist/` assets, not a deployment. Neither install nor test success
proves a secure production release. Preserve package.json and package-lock.json
together; do not replace locked versions with `latest` to hide diagnostics.

## Pages, inputs, and worked outcomes

| Page | Source lesson and files | Expected checkpoint |
|---|---|---|
| `/foundation.html` | [6](../modules/02/lessons/06-guided-build-typed-react-foundations/README.md); `src/foundation/` | Three original BK-101/102/103 bookings; Avery/Jordan/Sam; Confirmed/Pending/Cancelled; summary count 3. |
| `/challenge.html` | [7](../modules/02/lessons/07-challenge-and-review-typed-react-foundations/README.md); `ContractChallenge.tsx` | Starter keeps Sam Pending; `?solution=1` renders the supplied cancelled contract and switch repair. |
| `/state.html` | [12](../modules/03/lessons/12-guided-build-state-and-effects/README.md); `src/state/` | Four different B-101..104 inputs; search and status filters combine. Select→choose→review→confirm is local state only; Escape/reset clear it. “Email guest” does not send mail. |
| `/bookings` | [18](../modules/04/lessons/18-guided-build-routing-and-accessible-screens/README.md); `src/routing/` | Search persists in the query string when opening a detail and returning. Unknown IDs/routes have separate not-found pages. Route changes move focus to the heading. |
| `/forms.html` | [24](../modules/05/lessons/24-guided-build-forms-and-runtime-validation/README.md); `src/forms/` | BK-1042 starts version7. Guests0 is client-invalid; A-101 guests5 simulates422; B-204 simulates409. Rejections retain the draft and saved version. A-101 guests3 saves version8. Reload resets this in-memory example. |

The added [server-state companion](SERVER-STATE.md) implements a separate lesson30-style synthetic HTTP fixture for lessons26–31; it is not a hosted identity provider or production backend.

The [automated-quality guide](QUALITY.md) supplies runnable original reference component/network tests, isolation and the green–red–green challenge.

The [delivery and rollback guide](DELIVERY.md) supplies a local static-artifact rehearsal and links a reproducible local route-splitting comparison; full profiling and hosted deployment remain separate.

The [local handover pack](handover/START-HERE.md) maps all eight stages to evidence and records a worked HOLD for public production.

The [signed-in editor-route lab](EDITOR-ROUTES.md) adds the actual lesson38
status-filter/detail/Back and lesson39 editable-route mechanism on the existing
synthetic API, with separate eager/lazy builds. It does not replace the earlier
read-only comparison or assert completed profiling.

## Exercise and solution path

First run each checkpoint unchanged. Predict its count, filter result, route or
saved version, perform the interaction, and compare with the table. Record actual
outcomes in the lesson's observation sheet; this README is not your evidence.

For lesson 7, copy the starting component to a separate working branch, change
only Sam's object to the cancelled object shown in the lesson, and run
`npm run typecheck`. Expect failure before the repair. Then add both the union
member **and** the switch case. Compare with `ContractChallengeSolution.tsx`;
removing `satisfies` or `never` is not the intended repair. Keep your failed and
repaired diagnostics. Do not edit the supplied solution to make the challenge
appear solved.

For lesson 12, search `LEO`, then select Confirmed: expect no matches. Clear
search: expect 2 of 4. Select Ada, choose a follow-up, go Back, select again,
confirm and reset. Also test Escape while selecting. Inspect cleanup of the
keydown listener in the effect. This stage uses `guest`/`arrival`, unlike
lesson 6's `guestName`/`checkIn`; it is not a second version of those same people.

For lesson 18, search Avery, open BK-101, refresh, return, and verify the search
and single result remain. Check keyboard focus and the 375px viewport. The new
`src/routing/data/bookings.ts` is an explicit re-export of lesson 6's unchanged
fixture, satisfying lesson 18's previously missing input. It does **not** convert
lesson 12's four-row data. Vite handles deep routes locally; your actual hosted
server needs its own history fallback and authorization review.

For lesson 24, enter each invalid/rejected case before the accepted case. Compare
the editable draft with Saved record after each. The 600ms delay is a local
fixture, not measured network latency; simulated422/409 are not HTTP responses.

## Verification scope

The browser suite checks these checkpoint behaviors in Chromium, including the
saved-record version, error retention, route refresh, focus and narrow layout.
The initial seven tests do not cover the separate API/identity/cache/optimistic-update companion; see its own test scope. Neither suite proves complete
accessibility auditing, all browsers, profiling, real deployment or rollback.
Those course requirements remain separate work; do not label this checkpoint
bundle a completed capstone. Source handouts remain in their original lesson
folders for comparison, explanations, challenges and observation records.
