# 39. Code splitting

[Course index](../../../../README.md)

## Learning objective

Load route-specific code separately when it reduces initial work.

## Materials

- [Route-splitting measurement checklist](resources/01-Route-splitting-measurement-checklist.txt) — Record a fair before-and-after decision using actual browser observations.

## Local delivery companion

See the [static preview, profiling boundaries and preserved-artifact rollback exercise](../../../../booking-lab/DELIVERY.md). Public hosting remains separate and must not be inferred from a local check.

## Runnable local comparison

Use the [eager/lazy detail-route exercise](../../../../booking-lab/PERFORMANCE.md).
This is optional adapted practice, not completion of the narrated editor-route
exercise. It uses this lab's read-only booking detail; no edit/API behavior,
full profiling trace or hosted performance is claimed. The guide maps the
specific taught scenes and remaining editor checks.

## Signed-in editable-route practice

The [editor-route lab](../../../../booking-lab/EDITOR-ROUTES.md) supplies the
status-filter/detail/browser-Back journey and `bookings/:bookingId/edit` with
equivalent eager/lazy variants on the existing synthetic session/API contract.
It is separate from the optional read-only comparison. Full measured traces
and a splitting decision are still your evidence to collect.

## Check your understanding

Route code is separated where the measurement supports doing so.

## Next lesson

Next, prepare configuration that can safely accompany a build.
