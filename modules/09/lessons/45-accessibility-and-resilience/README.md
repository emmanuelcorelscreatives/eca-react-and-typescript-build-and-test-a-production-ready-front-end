# 45. Accessibility and resilience

[Course index](../../../../README.md)

## Learning objective

Review keyboard use, offline failure, and error recovery across the integrated dashboard.

## Materials

- [accessibility-resilience-review.txt](resources/01-accessibility-resilience-review.txt) — Record observable evidence from the keyboard journey, controlled offline failure, and recovery verification.

## Bounded local Guest notes recovery

The [keyboard/offline exercise and solution](../../../../booking-lab/GUEST-NOTES.md)
implements the notes draft/failure/fresh-read/retry/reload portion using the
synthetic routed editor. Browser offline emulation is not native DevTools UI;
full narrated accessibility and hosting remain separate observations.

The [connected keyboard guest route](../../../../booking-lab/GUEST-JOURNEY.md)
adds search/skip-link/name/email to that same synthetic journey, with explicit
field, keyboard, offline recovery and read-back assertions. Independent BK-1042
examples are not reidentified as BK-2048.

## Check your understanding

The integrated journey has been reviewed for keyboard access and failure recovery.

## Next lesson

Next, document the dependencies and diagnostics needed to operate it.
