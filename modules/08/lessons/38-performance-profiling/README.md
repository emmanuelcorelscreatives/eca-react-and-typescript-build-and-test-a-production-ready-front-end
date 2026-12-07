# 38. Performance profiling

[Course index](../../../../README.md)

## Learning objective

Measure rendering and network costs before selecting an optimization.

## Materials

- [performance-baseline-commands](resources/01-performance-baseline-commands.txt) — Build and serve a fixed local production preview for repeatable profiling.
- [performance-baseline-worksheet](resources/02-performance-baseline-worksheet.txt) — Record reproducible test conditions, three profiling runs, and one evidence-based cost to investigate.

## Local delivery companion

See the [static preview, profiling boundaries and preserved-artifact rollback exercise](../../../../booking-lab/DELIVERY.md). Public hosting remains separate and must not be inferred from a local check.

The [optional local comparison and narration boundaries](../../../../booking-lab/PERFORMANCE.md)
uses guest search on embedded data and only a subset of measurements. It does
not replace the taught status-filter journey or the three full DevTools traces.

## Signed-in editable-route practice

The [editor-route lab](../../../../booking-lab/EDITOR-ROUTES.md) supplies the
status-filter/detail/browser-Back journey and `bookings/:bookingId/edit` with
equivalent eager/lazy variants on the existing synthetic session/API contract.
It is separate from the optional read-only comparison. Full measured traces
and a splitting decision are still your evidence to collect.

## Check your understanding

You have a measured baseline and a specific cost to investigate.

## Next lesson

Next, decide whether route-specific code splitting addresses initial work.
