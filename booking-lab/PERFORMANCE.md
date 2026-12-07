# Lessons 38–39: Measure a real route split locally

This companion uses `/bookings` → Search guests `Avery` → `/bookings/BK-101?q=Avery` → browser Back. It adapts the worksheet’s status filter and editor to this checkpoint’s guest search and **read-only detail**. Both builds use the same embedded three bookings, routes, styles and React versions. No account, booking-data request or production host is involved.

## Optional adaptation versus the taught journey

This is **optional local practice**, not a replacement for the narrated lessons
or evidence that their full objectives have been completed:

- **Lesson 38, scenes 2 and 10:** the taught journey uses a status filter,
  booking detail and browser Back. Scenes 4–15 use signed-in Chrome Incognito,
  Fast 4G, 4x CPU slowdown and disabled cache, with three initial-load and runtime
  captures, screenshots, Network inventory and Main-thread analysis. This lab
  substitutes guest search on embedded data. Its headless custom network rates,
  LCP, transfer and click-to-focus observations do not supply those full traces,
  API timings, scripting/rendering/painting totals or an equivalent signed-in run.
- **Lesson 39, scenes 3–5:** the taught change replaces the existing editor's
  static import with a top-level lazy import and a focused Suspense boundary at
  `bookings/:bookingId/edit`, leaving its path and behavior unchanged. This lab
  deliberately has **no editor route**: it compares eager/lazy imports of the
  same read-only `BookingDetailPage`. The Vite alias is a local comparison aid,
  not an extra technique required by the narration.
- **Lesson 39, scenes 7–11:** deferred code must be observed in the browser,
  including first use, a fresh direct edit URL, existing data states, the loading
  experience with navigation retained, and ordinary repeat navigation. The
  automated check covers deferred detail transfer, focus, direct detail and Back;
  it does not establish editor data behavior, a visibly observed slow-network
  fallback, repeat editor import reuse or failed-chunk recovery. Complete these
  checks on your actual editor before claiming the taught exercise is done.

The default lab remains eager. This is not a contradiction of the narrated
mechanism or a measured verdict about that different editor: lesson 39 requires
a decision from actual evidence, not an automatic split. Do not copy this small
read-only route's timings into the editor worksheet. If a suggested preview
port is occupied, choose another free port; never stop an unrelated process.

## Setup and baseline

From `booking-lab/`, use the pinned Node/npm setup in the [lab README](README.md) and run:

```sh
npm ci
npx playwright install chromium
npm run test:delivery
```

The command typechecks, builds both variants, runs three fresh Chromium contexts per variant in interleaved order, and checks a fresh direct detail URL in each build. Preview servers bind to loopback on temporary ports and stop after use. Record the command, revision and complete output. Builds go to `dist/baseline/` and `dist/split/`; a later ordinary `npm run build` clears `dist/`, so save any evidence or artifact copies elsewhere first.

| Variant | What changes | Expected result |
|---|---|---|
| Baseline | Vite resolves `#booking-detail` to the eager re-export. | The list and detail work without a separate detail entry in the manifest. |
| Split | Vite resolves the same import to `LazyDetail`, which imports the same detail module only when needed. | The detail chunk is absent on list load, transferred on the first detail visit, and fetched when landing directly on the detail URL. |
| Both | Same search journey and deep link. | `Avery` shows only BK-101, detail heading receives focus and updates the title, and Back restores the filtered list and heading focus. No API requests or browser errors. |

## Exercise: make and defend a decision

1. Predict the direction of initial JavaScript transfer and first-detail delay on paper. Find the route adapters and confirm they render the same `BookingDetailPage`. Keep all other code and measurement conditions fixed.
2. Compare the three raw runs and medians for initial JavaScript transfer, total browser-observed navigation/resource transfer, and observed LCP before input. Compare first-detail click-to-heading-focus and the separate detail chunk’s transfer. The latter is not the sum of all post-click requests. The report states the exact emulated network rates, CPU setting, disabled HTTP cache and viewport. It uses headless Chromium and does not claim that its custom rates equal a named DevTools preset.
3. For an independent check, run `npm run preview -- --outDir dist/split --port 4173 --strictPort` (choose a different unused port if needed), open the printed URL at `/bookings`, and use DevTools with cache disabled. Use `dist/baseline` for the other build. Record the same journey; use the [lesson 38 worksheet](../modules/08/lessons/38-performance-profiling/resources/02-performance-baseline-worksheet.txt) for actual Performance trace evidence. Mark booking-data request fields “not applicable — embedded data.” Do not fill scripting/rendering/painting fields from the automated output; it does not collect those traces.
4. **Worked interpretation:** a deferred chunk proves work moved, not that it disappeared. It is reasonable to keep the eager default if the initial saving is small, if the detail gets slower, or if timing varies enough that the trade-off is unclear. Keep the split only as a candidate if a meaningful, repeatable initial benefit outweighs the detail cost. Make that decision from your output; the test does not enforce a timing or byte-saving target.

### Negative check

In a scratch branch, map `split` to `EagerDetail.tsx` in `vite.config.mjs`, then rebuild and run the same check. It should fail with “Split build must have a dynamic detail entry,” even though the app renders. Restore the original mapping and rebuild both modes. Do not edit the test or claim a performance improvement from passing it.

This lab does not cover offline chunk recovery, real authenticated editor traffic, other browsers or hosting. See the [delivery guide](DELIVERY.md) for the separate local rollback exercise and real-host prerequisites.
