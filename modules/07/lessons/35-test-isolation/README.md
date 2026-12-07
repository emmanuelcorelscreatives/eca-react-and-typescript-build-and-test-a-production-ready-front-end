# 35. Test isolation

[Course index](../../../../README.md)

## Learning objective

Reset test data and distinguish product failures from environment flakiness.

## Materials

- [booking-isolation.spec.ts](resources/01-booking-isolation.spec.ts.txt) — A runnable Playwright test of per-test booking data isolation, independent of an application server.
- [Test isolation and failure record](resources/02-Test-isolation-and-failure-record.txt) — Record starting conditions and compare a reproducible product failure with an unstable dependency without hiding the first failure.

## Runnable automated-quality companion

See the [locked setup, fixtures, test commands and regression exercise](../../../../booking-lab/QUALITY.md). Preserve each fixture’s actual contract and distinguish mocked responses from the local HTTP and live-provider cases.

## Check your understanding

Tests begin from a known state, and failures have a clearer diagnosis path.

## Next lesson

Next, assemble the unit, component, and browser suite.
