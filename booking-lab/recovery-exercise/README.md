# Lesson 43: distinguish a successful action from verified recovery

This **offline evidence-reasoning exercise** complements the local artifact
switch rehearsal. It does not publish, rebuild, change configuration, call an
API, or start a server. Requirements: Python3 standard library only. Run from
`booking-lab/`:

```sh
python3 tools/check_recovery_record.py recovery-exercise/wrong-selection.json
python3 tools/check_recovery_record.py recovery-exercise/wrong-configuration.json
python3 tools/check_recovery_record.py recovery-exercise/failed-journey.json
python3 tools/check_recovery_record.py recovery-exercise/no-request.json
python3 tools/check_recovery_record.py recovery-exercise/solution.json
python3 tools/test_recovery_record.py
```

All JSON files are **supplied fictional observations**, including their UTC dates,
IDs, loopback URLs and passing journey fields. Nothing listens at those URLs.
An exit0 means only that a supplied record is internally complete. It is not
proof that any deployment exists or that the observations are true. Exit1 means
checks remain open; exit2 means the record is invalid. Preserve failed records;
never edit the known-good baseline to make a mismatch disappear.

## Predict, diagnose, then compare the answer

| Input | Expected result | Relevant taught distinction |
|---|---|---|
| wrong-selection | exit1, deploy mismatch, other fields agree | L43 scenes1/5/7: a successful-looking artifact is not the recorded selection. Select the exact preserved target, not a similar neighboring ID. |
| wrong-configuration | exit1, ID agrees but API origin differs | Scenes3/6/9: scheme, host and effective port determine origin. Republishing the identical built files cannot rewrite embedded public configuration. |
| failed-journey | exit1, correct ID and origin, detail fails | Scene8: do not diagnose a response/behavior failure as an origin mismatch or mark partial checks recovered. |
| no-request | exit1, missing fresh request evidence | Scene6: no observed request is not a matching origin. Repeat the action and retain a fresh observation. |
| solution | exit0, checks agree, elapsed130seconds | Scenes8/10: finish only after final read-only verification; include detection/correction/checks in elapsed time. |

For each failure, write your diagnosis before opening the solution. In a **new
copy** of the record, describe what real observation would be needed to close
it; do not just copy passing booleans. The solution illustrates the shape of a
complete record, not actual recovery. Record checks at the main address, not an
artifact permalink. Compare origin, not a different booking path. The validator
normalizes implicit HTTP80/HTTPS443 and host case, rejects credentials and query
or fragment fields, and requires exact UTC timestamps. Strip secrets from notes;
it does not sanitize screenshots or prove a timestamp came from your clock.

Regression tests cover each diagnosis separately, immutable baseline, changed
path versus changed scheme/host/port, stale request, false finish time, wrong
address, and invalid values. The existing artifact rehearsal continues to verify
actual local HTTP bytes independently; this checker does not replace it.

For the narrated practice-site exercise, independently inspect actual deploy
identity, fresh browser Request URL and read-only booking list/detail, retain
real screenshots/times, and leave recovery open until they agree. This offline
exercise supplies no Netlify control-plane, native DevTools, actual request,
hosting, production, performance or independent-review evidence.
