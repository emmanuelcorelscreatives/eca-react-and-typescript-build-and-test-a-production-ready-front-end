# Performance, preserved artifacts, and local rollback

The [lesson38–43 resources](../modules/08/lessons/38-performance-profiling/README.md)
cover distinct measurements and deployment decisions. Use the local rehearsal
below to learn artifact selection without logging in to a hosting account.
Nothing here publishes to Netlify or another public host.

## Static preview is not the development API

```sh
npm ci
npm run typecheck
npm run build
npm run preview -- --port 4173 --strictPort
```

Open the preview URL printed by Vite and `/bookings`. The static routing page
uses lesson6's embedded bookings; its list/detail journey can run without an
API. By contrast, `/server-state.html` needs the development middleware from
`npm run dev`: it is intentionally **not** an authenticated production service
bundled into `dist/`. A static build passing cannot establish live API behavior.

For lesson38, keep the same committed source, production build, viewport,
network/CPU throttling, cache state, fixture and journey across all three runs.
The static routing fixture supports guest search, not the worksheet's assumed
status filter. Record guest search→detail→Back as your adapted journey instead
of claiming the status-filter journey was observed. Use the original worksheet
for actual LCP, transfer and trace measurements; no measurements are supplied
here. These pages are small checkpoints, not evidence that a real dashboard is
fast. The [route-splitting experiment](PERFORMANCE.md) supplies eager and lazy builds
of the same synthetic detail route and a bounded Chromium comparison. Its
local transfer/LCP/click-to-focus observations are not a full DevTools trace,
React commit profile, hosted result or proof that splitting improves usability.

The separate [editor-route lab](EDITOR-ROUTES.md) provides the narrated
status-filter and editable-route functional practice. Its expressly opted-in,
loopback-only preview middleware is a simulation exception, not a backend in
the ordinary static build and not a deployment instruction.

## Rehearse selection of preserved outputs

Requirements: Python3 and a POSIX system supporting directory symlinks. After a
successful build, from this folder:

```sh
python3 tools/rehearse_rollback.py dist ../my-new-rollback-rehearsal
```

Choose a **new** output path outside dist. The tool refuses any existing output
or an already marked build. It never removes old evidence, overwrites dist,
rebuilds a baseline, starts a public listener, installs services or uploads files.
It makes baseline/candidate copies of the same built files with distinct
`release.json` markers, then changes a relative `current` symlink with
`os.replace`. It starts a temporary loopback HTTP server on an available port
and checks baseline→candidate→baseline. The server is shut down on completion
or verification failure; the artifact copies and JSON record remain.

Checks include the selected release marker, every built asset's exact bytes,
foundation page bytes, `/bookings/BK-101?q=Avery` returning the saved index HTML,
and a missing JS asset remaining404 rather than being mistaken for SPA HTML.
Both preserved copies and dist must retain their original file hashes.
`rehearsal.json` records the measured local switch-plus-verification time, not a
production recovery objective or frontend performance benchmark.

### Exercise and answer

1. Before running, predict which directory `current` selects at each step.
2. Run once and inspect `rehearsal.json` and both artifact directories. Expected
   selection sequence: baseline, candidate, baseline. Only release markers
   differ between these two copies; do not claim a product bug was fixed.
3. Run with the **same** output path again: expect refusal and unchanged evidence.
   Choose another new path for a second rehearsal.
4. Compare with lesson41's hand commands: those commands assume a new release
   directory, preserved baseline and a compatible server. Python's ordinary
   `http.server` does not provide SPA history fallback; the helper supplies only
   the explicit bookings routes. Returning index HTML proves routing setup, not
   that a browser rendered the detail or the API succeeded.
5. Fill lesson42/43's records with actual values and label deployment fields
   “not applicable — local simulation”. Do not substitute an example recovery
   time, a fake Netlify deploy ID or an unaudited “known-good” label.

## Diagnose a recovery record before claiming completion

The [offline lesson43 exercise](recovery-exercise/README.md) separates wrong
artifact, wrong API origin, failed journey and missing request evidence. Its
supplied fictional records and standard-library tests do not contact a host or
replace the actual byte checks above or the narrated browser/hosting checks.

## Public configuration and real hosting are separate

The supplied checkpoints use embedded data or same-origin `/api`; they do not
read `VITE_API_BASE_URL`. Lesson40 shows how to add a public configuration module
when adapting a real backend. Setting that variable on these checkpoints alone
will not reroute requests. Browser-exposed configuration must contain no secret;
build-time changes require rebuilding and verifying the actual request origin.
The Vite dev middleware is not available on a deployed static host. Production
needs a separately authorized API/identity deployment, correct same-origin route
or CORS setup, hosting history fallback and permission checks.

Do not run the lesson42 `--prod` commands until an actual target, operator,
authorization, retained artifacts and rollback plan are established. This local
rehearsal is the course's permitted simulation route, not authorization to
publish a site or proof of production restoration.
