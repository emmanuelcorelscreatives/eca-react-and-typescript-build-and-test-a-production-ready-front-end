# Booking lab handover — local training only

Record the actual `git rev-parse HEAD`, `node --version` and `npm --version`.
From `booking-lab/`, run `npm ci`, `npm run typecheck`, `npm run build`,
`npx playwright install chromium` and `npm run test:all`. No production account
or public API setting is required. `npm run dev` starts both the dashboard pages
and the disposable same-origin test API. Do not expose it publicly.

- [Stage checklist](STAGES.md)
- [Evidence recording instructions](EVIDENCE.md)
- [Release decision](RELEASE.md)
- [Local recovery](RECOVERY.md)
